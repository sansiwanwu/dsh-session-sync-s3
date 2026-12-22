import * as ui from './client/index.tsx'

const pkg = 'dsh-session-sync-s3'
const namespace = 'sansiwanwuSyncS3'
export const inject = ['remote', 'typert']

/** Register only this plugin's no-argument methods. The Gateway owns removal. */
export async function apply(ctx: Parameters<typeof ui.apply>[0]) {
  const descriptors = ['status', 'push', 'pull'].map(method => ({
    id: `${pkg}#${namespace}/${method}`, namespace, method, service: namespace,
    invocation: { kind: 'direct' }, parameters: [], result: { mode: 'src-json' },
  }))
  await ctx.remote.$mount({ package: pkg, descriptors })
  // The gateway provides the namespace only after $mount. A separate consumer
  // can declare it without blocking the plugin that creates it.
  await ctx.plugin({ name: 's3-sync-settings', inject: ui.inject, apply: ui.apply })
}
