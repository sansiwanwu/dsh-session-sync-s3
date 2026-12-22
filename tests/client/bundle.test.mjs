import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

test('the shipped client registers three methods and stays idle until a user action', async () => {
  let entry, face, mounted = false
  const window = { __ModuleLoader__: { load(module) { entry = module } } }
  runInNewContext(readFileSync(new URL('../../client.js', import.meta.url), 'utf8'), { window })
  assert.equal(entry.id, 'dsh-session-sync-s3')
  const client = entry.factory(id => { assert.equal(id, 'react'); return {} })
  const form = { getSnapshot: () => ({ revision: 2 }) }
  await client.apply({
    plugin(child) {
      assert.ok(mounted)
      assert.ok(child.inject.includes('remote.sansiwanwuSyncS3'))
      return child.apply(this)
    },
    effect: fn => fn(), locale: { register() {} },
    configForms: { get(id) { assert.equal(id, 'session-sync-s3'); return form } },
    remote: {
      async $mount({ descriptors }) {
        assert.equal(descriptors.length, 3)
        for (const [i, name] of ['status', 'push', 'pull'].entries()) {
          assert.equal(descriptors[i].id, entry.id + '#sansiwanwuSyncS3/' + name)
          assert.equal(descriptors[i].result.mode, 'src-json')
        }
        mounted = true
      },
    },
    slots: {
      inject: (_, fn) => fn(),
      register(options) { assert.ok(mounted); assert.equal(options.key, entry.id); face = options.inject() },
    },
  })
  assert.equal(await face.run('push', 1), 'changed')
  assert.equal(await face.save({ revision: 1 }, {}, {}), 'changed')
})
