// Run under Desktop's Electron in Node mode. The Context never loads a user profile.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import Sync from '../index.js'

const host = createRequire(join(process.env.DSH_INSTALL_DIR, 'package.json'))
const load = name => import(pathToFileURL(host.resolve('@deepseek-ai/' + name)).href)
const { Context } = await load('cordis')
const { Peer } = await load('dsh-client-connection')
const ctx = new Context()
try {
  for (const name of ['dsh-typert-registry', 'dsh-api-remote-access', 'dsh-api-gateway']) {
    await ctx.plugin((await load(name)).default)
  }
  const fields = ['enabled','autoSync','endpoint','bucket','region','prefix','forcePathStyle','accessKeyIdRef','secretAccessKeyRef']
  const config = Object.fromEntries(fields.map(name => [name, { get: () => false }]))
  const sync = new Sync(ctx, config)
  const peer = new Peer(ctx, { principal: { kind: 'owner' } })
  const call = method => ctx.typertGateway.invoke({ namespace: 'sansiwanwuSyncS3', method, peer, args: {} })
  assert.deepEqual(await call('status'), await sync.status())
  for (const name of ['push', 'pull']) await assert.rejects(call(name), /session-sync-s3/)
  console.log('Desktop gateway: status successful; push/pull rejected with sync disabled')
} finally {
  await ctx.fiber.dispose()
}
