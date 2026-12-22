/** Value types the Session log sync exchanges with S3-compatible object storage; this module holds no runtime code. */

import type { SyncDirection } from './direction.ts'

export type { SyncDirection } from './direction.ts'

/** One S3 access key pair. */
export interface AccessKeyPair {
  /** Access key id. */
  readonly accessKeyId: string
  /** Secret access key. */
  readonly secretAccessKey: string
}

/** One remote object as a listing reports it. */
export interface RemoteObject {
  /** Object key under the bucket. */
  readonly key: string
  /** Opaque remote version token; equal tokens name the same remote version. */
  readonly etag: string
  /** Object size in bytes. */
  readonly size: number
  /** Remote modification time in Unix epoch milliseconds. */
  readonly lastModified: number
}

/** A remote object with the content digest its metadata declares. */
export interface RemoteVersion extends RemoteObject {
  /** Lowercase hexadecimal SHA-256 of the object content. */
  readonly sha256: string
}

/** An opened remote object: its version facts and a byte stream the caller consumes once. */
export interface RemoteDownload extends RemoteVersion {
  /** Object content in storage order. */
  readonly chunks: AsyncIterable<Uint8Array>
}

/** The object storage operations the sync performs. */
export interface SyncGateway {
  /**
   * List every object under the sessions prefix.
   * @param signal - cancellation of the request.
   * @returns one entry per object, without content digests.
   */
  list(signal: AbortSignal): Promise<readonly RemoteObject[]>
  /**
   * Read one object's version token, size, modification time, and content digest.
   * @param key - object key under the bucket.
   * @param signal - cancellation of the request.
   * @returns the version, or `undefined` when no such object exists.
   */
  inspect(key: string, signal: AbortSignal): Promise<RemoteVersion | undefined>
  /**
   * Replace one object with the given bytes and record its digest as metadata.
   * @param key - object key under the bucket.
   * @param body - complete object content.
   * @param sha256 - lowercase hexadecimal SHA-256 of `body`.
   * @param signal - cancellation of the request.
   * @returns the stored version token, size, and modification time.
   */
  put(key: string, body: Uint8Array, sha256: string, signal: AbortSignal): Promise<RemoteObject>
  /**
   * Open one object for reading.
   * @param key - object key under the bucket.
   * @param signal - cancellation of the request and its stream.
   * @returns the object's version facts and content stream.
   */
  open(key: string, signal: AbortSignal): Promise<RemoteDownload>
  /**
   * Store a second copy of one object under another key.
   * @param sourceKey - existing object key under the bucket.
   * @param destinationKey - key of the copy.
   * @param signal - cancellation of the request.
   */
  copy(sourceKey: string, destinationKey: string, signal: AbortSignal): Promise<void>
}

/** One completed pass, as the Remote reports it to configuration and sidebar surfaces. */
export interface SyncPassReport {
  /** Direction the pass ran in. */
  readonly direction: SyncDirection
  /** Logs whose bytes this pass uploaded. */
  readonly uploaded: number
  /** Logs whose bytes this pass downloaded. */
  readonly downloaded: number
  /** Copies preserved under a conflicts location because the pass replaced their side. */
  readonly conflicts: number
  /** Logs left where they are because they exceed `maxObjectBytes`. */
  readonly withheld: number
  /** Logs the pass could not reconcile; each reports its own warning. */
  readonly failed: number
}

/** One completed pass with its completion time, as `sansiwanwuSyncS3/status` reports it. */
export interface SyncPassRecord extends SyncPassReport {
  /** Unix epoch milliseconds at which the pass settled. */
  readonly finishedAt: number
}

/** What the Remote answers about the sync, safe to carry across the wire. */
export interface SessionSyncStatusView {
  /** Whether the configuration enables the sync. */
  readonly enabled: boolean
  /** Whether automatic passes are scheduled. */
  readonly autoSync: boolean
  /** Whether a pass is running right now. */
  readonly ongoing: boolean
  /** The most recently completed pass; absent before the first one. */
  readonly lastPass?: SyncPassRecord
  /** The reason the enabled sync currently runs no passes; absent while it runs. */
  readonly problem?: string
}

declare module '@deepseek-ai/cordis' {
  interface Events {
    /**
     * The sync's state moved: a pass started or settled, or the configuration
     * rebuilt the engine. Readers re-read `sansiwanwuSyncS3/status`.
     * @mode emit
     * @param view - the state after the change.
     */
    'session-sync/changed'(view: SessionSyncStatusView): void
  }
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    /** The sync is disabled or cannot run; `problem` names the actionable reason. */
    'session-sync/unavailable': { readonly problem: string }
  }
}
