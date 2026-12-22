import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtempDisposable, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import test from 'node:test'
import { build } from 'esbuild'

// Only the two runtime error classes come from DSH. No profile, credentials or SDK are loaded.
const bundle = await build({
  stdin: {
    resolveDir: resolve(import.meta.dirname, '../../src/host'),
    contents: `export { SessionSync, verifyBackend } from './sync.ts'
               export { SyncState } from './state.ts'`,
  },
  bundle: true, platform: 'node', format: 'esm', write: false,
  plugins: [{
    name: 'fixture-errors',
    setup(builder) {
      builder.onResolve({ filter: /^@deepseek-ai\/dsh-(error|session-persistence)$/ }, ({ path }) => ({ path, namespace: 'fake' }))
      builder.onLoad({ filter: /.*/, namespace: 'fake' }, () => ({
        contents: 'export class HarnessError extends Error {} export class SessionAlreadyOwnedError extends Error {}',
      }))
    },
  }],
})
const { SessionSync, SyncState, verifyBackend } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].contents).toString('base64')}`)
const relative = 'project/fake/session.v2.jsonl'
const key = `test/sessions/${relative}`
const local = '{"side":"local"}\n'
const remote = '{"side":"remote"}\n'
const digest = bytes => createHash('sha256').update(bytes).digest('hex')

async function fixture(t, maxObjectBytes = 1024) {
  const dir = await mkdtempDisposable(join(import.meta.dirname, '.case-'))
  let engine
  t.after(async () => {
    try { await engine?.dispose() } finally { await dir.remove() }
  })
  const config = {
    sessionsRoot: join(dir.path, 'sessions'), stateDir: join(dir.path, 'session-sync-s3'),
    sessionsPrefix: 'test/sessions/', conflictsPrefix: 'test/conflicts/', maxObjectBytes,
  }
  const path = join(config.sessionsRoot, relative)
  await mkdir(dirname(path), { recursive: true })
  const objects = new Map()
  const warnings = []
  const gateway = {
    async list() {
      return [...objects.values()].filter(o => o.key.startsWith(config.sessionsPrefix))
        .map(({ key, etag, size, lastModified }) => ({ key, etag, size, lastModified }))
    },
    async inspect(k) { return objects.get(k) },
    async put(k, data, sha256 = digest(data)) {
      const body = Buffer.from(data)
      const entry = { key: k, etag: digest(body), size: body.length, lastModified: 1700000000000, body, sha256 }
      objects.set(k, entry)
      return entry
    },
    async copy(from, to) { await this.put(to, objects.get(from).body) },
    async open(k) {
      const obj = objects.get(k)
      return { ...obj, chunks: [obj.body.subarray(0, 3), obj.body.subarray(3)] }
    },
  }
  const statePath = join(config.stateDir, 'state.json')
  const deps = {
    config, gateway, state: await SyncState.load(statePath, assert.fail), warn: message => warnings.push(message),
    sessions: { get: () => undefined },
    persistence: {
      list: async () => [{ header: { id: 'fake' }, location: { kind: 'jsonl', path } }],
      open: async () => ({ close: async () => {} }),
    },
  }
  engine = new SessionSync(deps)
  return { engine, deps, objects, gateway, warnings, path, statePath, config }
}

test('push preserves a divergent object and records agreement for subsequent passes', async t => {
  const { engine, path, gateway, objects, statePath } = await fixture(t)
  await writeFile(path, local)
  await gateway.put(key, remote)
  const [push, repeat] = await Promise.all([engine.synchronize('push', true), engine.synchronize('push', true)])
  assert.deepEqual(push, { direction: 'push', uploaded: 1, downloaded: 0, conflicts: 1, withheld: 0, failed: 0 })
  assert.equal(repeat.uploaded, 0)
  assert.equal(objects.get(key).body.toString(), local)
  assert.equal(objects.get(`test/conflicts/${relative}.${digest(remote)}`).body.toString(), remote)
  assert.equal((await SyncState.load(statePath, assert.fail)).get(key).baseSha256, digest(local))
})

test('pull leaves live sessions alone, then preserves the idle local copy before replacing it', async t => {
  const { engine, path, gateway, config, deps } = await fixture(t)
  await writeFile(path, local)
  await gateway.put(key, remote)
  deps.sessions.get = id => ({ id })
  assert.equal((await engine.synchronize('pull', true)).failed, 1)
  assert.equal(await readFile(path, 'utf8'), local)
  deps.sessions.get = () => undefined
  const report = await engine.synchronize('pull', true)
  assert.equal(report.downloaded, 1)
  assert.equal(report.conflicts, 1)
  assert.equal(await readFile(path, 'utf8'), remote)
  assert.equal(await readFile(join(config.stateDir, 'conflicts', `${relative}.${digest(local)}`), 'utf8'), local)
})

test('automatic passes receive remote arrivals and upload only flagged changes between full passes', async t => {
  const { engine, path, gateway, objects } = await fixture(t)
  await gateway.put(key, remote)
  assert.equal((await engine.synchronize('auto', true)).downloaded, 1)
  assert.equal(await readFile(path, 'utf8'), remote)
  await writeFile(path, local)
  assert.equal((await engine.synchronize('auto', false)).uploaded, 0)
  engine.markDirty('fake')
  assert.equal((await engine.synchronize('auto', false)).uploaded, 1)
  assert.equal(objects.get(key).body.toString(), local)
})

test('invalid paths are ignored and a mismatched digest never publishes a file', async t => {
  const { engine, path, gateway, warnings } = await fixture(t)
  await gateway.put('test/sessions/project/../session.jsonl', remote)
  await gateway.put(key, remote, digest('different'))
  const report = await engine.synchronize('pull', true)
  assert.equal(report.failed, 1)
  assert.equal(report.downloaded, 0)
  assert.match(warnings.join('\n'), /skipping the remote object/)
  assert.match(warnings.join('\n'), /recorded digest/)
  assert.deepEqual(await readdir(dirname(path)), [])
})

test('oversized logs stay local and are retried after the file changes', async t => {
  const { engine, path, objects } = await fixture(t, 3)
  await writeFile(path, local)
  assert.equal((await engine.synchronize('push', true)).withheld, 1)
  assert.equal(objects.size, 0)
  await writeFile(path, '{}\n')
  assert.equal((await engine.synchronize('push', true)).uploaded, 1)
})

test('a backend without per-session JSONL files is rejected', async t => {
  const { deps } = await fixture(t)
  deps.persistence.list = async () => [{ header: { id: 'fake' }, location: { kind: 'sqlite' } }]
  await assert.rejects(verifyBackend(deps), { code: 'SESSION_SYNC_INVALID_CONFIG' })
})
