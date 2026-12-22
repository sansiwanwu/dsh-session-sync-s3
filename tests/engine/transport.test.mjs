import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

test('AWS SDK signs and transfers synthetic log bytes through a loopback S3 endpoint', async t => {
  const { outputFiles } = await build({
    entryPoints: ['src/host/s3-gateway.ts'], platform: 'node', bundle: true,
    write: false, format: 'cjs', packages: 'external',
  })
  const module = { exports: {} }
  const local = createRequire(import.meta.url)
  const load = id => id === '@deepseek-ai/dsh-error' ? { HarnessError: Error } : local(id)
  const { compileFunction } = await import('node:vm')
  compileFunction(outputFiles[0].text, ['module', 'require'])(module, load)
  const { createS3Client, createS3Gateway } = module.exports
  let stored, sha
  const operations = []
  const key = 'fixture/sessions/test.jsonl'
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    if (!req.headers.authorization?.startsWith('AWS4-HMAC-SHA256 Credential=fixture/')) {
      res.writeHead(403).end(); return
    }
    operations.push(req.method)
    const modified = '2026-01-01T00:00:00.000Z'
    if (url.searchParams.get('list-type') === '2') {
      res.setHeader('Content-Type', 'application/xml')
      res.end(`<ListBucketResult><IsTruncated>false</IsTruncated><Contents><Key>${key}</Key><ETag>"version"</ETag><Size>${stored.length}</Size><LastModified>${modified}</LastModified></Contents></ListBucketResult>`)
      return
    }
    if (url.pathname !== '/fixture/' + key) { res.writeHead(404).end(); return }
    res.setHeader('ETag', '"version"')
    if (req.method === 'PUT') {
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      stored = Buffer.concat(chunks)
      sha = req.headers['x-amz-meta-sha256']
      res.end(); return
    }
    res.setHeader('Content-Length', stored.length)
    res.setHeader('Last-Modified', new Date(modified).toUTCString())
    res.setHeader('x-amz-meta-sha256', sha)
    res.end(stored)
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const config = { bucket: 'fixture', region: 'us-east-1', forcePathStyle: true,
    endpoint: new URL(`http://127.0.0.1:${server.address().port}`), sessionsPrefix: 'fixture/sessions/' }
  const sender = createS3Client(config, async () => ({ accessKeyId: 'fixture', secretAccessKey: 'fixture-only' }))
  t.after(() => sender.destroy())
  const gateway = createS3Gateway(sender, config)
  const signal = AbortSignal.timeout(10000)
  const data = Buffer.from('{"fixture":true}\n')
  const digest = createHash('sha256').update(data).digest('hex')
  await gateway.put(key, data, digest, signal)
  assert.deepEqual(stored, data)
  assert.equal(sha, digest)
  assert.equal((await gateway.list(signal))[0].key, key)
  assert.equal((await gateway.inspect(key, signal)).sha256, digest)
  const { chunks } = await gateway.open(key, signal)
  const received = []
  for await (const chunk of chunks) received.push(chunk)
  assert.deepEqual(Buffer.concat(received), data)
  assert.deepEqual(operations, ['PUT', 'GET', 'HEAD', 'GET'])
})
