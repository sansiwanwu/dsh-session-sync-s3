// Run under Desktop's Electron in Node mode. The Context never loads a user profile.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import Sync from '../index.js'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import React from 'react'
import { act, create } from 'react-test-renderer'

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
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  let entry, page, options, dict
  const window = { __ModuleLoader__: { load(mod) { entry = mod } } }
  runInNewContext(readFileSync(new URL('../client.js', import.meta.url), 'utf8'), {window, URL})
  const plugin = entry.factory(() => React)
  const { Service } = await load('cordis')
  const client = new Context()
  try {
    const snapshot = {status:'ready', value:{enabled:false}, revision:1, writable:true}
    const services = {
      configForms: {get:()=>({getSnapshot:()=>snapshot})},
      sessions: {}, typert: {}, locale:{register(_,d){dict=d.zh;return ()=>{}}},
      slots:{inject:(_,fn)=>fn(),register(o,p){options=o;page=p;return ()=>{}}},
      remote: {async $mount(){
        await client.plugin({name:'remote.sansiwanwuSyncS3',apply(owner){
          const ns = new Service(owner,'remote.sansiwanwuSyncS3')
          ns.status = async()=>({ok:true,value:await call('status')})
        }})
      }},
      'remote.credentials':{async describe(){return {ok:true,value:{}}}},
    }
    for(const [id,fields] of Object.entries(services)) Object.assign(new Service(client,id),fields)
    await client.plugin(plugin)
    assert.ok(page)
    const {hooks,...props} = options.inject()
    let view
    await act(async()=>{view=create(React.createElement(page,{...props,t:k=>dict[k],useSyncConfig:select=>select(hooks.syncConfig.getSnapshot())}))})
    assert.equal(view.root.findAllByType('input').length,9)
    assert.ok(view.root.findByProps({role:'status'}).children.includes('同步已关闭'))
    const controls = view.root.findAllByType('input')
    assert.deepEqual(controls.map(c=>c.props.type), ['checkbox','checkbox','checkbox','url','text','text','text','password','password'])
    assert.equal(controls[1].props.disabled,true)
    await act(async()=>controls[0].props.onChange({target:{checked:true}}))
    assert.equal(controls[1].props.disabled,false)
    await act(async()=>controls[1].props.onChange({target:{checked:true}}))
    assert.equal(controls[1].props.checked,true)
    console.log('Rendered sync settings: 9 controls, status and auto-sync toggle OK')
    await act(async()=>view.unmount())
  } finally {await client.fiber.dispose()}
} finally {
  await ctx.fiber.dispose()
}
