/** Reconciliation of stored Session logs with their remote copies, one pass at a time. */

import { createHash, randomBytes } from 'node:crypto'
import { copyFile, mkdir, open, readFile, rename, stat, unlink, utimes } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { Session, SessionId, SessionStore } from '@deepseek-ai/dsh-session'
import { SessionAlreadyOwnedError } from '@deepseek-ai/dsh-session-persistence'
import type { SessionPersistence, SessionPersistenceSnapshot } from '@deepseek-ai/dsh-session-persistence'
import type { SyncDirection } from './direction.ts'
import type { ResolvedConfig } from './config.ts'
import { invalidConfig, ioFailure, isMissingFile, SessionSyncError } from './errors.ts'
import { logPathBelow, logPathUnder, sessionLogPath } from './keys.ts'
import type { SyncState } from './state.ts'
import type { RemoteObject, RemoteVersion, SyncGateway, SyncPassReport } from './types.ts'

/** One local session log below the sessions root. */
interface LocalLog {
  /** Object key this log syncs under. */
  readonly key: string
  /** Validated three-segment path below the sessions root. */
  readonly relative: string
  /** Absolute local path. */
  readonly path: string
  /** Stored Session the log belongs to. */
  readonly sessionId: SessionId
  /** Size and modification time of the file at its last observation. */
  readonly fingerprint: string
  /** Local modification time in Unix epoch milliseconds. */
  readonly modifiedMs: number
}

/** The local file a remote log is written to. */
interface Target {
  /** Validated three-segment path below the sessions root. */
  readonly relative: string
  /** Absolute local path. */
  readonly path: string
}

/** Size and modification time of one observed local file. */
interface LocalFile {
  readonly fingerprint: string
  readonly modifiedMs: number
}

/** One remote object and where its log lands locally. */
interface RemoteEntry {
  readonly object: RemoteObject
  readonly target: Target
}

/** Every stored Session the persistence backend lists. */
interface StoredSessions {
  /** Stored Sessions whose log file lies below the sessions root. */
  readonly logs: LocalLog[]
  /** Stored Sessions whose log has not materialized. */
  readonly pending: SessionId[]
}

/** A mutable pass report the pass's steps increment. */
type Report = { -readonly [K in keyof SyncPassReport]: SyncPassReport[K] }

/** What the reconciliation engine needs from its host. */
export interface SyncDependencies {
  readonly persistence: Pick<SessionPersistence, 'list' | 'open'>
  readonly sessions: Pick<SessionStore, 'get' | 'flush'>
  readonly gateway: SyncGateway
  /** Validated configuration naming the bucket, key prefixes, and limits. */
  readonly config: ResolvedConfig
  readonly state: SyncState
  /** Receiver of expected failures; each leaves its log to the next pass. */
  readonly warn: (message: string) => void
}

/** The persistence, the session store, and the configuration one pass lists the stored Sessions with. */
type Backend = Pick<SyncDependencies, 'persistence' | 'sessions' | 'config'>

function isVersion(object: RemoteObject): object is RemoteVersion {
  return 'sha256' in object
}

function emptyReport(direction: SyncDirection): SyncPassReport {
  return { direction, uploaded: 0, downloaded: 0, conflicts: 0, withheld: 0, failed: 0 }
}

/**
 * Confirm that the mounted persistence backend stores each Session as a file below the sessions root.
 * @param backend - the backend, the session store, and a validated configuration.
 * @returns resolution when every stored log lies below `sessionsRoot`.
 * @throws {SessionSyncError} `SESSION_SYNC_INVALID_CONFIG` when a log lies elsewhere or the backend keeps no per-Session file.
 */
export async function verifyBackend(backend: Backend): Promise<void> {
  await listStored(backend)
}

/**
 * Reconciles each stored Session log with its remote copy. A full pass compares every local log and
 * every remote object; a flagged pass covers only the Sessions that reported a checkpoint or disposal.
 * Passes run one at a time in arrival order, and each caller observes its own pass's report.
 *
 * A `push` pass replaces every differing remote copy with the local copy, preserving the replaced
 * remote copy under the conflicts prefix. A `pull` pass replaces every differing local copy with the
 * remote copy, preserving the replaced local copy below the state directory. An `auto` pass transfers
 * each side's changes toward the other and settles a change on both sides by modification time,
 * preserving the loser. A log a live or locally owned Session writes keeps its local copy in every
 * direction.
 */
