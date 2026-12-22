/** Session sync controls on the bundle's own Plugins page. */
import * as React from 'react'
import { dictionaries, type Key } from './locales.ts'

const bundle = 'dsh-session-sync-s3'
const fields = ['endpoint', 'bucket', 'region', 'prefix'] as const
const toggles = ['enabled', 'autoSync', 'forcePathStyle'] as const
const credentials = ['id', 'secret'] as const
type Direction = 'push' | 'pull'
type Settings = Record<typeof fields[number], string> & Record<typeof toggles[number], boolean>
type Secrets = Record<typeof credentials[number], string>
type Snapshot = {
  status: 'loading' | 'ready' | 'unavailable'; revision?: number; writable: boolean
  value?: Partial<Settings> & { accessKeyIdRef?: string; secretAccessKeyRef?: string }
}
type Report = { uploaded: number; downloaded: number; conflicts: number; withheld: number; failed: number }
type Status = { enabled: boolean; autoSync: boolean; ongoing: boolean; problem?: string; lastPass?: Report & { finishedAt: number } }
type Info = { configured: boolean; writable: boolean }
type Reply<T> = Promise<{ ok: true; value: T } | { ok: false }>
type Form = {
  getSnapshot(): Snapshot
  subscribe(fn: () => void): () => void
  mutate(ops: Array<{ op: 'set'; path: string[]; value: string | boolean }>, revision: number): Promise<boolean>
}
type Dispose = () => void
interface Client {
  plugin(plugin: { name: string; inject: string[]; apply(ctx: Client): void }): PromiseLike<unknown>
  configForms: { get(entry: string): Form }
  remote: {
    $mount(options: object): Promise<unknown>
    credentials: { describe(names: string[]): Reply<Record<string, Info>>; set(name: string, text: string): Reply<void> }
    sansiwanwuSyncS3: { status(): Reply<Status>; push(): Reply<Report>; pull(): Reply<Report> }
  }
  sessions: { refresh(): Promise<unknown> }
  locale: { register(ns: string, dict: typeof dictionaries): Dispose }
  slots: { inject(name: string, register: () => Dispose): Dispose; register(options: object, component: typeof Page): Dispose }
  effect(register: () => Dispose, label: string): void
}

function refs(snapshot: Snapshot): Secrets {
  return {
    id: snapshot.value?.accessKeyIdRef || 'DSH_SESSION_SYNC_ACCESS_KEY_ID',
    secret: snapshot.value?.secretAccessKeyRef || 'DSH_SESSION_SYNC_SECRET_ACCESS_KEY',
  }
}

function actions(ctx: Client, form: Form) {
  return {
    readStatus: async () => ctx.remote.sansiwanwuSyncS3.status(),
    describe: async (names: string[]) => ctx.remote.credentials.describe(names),
    async save(base: Snapshot, values: Partial<Settings>, keys: Secrets): Promise<Key> {
      if (base.revision === undefined || base.revision !== form.getSnapshot().revision) return 'changed'
      const names = refs(base)
      for (const field of credentials) {
        if (keys[field] && !(await ctx.remote.credentials.set(names[field], keys[field])).ok) return 'saveError'
      }
      const ops = Object.entries(values).map(([name, value]) => ({ op: 'set' as const, path: [name], value }))
      if (ops.length && !await form.mutate(ops, base.revision)) return 'saveError'
      return 'saved'
    },
    async run(direction: Direction, revision?: number): Promise<Key | undefined> {
      if (form.getSnapshot().revision !== revision) return 'changed'
      const response = await ctx.remote.sansiwanwuSyncS3[direction]()
      if (!response.ok) return 'syncError'
      if (response.value.downloaded) {
        try { await ctx.sessions.refresh() } catch { return 'listError' }
      }
      return response.value.failed ? 'syncError' : undefined
    },
  }
}

/** The browser entry mounts the sync RPC methods before calling apply. */
export const inject = ['slots', 'locale', 'remote', 'remote.credentials', 'remote.sansiwanwuSyncS3', 'configForms', 'sessions']

