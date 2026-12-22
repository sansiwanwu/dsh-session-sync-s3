/** Key and path grammar of the JSONL session log layout. */

import { join, relative } from 'node:path'

/** One key or path segment: letters, digits, `.`, `_`, `~`, and `-`, but neither `.` nor `..`. */
export const KEY_SEGMENT = /^(?!\.{1,2}$)[A-Za-z0-9._~-]+$/u
const LOG_FILENAME = /^session(?:\.v[1-9][0-9]*)?\.jsonl(?:\.zstd)?$/u

/**
 * Whether a slash-separated path has the JSONL backend's three-segment form: a project directory,
 * a session directory, and a canonical log filename.
 * @param path - candidate with `/` separators.
 * @returns the same string when well-formed, else `undefined`.
 */
export function sessionLogPath(path: string): string | undefined {
  const segments = path.split('/')
  const [project, session, filename] = segments
  if (segments.length !== 3 || project === undefined || session === undefined || filename === undefined) return undefined
  return KEY_SEGMENT.test(project) && KEY_SEGMENT.test(session) && LOG_FILENAME.test(filename) ? path : undefined
}

/**
 * Express one stored log path as its slash-separated path below the sessions root.
 * @param root - absolute sessions root.
 * @param path - absolute stored log path.
 * @returns the three-segment relative path, or `undefined` when the log lies outside `root` or has another form.
 */
export function logPathBelow(root: string, path: string): string | undefined {
  return sessionLogPath(relative(root, path).replaceAll('\\', '/'))
}

/**
 * Locate one remote key's local file below the sessions root.
 * @param root - absolute sessions root.
 * @param keyPath - the three-segment path a validated key carries.
 * @returns the absolute local log path.
 */
export function logPathUnder(root: string, keyPath: string): string {
  return join(root, ...keyPath.split('/'))
}