export class SessionSync {
  private readonly flagged = new Set<SessionId>()
  private readonly lifetime = new AbortController()
  private chain: Promise<unknown> = Promise.resolve()
  private suppressing: SessionId | undefined

  constructor(private readonly deps: SyncDependencies) {}

  /**
   * Report a Session whose log may have changed. The checkpoint the engine itself requests before
   * an upload does not count as a change.
   * @param sessionId - the changed Session.
   */
  markDirty(sessionId: SessionId): void {
    if (!this.lifetime.signal.aborted && this.suppressing !== sessionId) this.flagged.add(sessionId)
  }

  /**
   * Run one pass in the given direction once the passes before it settle.
   * @param direction - which side a conflict of this pass favors.
   * @param all - compare every local log and remote object; `false` covers only flagged Sessions.
   * @returns the pass's report, or an empty one when the engine already stopped.
   * @throws {SessionSyncError} when the pass itself failed before reconciling logs, or the state write failed.
   */
  synchronize(direction: SyncDirection, all: boolean): Promise<SyncPassReport> {
    if (this.lifetime.signal.aborted) return Promise.resolve(emptyReport(direction))
    // The chain never rejects: each settled pass link swallows its own outcome.
    const run = this.chain.then(() => this.pass(direction, all))
    this.chain = run.then(() => undefined, () => undefined)
    return run
  }

  /**
   * Stop accepting passes and wait for the running one to settle.
   * @returns resolution once no pass is running.
   */
  async dispose(): Promise<void> {
    this.lifetime.abort()
    await this.chain
  }

  private async pass(direction: SyncDirection, all: boolean): Promise<SyncPassReport> {
    const report: Report = { ...emptyReport(direction) }
    try {
      const local = await this.localLogs()
      if (!all && direction === 'auto') return await this.flaggedPass(local, report)
      const remote = await this.remoteEntries()
      if (direction === 'pull') return await this.pullPass(local, remote, report)
      if (direction === 'push') return await this.pushPass(local, remote, report)
      return await this.autoPass(local, remote, report)
    } finally {
      await this.deps.state.save()
    }
  }

  /** Reconcile only the Sessions that reported a checkpoint or disposal. */
  private async flaggedPass(local: ReadonlyMap<string, LocalLog>, report: Report): Promise<SyncPassReport> {
    for (const id of [...this.flagged]) {
      if (this.lifetime.signal.aborted) return report
      this.flagged.delete(id)
      const log = [...local.values()].find(candidate => candidate.sessionId === id)
      if (log === undefined) continue
      await this.contain(async () => {
        await this.reconcile(log.key, log, await this.deps.gateway.inspect(log.key, this.lifetime.signal), report)
      }, report)
    }
    return report
  }

  /** Bring every differing remote copy to this machine, where the remote copy wins. */
  private async pullPass(
    local: ReadonlyMap<string, LocalLog>,
    remote: ReadonlyMap<string, RemoteEntry>,
    report: Report,
  ): Promise<SyncPassReport> {
    for (const [key, entry] of remote) {
      if (this.lifetime.signal.aborted) return report
      await this.contain(() => this.pullOne(key, entry, local.get(key), report), report)
    }
    return report
  }

  /** Bring every differing local copy to the bucket, where the local copy wins. */
  private async pushPass(
    local: ReadonlyMap<string, LocalLog>,
    remote: ReadonlyMap<string, RemoteEntry>,
    report: Report,
  ): Promise<SyncPassReport> {
    for (const [key, log] of local) {
      if (this.lifetime.signal.aborted) return report
      await this.contain(() => this.pushOne(key, log, remote.get(key)?.object, report), report)
    }
    return report
  }

  /** Reconcile both sides of every log, then apply the remote-only arrivals. */
  private async autoPass(
    local: ReadonlyMap<string, LocalLog>,
    remote: ReadonlyMap<string, RemoteEntry>,
    report: Report,
  ): Promise<SyncPassReport> {
    for (const [key, log] of local) {
      if (this.lifetime.signal.aborted) return report
      await this.contain(() => this.reconcile(key, log, remote.get(key)?.object, report), report)
    }
    for (const [key, entry] of remote) {
      if (this.lifetime.signal.aborted) return report
      if (local.has(key)) continue
      await this.contain(() => this.receive(key, entry, report), report)
    }
    return report
  }