/** Register one keyed configuration entry and release it on plugin disposal.
 * @param ctx Browser context with the sync methods mounted.
 */
export function apply(ctx: Client): void {
  const form = ctx.configForms.get('session-sync-s3')
  const face = { ...actions(ctx, form), hooks: { syncConfig: form } }
  ctx.effect(() => ctx.locale.register(bundle, dictionaries), 'Session sync translations')
  const name = 'plugins.bundle.config'
  ctx.effect(() => ctx.slots.inject(name, () => ctx.slots.register({
    name, key: bundle, locale: bundle, inject: () => face,
  }, Page)), 'Session sync configuration')
}

const styles = `
.dsh-sync-s3 {display:grid;grid-template-columns:minmax(0,1fr);gap:14px;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.dsh-sync-s3 .row {display:flex;gap:8px 14px;flex-wrap:wrap;align-items:center}
.dsh-sync-s3 .fields {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px}
.dsh-sync-s3 label {display:flex;align-items:center;gap:6px;min-width:0}
.dsh-sync-s3 .fields label {display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
.dsh-sync-s3 .text,.dsh-sync-s3 button {font:inherit;color:inherit;background:var(--dsw-alias-interactive-bg-hover);border:1px solid transparent;border-radius:var(--dsw-radius-sm);padding:6px 10px;min-width:0}
.dsh-sync-s3 button:enabled {cursor:pointer}
.dsh-sync-s3 :focus-visible {outline:2px solid currentColor;outline-offset:2px}
.dsh-sync-s3 :disabled,.dsh-sync-s3 .note {color:var(--dsw-alias-label-secondary)}
.dsh-sync-s3 button:disabled {opacity:.65}
.dsh-sync-s3 button:enabled.primary {border-color:currentColor;font-weight:500}
@media (hover:hover) {.dsh-sync-s3 button:enabled:hover {text-decoration:underline}}
@media (pointer:coarse) {.dsh-sync-s3 .text {font-size:16px}}
`

type Props = ReturnType<typeof actions> & {
  useSyncConfig: (select: (value: Snapshot) => Snapshot) => Snapshot
  t: (key: Key, params?: Record<string, number>) => string
}
const select = (value: Snapshot) => value
function Page(props: Props) {
  const snapshot = props.useSyncConfig(select)
  if (snapshot.status !== 'ready') return <div role="status">{props.t(snapshot.status)}</div>
  return <Editor {...props} snapshot={snapshot} />
}

function validEndpoint(value: string): boolean {
  try {
    const url = new URL(value)
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && !url.search && !url.hash
  } catch { return false }
}

