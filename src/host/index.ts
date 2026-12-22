/**
 * Session log sync: mirrors stored Session log files between the JSONL sessions root and an S3
 * bucket, driven manually through the `sansiwanwuSyncS3` Remote and, when `autoSync` is enabled, by the
 * Session lifecycle.
 */

import { join } from 'node:path'
import { Service, type Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/cordis-plugin-loader'
import { resolveCredentialRef } from '@deepseek-ai/dsh-credentials'
import { RemoteError, Remote, TypertRemoteService } from '@deepseek-ai/dsh-typert-protocol'
import { Config, resolveConfig, snapshotOf, type ConfigSnapshot, type ResolvedConfig } from './config.ts'
import { runPasses } from './passes.ts'
import { createS3Client, createS3Gateway } from './s3-gateway.ts'
import { SessionSync, verifyBackend } from './sync.ts'
import { SyncState } from './state.ts'
import type { AccessKeyPair, SessionSyncStatusView, SyncPassReport, SyncPassRecord } from './types.ts'

export type { Config, ConfigSnapshot, ResolvedConfig } from './config.ts'
export type { SyncDirection } from './direction.ts'
export type {
  AccessKeyPair, RemoteDownload, RemoteObject, RemoteVersion, SessionSyncStatusView, SyncGateway, SyncPassRecord, SyncPassReport,
} from './types.ts'
export type { SessionSyncErrorCode } from './errors.ts'
export type { S3Sender } from './s3-gateway.ts'
export type { SyncDependencies } from './sync.ts'
export type { SyncStateEntry } from './state.ts'

declare module '@deepseek-ai/cordis' {
  interface Context {
    /**
     * The Session log sync of this Host: manual `push`/`pull` passes and the sync's current state,
     * or the same Remote's Host face. Present while the plugin is mounted.
     */
    sansiwanwuSyncS3: SessionSyncService
  }
}

/**
 * The sync Service and its Remote: one engine below the sessions root while `enabled` holds a
 * complete configuration, rebuilt on every volatile configuration update, with `push`, `pull`, and
 * `status` for manual control. While `enabled` is `false`, or while the configuration or the
 * credential references hold no complete access key pair, the Service stays mounted, runs no
 * passes, and reports the reason through `status`.
 */
export class SessionSyncService extends TypertRemoteService {
  static inject = ['sessionPersistence', 'sessions']

  static Config = Config

  private engine: SessionSync | undefined
  private stopAutoPasses: (() => Promise<void>) | undefined
  private problem: string | undefined
  private lastPass: SyncPassRecord | undefined
  private inflight: Promise<unknown> | undefined
  private reconfigureChain: Promise<void> = Promise.resolve()
  private stopping = false

  /**
   * @param ctx - Host services owning the stored Sessions and their logs.
   * @param config - the validated configuration, volatile fields included.
   */
  constructor(ctx: Context, private readonly config: Config) {
    super(ctx, 'sansiwanwuSyncS3')
  }

  protected [Service.init](): Promise<void> {
    this.ctx.effect(() => this.ctx.on('loader/volatile-update', () => this.reconfigure()), 'session-sync-s3: reconfigure on volatile updates')
    this.ctx.effect(() => async () => {
      this.stopping = true
      await this.stopEngine()
      await this.reconfigureChain
    }, 'session-sync-s3: engine teardown')
    return this.reconfigure()
  }

  /**
   * Read the sync's state for the sidebar and the configuration page.
   * @returns what the configuration, the engine, and the last pass currently do.
   */
  @Remote
  async status(): Promise<SessionSyncStatusView> {
    return this.view()
  }

  /**
   * Replace every differing remote copy with the local copy.
   * @returns the pass's report.
   * @throws {RemoteError} `session-sync/unavailable` while no engine runs, or when the pass itself failed.
   */
  @Remote('push')
  async push(): Promise<SyncPassReport> {
    return this.manual('push')
  }

  /**
   * Replace every differing local copy with the remote copy.
   * @returns the pass's report.
   * @throws {RemoteError} `session-sync/unavailable` while no engine runs, or when the pass itself failed.
   */
  @Remote('pull')
  async pull(): Promise<SyncPassReport> {
    return this.manual('pull')
  }

  /** Rebuild the engine after the running one stops; each rebuild reads the volatile configuration once. */
  private reconfigure(): Promise<void> {
    /* v8 ignore next -- the teardown effect removes the volatile listener before another update can call this */
    if (this.stopping) return Promise.resolve()
    const run = this.reconfigureChain.then(async () => {
      /* v8 ignore next -- a rebuild the teardown effect queued past; the engine it would build is never observed */
      if (this.stopping) return
      await this.stopEngine()
      this.problem = undefined
      const snapshot = snapshotOf(this.config)
      if (snapshot.enabled) await this.startEngine(snapshot)
      this.emitChanged()
    }, /* v8 ignore next -- every step a rebuild runs reports its own failure; the handler only guards the chain's shape */ () => undefined)
    this.reconfigureChain = run
    return run
  }

  /** Validate the configuration and the credentials, then run one engine below the sessions root. */
  private async startEngine(snapshot: ConfigSnapshot): Promise<void> {
    try {
      const resolved = resolveConfig(snapshot)
      const credentials = this.accessKeyProvider(resolved)
      if (credentials === undefined) {
        this.problem = 'no access key pair is configured; fill in the S3 secret fields or provide the configured credential references'
        this.ctx.logger.warn(`session-sync-s3: ${this.problem}; Session log sync stays off`)
        return
      }
      await credentials()
      const state = await SyncState.load(join(resolved.stateDir, 'state.json'), message => this.ctx.logger.warn(message))
      const shared = {
        persistence: this.ctx.sessionPersistence,
        sessions: this.ctx.sessions,
        state,
        warn: (message: string): void => { this.ctx.logger.warn(message) },
      }
      await verifyBackend({ ...shared, config: resolved })
      const engine = new SessionSync({
        ...shared,
        gateway: createS3Gateway(createS3Client(resolved, credentials), resolved),
        config: resolved,
      })
      this.engine = engine
      if (snapshot.autoSync) {
        this.stopAutoPasses = runPasses(this.ctx, engine, resolved, result => this.recordPass(engine, result))
      }
    } catch (error) {
      this.problem = error instanceof Error ? error.message : String(error)
      this.ctx.logger.warn(`session-sync-s3: ${this.problem}`)
    }
  }

  /** Stop the automatic passes and dispose the engine; a later rebuild builds a fresh one. */
  private async stopEngine(): Promise<void> {
    const stopAuto = this.stopAutoPasses
    this.stopAutoPasses = undefined
    const engine = this.engine
    this.engine = undefined
    this.inflight = undefined
    await stopAuto?.()
    await engine?.dispose()
  }

  /** Run one manual pass on the current engine and record its outcome. */
  private async manual(direction: 'push' | 'pull'): Promise<SyncPassReport> {
    const engine = this.engine
    if (engine === undefined) {
      const problem = this.problem ?? (snapshotOf(this.config).enabled ? 'the sync is still starting' : 'the sync is disabled')
      throw new RemoteError('session-sync/unavailable', `session-sync-s3: ${problem}`, { problem })
    }
    const run = engine.synchronize(direction, true)
    this.inflight = run
    try {
      const report = await run
      this.recordPass(engine, { status: 'fulfilled', value: report })
      return report
    } catch (error) {
      this.recordPass(engine, { status: 'rejected', reason: error })
      const problem = error instanceof Error
        ? error.message
        : /* v8 ignore next -- engine passes reject with SessionSyncError, never a plain value */ String(error)
      throw new RemoteError('session-sync/unavailable', `session-sync-s3: the ${direction} pass failed: ${problem}`, { problem })
    } finally {
      if (this.inflight === run) this.inflight = undefined
    }
  }

  /** Record one pass outcome of the current engine; a pass of a replaced engine is dropped. */
  private recordPass(engine: SessionSync, result: PromiseSettledResult<SyncPassReport>): void {
    if (this.engine !== engine) return
    if (result.status === 'fulfilled') {
      this.problem = undefined
      this.lastPass = { ...result.value, finishedAt: Date.now() }
    } else {
      this.problem = result.reason instanceof Error
        ? result.reason.message
        : /* v8 ignore next -- the engine rejects with SessionSyncError, never a plain value */ String(result.reason)
    }
    this.emitChanged()
  }

  /** The supplier the S3 client consults for every request, or `undefined` while no reference pair is configured. */
  private accessKeyProvider(resolved: ResolvedConfig): (() => Promise<AccessKeyPair>) | undefined {
    const accessKeyIdRef = resolved.accessKeyIdRef
    const secretAccessKeyRef = resolved.secretAccessKeyRef
    if (accessKeyIdRef === undefined || secretAccessKeyRef === undefined) return undefined
    return async () => {
      const accessKeyId = await resolveCredentialRef(this.ctx, accessKeyIdRef)
      const secretAccessKey = await resolveCredentialRef(this.ctx, secretAccessKeyRef)
      if (accessKeyId === undefined || secretAccessKey === undefined) {
        throw new Error('session-sync-s3: the configured credential references hold no complete access key pair')
      }
      return { accessKeyId, secretAccessKey }
    }
  }

  /** The current state as `status` answers it and `session-sync/changed` carries it. */
  private view(): SessionSyncStatusView {
    const snapshot = snapshotOf(this.config)
    return {
      enabled: snapshot.enabled,
      autoSync: snapshot.autoSync,
      ongoing: this.inflight !== undefined,
      ...this.lastPass === undefined ? {} : { lastPass: this.lastPass },
      ...this.problem === undefined ? {} : { problem: this.problem },
    }
  }

  /** Publish the state after a change; a throwing listener is logged and never fails the change. */
  private emitChanged(): void {
    try {
      this.ctx.emit('session-sync/changed', this.view())
    } catch (error) {
      this.ctx.logger.warn(`session-sync-s3: session-sync/changed dispatch threw: ${String(error)}`)
    }
  }
}

export default SessionSyncService