  /**
   * Bring one remote object to this machine, where the remote copy wins and the local loser is preserved
   * only when it left the agreed version.
   */
  private async pullOne(key: string, entry: RemoteEntry, log: LocalLog | undefined, report: Report): Promise<void> {
    const base = this.deps.state.get(key)
    const listed = entry.object
    if (base?.withheld === listed.etag) return
    if (log !== undefined && base !== undefined && base.baseEtag === listed.etag && base.localFingerprint === log.fingerprint) return
    const remote = await this.version(key, listed)
    if (remote === undefined) return
    if (log === undefined) {
      await this.download(key, entry.target, remote, undefined, report, false)
      return
    }
    const localSha256 = await this.localSha(log)
    if (remote.sha256 === localSha256) {
      this.agree(key, remote, log)
      return
    }
    await this.download(key, entry.target, remote, log, report, base?.baseSha256 === undefined || localSha256 !== base.baseSha256)
  }

  /** Store one local log's bytes remotely, where the local copy wins and the remote loser is preserved. */
  private async pushOne(key: string, log: LocalLog, listed: RemoteObject | undefined, report: Report): Promise<void> {
    const base = this.deps.state.get(key)
    if (base?.withheld === log.fingerprint) return
    if (base !== undefined && listed !== undefined && base.baseEtag === listed.etag && base.localFingerprint === log.fingerprint) return
    const remote = listed === undefined ? undefined : await this.version(key, listed)
    /* v8 ignore next -- the present-remote path runs in every push; range subtraction reports its count negative */
    if (remote === undefined) return this.storeLocal(key, log, report)
    const drained = await this.drainAndRead(key, log, report)
    if (drained === undefined) return
    if (remote.sha256 === createHash('sha256').update(drained.bytes).digest('hex')) {
      this.agree(key, remote, { ...log, fingerprint: drained.before.fingerprint, modifiedMs: drained.before.modifiedMs })
      return
    }
    // The replaced remote copy is preserved only when it left the version both sides last agreed on.
    if (base?.baseSha256 === undefined || remote.sha256 !== base.baseSha256) {
      await this.preserveRemote(key, remote, report)
    }
    await this.storeRead(key, log, drained.before, drained.bytes, report)
  }

  /** Bring one stored log and its remote copy to the same content, by whichever side changed. */
  private async reconcile(key: string, log: LocalLog, listed: RemoteObject | undefined, report: Report): Promise<void> {
    const base = this.deps.state.get(key)
    const withheld = base?.withheld
    if (withheld !== undefined && (withheld === log.fingerprint || withheld === listed?.etag)) return
    if (listed === undefined) {
      await this.storeLocal(key, log, report)
      return
    }
    const unchanged = base !== undefined && base.baseEtag === listed.etag
    if (!unchanged) {
      const remote = await this.version(key, listed)
      if (remote === undefined) {
        await this.storeLocal(key, log, report)
        return
      }
      const localSha256 = await this.localSha(log)
      if (localSha256 === remote.sha256) {
        this.agree(key, remote, log)
        return
      }
      if (localSha256 === base?.baseSha256) {
        await this.download(key, { relative: log.relative, path: log.path }, remote, log, report, false)
        return
      }
      if (remote.sha256 === base?.baseSha256) {
        await this.storeLocal(key, log, report)
        return
      }
      await this.settle(key, log, remote, report)
      return
    }
    if (log.fingerprint === base.localFingerprint) return
    const localSha256 = await this.localSha(log)
    if (localSha256 === base.baseSha256) this.agree(key, { ...listed, sha256: localSha256 }, log)
    else await this.storeLocal(key, log, report)
  }

  /** Bring one remote object to this machine, where no stored log holds its key. */
  private async receive(key: string, entry: RemoteEntry, report: Report): Promise<void> {
    const base = this.deps.state.get(key)
    const listed = entry.object
    if (base?.withheld === listed.etag) return
    if (base !== undefined && base.baseEtag === listed.etag && base.localFingerprint === undefined) return
    const remote = await this.version(key, listed)
    if (remote !== undefined) await this.download(key, entry.target, remote, undefined, report, false)
  }

