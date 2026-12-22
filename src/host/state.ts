/** Disposable per-key sync memo: the last agreed remote version and the last observed local content. */

import { randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { ioFailure, isMissingFile } from './errors.ts'

/** What the sync remembers about one session log. */
export interface SyncStateEntry {
  /** Remote version token both sides last agreed on; absent before the first agreement. */
  readonly baseEtag?: string
  /** Content digest both sides last agreed on; absent before the first agreement. */
  readonly baseSha256?: string
  /** Fingerprint of the local file at its last observation; absent while the file was missing. */
  readonly localFingerprint?: string
  /** Content digest of the local file named by `localFingerprint`; absent while unknown. */
  readonly localSha256?: string
  /** Local fingerprint or remote version token of a copy above `maxObjectBytes`; it is not retried until that version changes. */
  readonly withheld?: string
  /** Unix epoch milliseconds of the last change to this entry. */
  readonly syncedAt: number
}

const VERSION = 1

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function optionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key]
  return typeof value === 'string' ? value : undefined
}

function parseEntry(value: unknown): SyncStateEntry | undefined {
  if (!isRecord(value) || typeof value.syncedAt !== 'number') return undefined
  const baseEtag = optionalString(value, 'baseEtag')
  const baseSha256 = optionalString(value, 'baseSha256')
  const localFingerprint = optionalString(value, 'localFingerprint')
  const localSha256 = optionalString(value, 'localSha256')
  const withheld = optionalString(value, 'withheld')
  return {
    ...baseEtag !== undefined ? { baseEtag } : {},
    ...baseSha256 !== undefined ? { baseSha256 } : {},
    ...localFingerprint !== undefined ? { localFingerprint } : {},
    ...localSha256 !== undefined ? { localSha256 } : {},
    ...withheld !== undefined ? { withheld } : {},
    syncedAt: value.syncedAt,
  }
}

/**
 * The sync memo of one Harness home. An absent or unreadable file loads as an empty memo: every
 * entry is derived from the local and remote logs, so losing it costs repeated comparisons and
 * never log content.
 */
export class SyncState {
  private dirty = false

  private constructor(
    private readonly path: string,
    private readonly entries: Map<string, SyncStateEntry>,
    private readonly now: () => number,
  ) {}

  /**
   * Read the memo below a Harness home.
   * @param path - absolute memo file path.
   * @param warn - receiver of the report about an unreadable memo.
   * @param now - clock that stamps changes.
   * @returns the loaded memo.
   * @throws {SessionSyncError} `SESSION_SYNC_IO_FAILED` when the file exists and cannot be read.
   */
  static async load(path: string, warn: (message: string) => void, now: () => number = Date.now): Promise<SyncState> {
    let text: string
    try {
      text = await readFile(path, 'utf8')
    } catch (error) {
      if (isMissingFile(error)) return new SyncState(path, new Map(), now)
      throw ioFailure(`read the sync state at ${JSON.stringify(path)}`, error)
    }
    const parsed = parseFile(text, path, warn)
    return new SyncState(path, parsed, now)
  }

  /**
   * Read one entry.
   * @param key - session log object key.
   * @returns the entry, or `undefined` when the log was never observed.
   */
  get(key: string): SyncStateEntry | undefined {
    return this.entries.get(key)
  }

  /**
   * Replace one entry and stamp its change.
   * @param key - session log object key.
   * @param entry - fields to remember; the clock replaces `syncedAt`.
   */
  set(key: string, entry: Omit<SyncStateEntry, 'syncedAt'>): void {
    this.entries.set(key, { ...entry, syncedAt: this.now() })
    this.dirty = true
  }

  /**
   * Write changed entries through a temporary file so a reader never sees a partial memo.
   * @returns resolution once the file holds every change, or at once when nothing changed.
   * @throws {SessionSyncError} `SESSION_SYNC_IO_FAILED` when the file cannot be written.
   */
  async save(): Promise<void> {
    if (!this.dirty) return
    const entries: Record<string, SyncStateEntry> = {}
    for (const [key, entry] of this.entries) entries[key] = entry
    const temporary = `${this.path}.${randomBytes(6).toString('hex')}.tmp`
    try {
      await mkdir(dirname(this.path), { recursive: true })
      await writeFile(temporary, JSON.stringify({ version: VERSION, entries }), { flag: 'wx' })
      await rename(temporary, this.path)
    } catch (error) {
      throw ioFailure(`write the sync state at ${JSON.stringify(this.path)}`, error)
    }
    this.dirty = false
  }
}

function parseFile(text: string, path: string, warn: (message: string) => void): Map<string, SyncStateEntry> {
  const entries = new Map<string, SyncStateEntry>()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch (error) {
    // The memo is derived data: an unparseable file leaves every log intact and the next pass rebuilds the memo.
    warn(`session-sync-s3: ignoring unparseable sync state ${JSON.stringify(path)}: ${String(error)}`)
    return entries
  }
  if (!isRecord(parsed) || parsed.version !== VERSION || !isRecord(parsed.entries)) {
    warn(`session-sync-s3: ignoring sync state ${JSON.stringify(path)} with an unsupported format; rebuilding it`)
    return entries
  }
  for (const [key, value] of Object.entries(parsed.entries)) {
    const entry = parseEntry(value)
    if (entry !== undefined) entries.set(key, entry)
  }
  return entries
}
