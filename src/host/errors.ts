/** Coded failures of the Session log sync and the conversions from foreign failures. */

import { HarnessError } from '@deepseek-ai/dsh-error'

/** Every machine-routable Session log sync failure. */
export const SESSION_SYNC_ERROR_CODES = [
  'SESSION_SYNC_INVALID_CONFIG',
  'SESSION_SYNC_IO_FAILED',
  'SESSION_SYNC_REMOTE_FAILED',
] as const

/** One Session log sync failure code. */
export type SessionSyncErrorCode = (typeof SESSION_SYNC_ERROR_CODES)[number]

/**
 * A Session log sync failure. `SESSION_SYNC_INVALID_CONFIG` names a configuration field to correct,
 * `SESSION_SYNC_IO_FAILED` a local file operation that failed, and `SESSION_SYNC_REMOTE_FAILED` an
 * object storage request that the next pass retries.
 */
export class SessionSyncError extends HarnessError {
  override readonly code: SessionSyncErrorCode

  constructor(message: string, code: SessionSyncErrorCode, options?: ErrorOptions) {
    super(message, code, options)
    this.name = 'SessionSyncError'
    this.code = code
  }
}

/**
 * Report a configuration constraint that the plugin's configuration violates.
 * @param message - the violated constraint, without the plugin prefix.
 * @param cause - the failure that revealed the violation, when one exists.
 * @returns the coded error.
 */
export function invalidConfig(message: string, cause?: unknown): SessionSyncError {
  return new SessionSyncError(`session-sync-s3: ${message}`, 'SESSION_SYNC_INVALID_CONFIG', options(cause))
}

/**
 * Convert a failed object storage request. An error this package already coded keeps its code.
 * @param error - the failure the request rejected with.
 * @returns the coded error with the failure as its cause.
 */
export function remoteFailure(error: unknown): SessionSyncError {
  if (error instanceof SessionSyncError) return error
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
  return new SessionSyncError(`session-sync-s3: object storage request failed (${detail})`, 'SESSION_SYNC_REMOTE_FAILED', { cause: error })
}

/**
 * Convert a failed local file operation.
 * @param operation - the operation and the path it touched.
 * @param error - the failure the operation rejected with.
 * @returns the coded error with the failure as its cause.
 */
export function ioFailure(operation: string, error: unknown): SessionSyncError {
  return new SessionSyncError(`session-sync-s3: cannot ${operation}: ${String(error)}`, 'SESSION_SYNC_IO_FAILED', { cause: error })
}

/**
 * Whether a local file operation failed because its target does not exist.
 * @param error - the failure the operation rejected with.
 * @returns `true` for `ENOENT`, which callers treat as an absent file rather than a fault.
 */
export function isMissingFile(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT'
}

function options(cause: unknown): ErrorOptions | undefined {
  return cause === undefined ? undefined : { cause }
}