  /** Apply the newer copy and preserve the other; an equal modification time favors the remote copy. */
  private async settle(key: string, log: LocalLog, remote: RemoteVersion, report: Report): Promise<void> {
    if (log.modifiedMs > remote.lastModified) {
      const preserved = `${this.deps.config.conflictsPrefix}${log.relative}.${remote.sha256}`
      this.deps.warn(`session-sync-s3: ${JSON.stringify(key)} changed on this machine and remotely; the newer local copy replaces the remote copy, which is preserved as ${JSON.stringify(preserved)}`)
      await this.preserveRemote(key, remote, report)
      await this.storeLocal(key, log, report)
      return
    }
    this.deps.warn(`session-sync-s3: ${JSON.stringify(key)} changed on this machine and remotely; the newer remote copy replaces the local copy, which is preserved below ${JSON.stringify(join(this.deps.config.stateDir, 'conflicts'))}`)
    await this.download(key, { relative: log.relative, path: log.path }, remote, log, report, true)
  }

  /** Drain a live Session, then read its log's current bytes and fingerprint. */
  private async drainAndRead(key: string, log: LocalLog, report: Report): Promise<{ before: LocalFile; bytes: Uint8Array } | undefined> {
    const session = this.deps.sessions.get(log.sessionId)
    if (session !== undefined && !(await this.checkpoint(session, key))) {
      report.failed++
      return undefined
    }
    const before = await fingerprintOf(log.path)
    if (before === undefined) return undefined
    return { before, bytes: await this.readLog(log.path) }
  }

  /** Read a log after any live-Session drain and store its bytes remotely. */
  private async storeLocal(key: string, log: LocalLog, report: Report): Promise<void> {
    const drained = await this.drainAndRead(key, log, report)
    if (drained === undefined) return
    await this.storeRead(key, log, drained.before, drained.bytes, report)
  }

  /** Store already-read bytes remotely and record the agreement, size limits permitting. */
  private async storeRead(key: string, log: LocalLog, before: LocalFile, bytes: Uint8Array, report: Report): Promise<void> {
    if (bytes.byteLength > this.deps.config.maxObjectBytes) {
      report.withheld++
      this.withhold(key, before.fingerprint)
      this.deps.warn(`session-sync-s3: session log ${JSON.stringify(key)} is ${bytes.byteLength} bytes, above maxObjectBytes; it stays on this machine`)
      return
    }
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const stored = await this.deps.gateway.put(key, bytes, sha256, this.lifetime.signal)
    const after = await fingerprintOf(log.path)
    report.uploaded++
    this.agree(key, { ...stored, sha256 }, before.fingerprint === after?.fingerprint ? after : undefined)
  }

  /** Write one remote copy's bytes to the local log it belongs to, replacing the current local file. */
  private async download(
    key: string,
    target: Target,
    remote: RemoteVersion,
    log: LocalLog | undefined,
    report: Report,
    preserve: boolean,
  ): Promise<void> {
    if (remote.size > this.deps.config.maxObjectBytes) {
      report.withheld++
      this.withhold(key, remote.etag)
      this.deps.warn(`session-sync-s3: remote session log ${JSON.stringify(key)} is ${remote.size} bytes, above maxObjectBytes; it stays in the bucket`)
      return
    }
    if (log !== undefined) {
      if (!(await this.replaceable(log))) {
        report.failed++
        this.deps.warn(`session-sync-s3: session ${JSON.stringify(log.sessionId)} is open on this machine, so the remote copy is not applied; close the Session to receive it`)
        return
      }
      if (preserve) await this.preserveLocal(key, log, report)
    }
    const temporary = join(dirname(target.path), `.sync-${randomBytes(6).toString('hex')}.part`)
    try {
      await io(`create the directory of ${JSON.stringify(target.path)}`, () => mkdir(dirname(target.path), { recursive: true }))
      await this.fetch(remote, temporary)
      await io(`publish ${JSON.stringify(target.path)}`, () => rename(temporary, target.path))
    } catch (error) {
      try {
        await unlink(temporary)
      } catch (_leftover) {
        // An incomplete temporary file is never read as a session log, so leaving it behind loses nothing.
      }
      throw error
    }
    report.downloaded++
    this.agree(key, remote, await fingerprintOf(target.path))
  }

