/** The Session listeners and the pass timers that drive one running engine automatically. */

import type { Context } from '@deepseek-ai/cordis'
import type { Session } from '@deepseek-ai/dsh-session'
import type { SessionSync } from './sync.ts'
import type { SyncPassReport } from './types.ts'

/** How a running engine paces its automatic passes. */
export interface PassPacing {
  /** Delay between full passes, in milliseconds. */
  readonly pollIntervalMs: number
  /** Quiet period between a Session checkpoint and the upload of its log, in milliseconds. */
  readonly uploadDebounceMs: number
}

/**
 * Run one engine's automatic passes: a full pass at once and then on the interval, and a flagged
 * pass after each Session checkpoint or disposal once `uploadDebounceMs` passed without another.
 * Each pass reports its outcome to `settled`, including its failure when it rejected.
 * @param ctx - context whose `session/flush` and `session/disposed` events flag a pass.
 * @param engine - the engine to run; its disposal stays with the caller.
 * @param pacing - poll interval and upload debounce.
 * @param settled - receiver of each pass's settlement.
 * @returns the stop function. It removes the listeners and timers and settles once no pass it scheduled is running.
 */
export function runPasses(
  ctx: Context,
  engine: SessionSync,
  pacing: PassPacing,
  settled: (result: PromiseSettledResult<SyncPassReport>) => void,
): () => Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped: Promise<void> | undefined
  const settle = (run: Promise<SyncPassReport>): void => {
    void run.then(
      report => settled({ status: 'fulfilled', value: report }),
      (error: unknown) => settled({ status: 'rejected', reason: error }),
    )
  }
  const run = (all: boolean): void => {
    settle(engine.synchronize('auto', all))
  }
  const schedule = (): void => {
    if (timer !== undefined || stopped !== undefined) return
    timer = setTimeout(() => {
      timer = undefined
      run(false)
    }, pacing.uploadDebounceMs)
  }
  const changed = (session: Session): void => {
    engine.markDirty(session.id)
    schedule()
  }
  const removeFlush = ctx.on('session/flush', changed)
  const removeDisposed = ctx.on('session/disposed', changed)
  const fire = (): void => { run(true) }
  const poll = setInterval(fire, pacing.pollIntervalMs)
  run(true)
  return (): Promise<void> => {
    stopped ??= (async () => {
      removeFlush()
      removeDisposed()
      if (timer !== undefined) clearTimeout(timer)
      clearInterval(poll)
    })()
    return stopped
  }
}