type Draft = { base: Snapshot; values: Partial<Settings>; keys: Secrets }
function Editor({ snapshot, readStatus, describe, run, save, t }: Props & { snapshot: Snapshot }) {
  const [draft, setDraft] = React.useState<Draft>()
  const [busy, setBusy] = React.useState(false)
  const [feedback, setFeedback] = React.useState<Key>()
  const [confirm, setConfirm] = React.useState<{ direction: Direction; revision?: number }>()
  const [refresh, reload] = React.useReducer((i: number) => i + 1, 0)
  const [status, setStatus] = React.useState<Status | null>()
  const [info, setInfo] = React.useState<Record<string, Info>>()
  const { base, values, keys } = draft ?? { base: snapshot, values: {}, keys: { id: '', secret: '' } }
  const current = { enabled: false, autoSync: false, forcePathStyle: true, ...base.value, ...values }
  const { id, secret } = refs(base)
  React.useEffect(() => {
    let live = true
    setStatus(undefined)
    void readStatus().then(reply => { if (live) setStatus(reply.ok ? reply.value : null) }, () => { if (live) setStatus(null) })
    void describe([id, secret]).then(reply => { if (live) setInfo(reply.ok ? reply.value : undefined) }, () => { if (live) setInfo(undefined) })
    return () => { live = false }
  }, [readStatus, describe, refresh, snapshot.revision, id, secret])

  function edit(patch: Partial<Settings>, credentialsPatch: Partial<Secrets> = {}) {
    setFeedback(undefined)
    setConfirm(undefined)
    setDraft({ base, values: { ...values, ...patch }, keys: { ...keys, ...credentialsPatch } })
  }
  async function submit(direction?: Direction) {
    if (busy) return
    if (!direction && ((values.endpoint && !validEndpoint(values.endpoint)) ||
      (current.enabled && (!validEndpoint(current.endpoint ?? '') || !current.bucket?.trim() || !current.region?.trim())))) {
      setFeedback('invalid')
      return
    }
    setBusy(true)
    setFeedback(undefined)
    setConfirm(undefined)
    try {
      const message = direction ? await run(direction, confirm?.revision) : await save(base, values, keys)
      if (message === 'saved') setDraft(undefined)
      setFeedback(message)
    } catch { setFeedback(direction ? 'syncError' : 'saveError') }
    finally { setBusy(false); reload() }
  }
  const locked = busy || !snapshot.writable
  const canSync = !draft && !busy && status?.enabled && !status.ongoing
  const last = status?.lastPass
  return <section className="dsh-sync-s3" aria-busy={busy}>
    <style>{styles}</style>
    <div className="note">{t('privacy')}</div>
    <div className="row">{toggles.map(field => <label key={field}>
      <input type="checkbox" checked={current[field]} disabled={locked || (field === 'autoSync' && !current.enabled)}
        onChange={e => edit(field === 'enabled' && !e.target.checked ? { enabled: false, autoSync: false } : { [field]: e.target.checked })}/>
      {t(field)}
    </label>)}</div>
    <div className="fields">
      {fields.map(field => <label key={field}>{t(field)}
        <input className="text" type={field === 'endpoint' ? 'url' : 'text'} value={current[field] ?? ''} autoComplete="off" spellCheck={false}
          disabled={locked} onChange={e => edit({ [field]: e.target.value })}/>
      </label>)}
      {credentials.map(field => {
        const view = info?.[field === 'id' ? id : secret]
        return <label key={field}>{t(field)}
          <input className="text" type="password" autoComplete="new-password" value={keys[field]} disabled={locked || !view?.writable}
            placeholder={t(!view ? 'unknown' : !view.writable ? 'readonly' : view.configured ? 'keep' : 'missing')}
            onChange={e => edit({}, { [field]: e.target.value })}/>
        </label>
      })}
    </div>
    <div className="row">
      <button type="button" className="primary" disabled={locked || !draft} onClick={() => void submit()}>{t('save')}</button>
      <button type="button" disabled={busy || !draft} onClick={() => { setDraft(undefined); setFeedback(undefined) }}>{t('discard')}</button>
      {!snapshot.writable && t('readonly')}
    </div>
    <div role="status">
      {busy ? t('busy') : status === undefined ? t('loading') : !status ? t('statusError') : status.problem ||
        t(status.ongoing ? 'ongoing' : !status.enabled ? 'disabled' : status.autoSync ? 'auto' : 'ready')}
      {last && <div className="note">{new Date(last.finishedAt).toLocaleString()} · {t('report', last)}</div>}
      {feedback && <div role={feedback === 'saved' ? 'status' : 'alert'}>{t(feedback)}</div>}
    </div>
    <div className="row">
      {confirm ? <>
        <div>{t(confirm.direction === 'push' ? 'pushCheck' : 'pullCheck')}</div>
        <button type="button" disabled={!canSync} onClick={() => void submit(confirm.direction)}>{t('confirm')}</button>
        <button type="button" onClick={() => setConfirm(undefined)}>{t('cancel')}</button>
      </> : (['push', 'pull'] as const).map(direction => <button type="button" key={direction} disabled={!canSync}
        onClick={() => setConfirm({ direction, revision: snapshot.revision })}>{t(direction)}</button>)}
      <button type="button" disabled={busy} onClick={() => { setConfirm(undefined); reload() }}>{t('refresh')}</button>
    </div>
  </section>
}