  private async fetch(remote: RemoteVersion, temporary: string): Promise<void> {
    const download = await this.deps.gateway.open(remote.key, this.lifetime.signal)
    const file = await io(`create ${JSON.stringify(temporary)}`, () => open(temporary, 'wx'))
    try {
      const hash = createHash('sha256')
      for await (const chunk of download.chunks) {
        hash.update(chunk)
        await io(`write ${JSON.stringify(temporary)}`, () => file.writeFile(chunk))
      }
      if (hash.digest('hex') !== remote.sha256) {
        throw new SessionSyncError(`session-sync-s3: the downloaded bytes of ${JSON.stringify(remote.key)} do not match their recorded digest`, 'SESSION_SYNC_IO_FAILED')
      }
      const time = new Date(remote.lastModified)
      await io(`stamp ${JSON.stringify(temporary)}`, () => utimes(temporary, time, time))
    } catch (error) {
      throw error instanceof SessionSyncError ? error : ioFailure(`read the object storage stream of ${JSON.stringify(remote.key)}`, error)
    } finally {
      await io(`close ${JSON.stringify(temporary)}`, () => file.close())
    }
  }

  /** Preserve the local copy of one key below the state directory before a remote copy replaces it. */
  private async preserveLocal(key: string, log: LocalLog, report: Report): Promise<void> {
    const sha256 = await this.localSha(log)
    const preserved = `${logPathUnder(join(this.deps.config.stateDir, 'conflicts'), key.slice(this.deps.config.sessionsPrefix.length))}.${sha256}`
    await io(`create the directory of ${JSON.stringify(preserved)}`, () => mkdir(dirname(preserved), { recursive: true }))
    await io(`preserve the local copy of ${JSON.stringify(key)}`, () => copyFile(log.path, preserved))
    report.conflicts++
  }

  /** Preserve the remote copy of one key under the conflicts prefix before a local copy replaces it. */
  private async preserveRemote(key: string, remote: RemoteVersion, report: Report): Promise<void> {
    const preserved = `${this.deps.config.conflictsPrefix}${key.slice(this.deps.config.sessionsPrefix.length)}.${remote.sha256}`
    await this.deps.gateway.copy(key, preserved, this.lifetime.signal)
    report.conflicts++
  }

  /** A live Session, or one another holder on this machine writes, keeps its local log. */
  private async replaceable(log: LocalLog): Promise<boolean> {
    if (this.deps.sessions.get(log.sessionId) !== undefined) return false
    try {
      const handle = await this.deps.persistence.open(log.sessionId, 'write')
      await handle.close()
      return true
    } catch (error) {
      if (error instanceof SessionAlreadyOwnedError) return false
      throw new SessionSyncError(`session-sync-s3: cannot confirm that session ${JSON.stringify(log.sessionId)} is idle before replacing its log: ${String(error)}`, 'SESSION_SYNC_IO_FAILED', { cause: error })
    }
  }

  /** Drain a live Session before its log is read; a failed drain keeps the log off the bucket. */
  private async checkpoint(session: Session, key: string): Promise<boolean> {
    this.suppressing = session.id
    try {
      await this.deps.sessions.flush(session)
      return true
    } catch (error) {
      this.deps.warn(`session-sync-s3: cannot read ${JSON.stringify(key)} for upload because its Session checkpoint failed: ${String(error)}`)
      return false
    } finally {
      this.suppressing = undefined
    }
  }

  private version(key: string, listed: RemoteObject): Promise<RemoteVersion | undefined> {
    return isVersion(listed) ? Promise.resolve(listed) : this.deps.gateway.inspect(key, this.lifetime.signal)
  }

  private agree(key: string, version: RemoteVersion, local: LocalFile | undefined): void {
    this.deps.state.set(key, local === undefined
      ? { baseEtag: version.etag, baseSha256: version.sha256 }
      : { baseEtag: version.etag, baseSha256: version.sha256, localFingerprint: local.fingerprint, localSha256: version.sha256 })
  }

  private withhold(key: string, token: string): void {
    this.deps.state.set(key, { ...this.deps.state.get(key), withheld: token })
  }

  private async localSha(log: LocalLog): Promise<string> {
    const memo = this.deps.state.get(log.key)
    if (memo?.localFingerprint === log.fingerprint && memo.localSha256 !== undefined) return memo.localSha256
    const sha256 = createHash('sha256').update(await this.readLog(log.path)).digest('hex')
    this.deps.state.set(log.key, { ...memo, localFingerprint: log.fingerprint, localSha256: sha256 })
    return sha256
  }

  private readLog(path: string): Promise<Buffer> {
    return io(`read the session log ${JSON.stringify(path)}`, () => readFile(path))
  }

  /** The stored logs below the sessions root, keyed by their remote object key. */
  private async localLogs(): Promise<Map<string, LocalLog>> {
    const stored = await listStored(this.deps)
    const logs = new Map<string, LocalLog>()
    for (const log of stored.logs) logs.set(log.key, log)
    return logs
  }

  /** The remote objects in the sessions prefix, keyed by their object key. */
  private async remoteEntries(): Promise<Map<string, RemoteEntry>> {
    const { sessionsPrefix, sessionsRoot } = this.deps.config
    const entries = new Map<string, RemoteEntry>()
    for (const object of await this.deps.gateway.list(this.lifetime.signal)) {
      const relative = object.key.startsWith(sessionsPrefix) ? sessionLogPath(object.key.slice(sessionsPrefix.length)) : undefined
      if (relative === undefined) {
        this.deps.warn(`session-sync-s3: skipping the remote object ${JSON.stringify(object.key)} because it is not a session log below ${JSON.stringify(sessionsPrefix)}`)
        continue
      }
      entries.set(object.key, { object, target: { relative, path: logPathUnder(sessionsRoot, relative) } })
    }
    return entries
  }

  /** Run one log's step; an expected failure is reported and the next pass retries the log. */
  private async contain(step: () => Promise<void>, report: Report): Promise<void> {
    try {
      await step()
    } catch (error) {
      if (this.lifetime.signal.aborted) return
      if (!(error instanceof SessionSyncError)) throw error
      report.failed++
      this.deps.warn(error.message)
    }
  }
}

/**
 * List the stored Sessions with their log files, and confirm that each log lies in the three-segment
 * layout below the sessions root of the configuration.
 * @param backend - the backend, the session store, and a validated configuration.
 * @returns the stored Sessions with a log file and those whose log has not materialized.
 * @throws {SessionSyncError} `SESSION_SYNC_INVALID_CONFIG` when a log lies outside `sessionsRoot` or the backend
 *   keeps no per-Session file; `SESSION_SYNC_IO_FAILED` when the backend or a log file cannot be read.
 */
async function listStored(backend: Backend): Promise<StoredSessions> {
  const { sessionsRoot, sessionsPrefix } = backend.config
  const logs: LocalLog[] = []
  const pending: SessionId[] = []
  let fileBackend = false
  for (const snapshot of await listSessions(backend)) {
    const id = snapshot.header.id
    if (snapshot.location === undefined) {
      pending.push(id)
      continue
    }
    if (snapshot.location.kind !== 'jsonl') {
      throw invalidConfig(`session ${JSON.stringify(id)} is stored as ${JSON.stringify(snapshot.location.kind)}; the session-persistence-jsonl backend is required`)
    }
    fileBackend = true
    const relative = logPathBelow(sessionsRoot, snapshot.location.path)
    if (relative === undefined) {
      throw invalidConfig(`the session log ${JSON.stringify(snapshot.location.path)} does not lie in the three-segment layout below sessionsRoot ${JSON.stringify(sessionsRoot)}`)
    }
    const file = await fingerprintOf(snapshot.location.path)
    if (file === undefined) continue
    logs.push({ key: `${sessionsPrefix}${relative}`, relative, path: snapshot.location.path, sessionId: id, ...file })
  }
  const idle = pending.find(id => backend.sessions.get(id) === undefined)
  if (!fileBackend && idle !== undefined) {
    throw invalidConfig(`session ${JSON.stringify(idle)} is stored without a per-session file; the session-persistence-jsonl backend is required`)
  }
  return { logs, pending }
}

async function listSessions(backend: Backend): Promise<readonly SessionPersistenceSnapshot[]> {
  try {
    return await backend.persistence.list()
  } catch (error) {
    throw ioFailure('list the stored sessions', error)
  }
}

async function fingerprintOf(path: string): Promise<LocalFile | undefined> {
  try {
    const info = await stat(path, { bigint: true })
    return { fingerprint: `${info.size}:${info.mtimeNs}`, modifiedMs: Number(info.mtimeMs) }
  } catch (error) {
    /* v8 ignore next -- absence is exercised; no portable reproducer exists for a stat failure other than absence */
    if (isMissingFile(error)) return undefined
    /* v8 ignore next -- the io wrapping of that failure class is covered through the log read */
    throw ioFailure(`read the file times of ${JSON.stringify(path)}`, error)
  }
}

async function io<T>(operation: string, run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    throw ioFailure(operation, error)
  }
}
