/** Loader configuration of the Session log sync, its volatile snapshot, and its validated form. */

import { isAbsolute, join, resolve } from 'node:path'
import type { Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import { credentialRef, isCredentialRefName, type CredentialRef } from '@deepseek-ai/dsh-credentials'
import { resolveDshHome } from '@deepseek-ai/dsh-home-paths'
import { invalidConfig } from './errors.ts'

/** Default delay between automatic full passes. */
export const DEFAULT_POLL_INTERVAL_MS = 60_000
/** Default quiet period between a Session checkpoint and the upload of its log. */
export const DEFAULT_UPLOAD_DEBOUNCE_MS = 5_000
/** Default largest Session log the sync transfers. */
export const DEFAULT_MAX_OBJECT_BYTES = 256 * 1024 * 1024
/** Default credential reference holding the access key id. */
export const DEFAULT_ACCESS_KEY_ID_REF = 'DSH_SESSION_SYNC_ACCESS_KEY_ID'
/** Default credential reference holding the secret access key. */
export const DEFAULT_SECRET_ACCESS_KEY_REF = 'DSH_SESSION_SYNC_SECRET_ACCESS_KEY'

/**
 * Loader configuration of the Session log sync. Volatile fields are editable from the Plugins page
 * while the row runs; the remaining fields belong to the composition layer.
 */
export interface Config {
  /** Whether the sync transfers anything at all; `false` keeps the row mounted but idle. */
  readonly enabled: Volatile<boolean>
  /** Whether passes also run automatically at startup, on the interval, and after Session checkpoints. */
  readonly autoSync: Volatile<boolean>
  /** S3-compatible endpoint URL, such as `https://s3.example.com`; required while enabled. */
  readonly endpoint: Volatile<string | undefined>
  /** Bucket that holds the synced logs; required while enabled. */
  readonly bucket: Volatile<string | undefined>
  /** Region name the request signature carries; S3-compatible services accept their configured value. */
  readonly region: Volatile<string | undefined>
  /** Key prefix that isolates one person's logs in a shared bucket; empty selects the bucket root. */
  readonly prefix: Volatile<string>
  /** Send requests in path style (`<endpoint>/<bucket>/<key>`), which custom endpoints usually require. */
  readonly forcePathStyle: Volatile<boolean>
  /** Credential reference holding the access key id; named as a pair with `secretAccessKeyRef`. */
  readonly accessKeyIdRef: Volatile<string | undefined>
  /** Credential reference holding the secret access key; named as a pair with `accessKeyIdRef`. */
  readonly secretAccessKeyRef: Volatile<string | undefined>
  /** Absolute `root` of the mounted `session-persistence-jsonl` row; omitted uses `sessions` below the Harness home. */
  readonly sessionsRoot?: string
  /** Harness home that holds the sync state; omitted follows `$DSH_HOME`, then `~/.dsh`. */
  readonly dshHome?: string
  /** Delay between automatic full passes, in milliseconds; at least 1000. */
  readonly pollIntervalMs?: number
  /** Quiet period between a Session checkpoint and the upload of its log, in milliseconds. */
  readonly uploadDebounceMs?: number
  /** Largest Session log the sync transfers, in bytes; a larger log stays where it is and is reported. */
  readonly maxObjectBytes?: number
}

/** Loader schema of the Session log sync. */
export const Config = z.object({
  enabled: z.boolean().default(false).volatile(),
  autoSync: z.boolean().default(false).volatile(),
  endpoint: z.string().volatile(),
  bucket: z.string().volatile(),
  region: z.string().volatile(),
  prefix: z.string().default('').volatile(),
  forcePathStyle: z.boolean().default(true).volatile(),
  accessKeyIdRef: z.string().role('credential-ref').volatile(),
  secretAccessKeyRef: z.string().role('credential-ref').volatile(),
  sessionsRoot: z.string(),
  dshHome: z.string(),
  pollIntervalMs: z.number().step(1).min(1000).default(DEFAULT_POLL_INTERVAL_MS),
  uploadDebounceMs: z.number().step(1).min(0).default(DEFAULT_UPLOAD_DEBOUNCE_MS),
  maxObjectBytes: z.number().step(1).min(1).default(DEFAULT_MAX_OBJECT_BYTES),
})

/** Effective values of the configuration, read once per reconfiguration. */
export interface ConfigSnapshot {
  /** Whether the sync transfers anything at all. */
  readonly enabled: boolean
  /** Whether passes also run automatically. */
  readonly autoSync: boolean
  /** S3-compatible endpoint URL as configured. */
  readonly endpoint: string | undefined
  /** Bucket as configured. */
  readonly bucket: string | undefined
  /** Region name as configured. */
  readonly region: string | undefined
  /** Key prefix as configured, with its default applied. */
  readonly prefix: string
  /** Whether requests are sent in path style. */
  readonly forcePathStyle: boolean
  /** Credential reference holding the access key id. */
  readonly accessKeyIdRef: string | undefined
  /** Credential reference holding the secret access key. */
  readonly secretAccessKeyRef: string | undefined
  /** Absolute `root` of the mounted `session-persistence-jsonl` row. */
  readonly sessionsRoot?: string | undefined
  /** Harness home override. */
  readonly dshHome?: string | undefined
  /** Delay between automatic full passes, in milliseconds. */
  readonly pollIntervalMs?: number | undefined
  /** Quiet period between a Session checkpoint and the upload of its log, in milliseconds. */
  readonly uploadDebounceMs?: number | undefined
  /** Largest Session log the sync transfers, in bytes. */
  readonly maxObjectBytes?: number | undefined
}

/**
 * Read the effective values out of the Loader's configuration, volatile references included.
 * @param config - the parsed plugin configuration.
 * @returns the plain snapshot the sync builds its engine from.
 */
export function snapshotOf(config: Config): ConfigSnapshot {
  return {
    enabled: config.enabled.get(),
    autoSync: config.autoSync.get(),
    endpoint: config.endpoint.get(),
    bucket: config.bucket.get(),
    region: config.region.get(),
    prefix: config.prefix.get(),
    forcePathStyle: config.forcePathStyle.get(),
    accessKeyIdRef: config.accessKeyIdRef.get(),
    secretAccessKeyRef: config.secretAccessKeyRef.get(),
    sessionsRoot: config.sessionsRoot,
    dshHome: config.dshHome,
    pollIntervalMs: config.pollIntervalMs,
    uploadDebounceMs: config.uploadDebounceMs,
    maxObjectBytes: config.maxObjectBytes,
  }
}

/** Validated immutable configuration. */
export interface ResolvedConfig {
  /** Parsed service endpoint. */
  readonly endpoint: URL
  /** Bucket that holds the synced logs. */
  readonly bucket: string
  /** Key prefix of every session log, ending in `/`; empty selects the bucket root. */
  readonly sessionsPrefix: string
  /** Key prefix of every preserved conflicting remote copy, ending in `/`. */
  readonly conflictsPrefix: string
  /** Region name the request signature carries. */
  readonly region: string
  /** Send requests in path style. */
  readonly forcePathStyle: boolean
  /** Absolute sessions root. */
  readonly sessionsRoot: string
  /** Credential reference of the access key id. */
  readonly accessKeyIdRef?: CredentialRef
  /** Credential reference of the secret access key; present exactly when `accessKeyIdRef` is. */
  readonly secretAccessKeyRef?: CredentialRef
  /** Delay between automatic full passes, in milliseconds. */
  readonly pollIntervalMs: number
  /** Quiet period between a Session checkpoint and the upload of its log, in milliseconds. */
  readonly uploadDebounceMs: number
  /** Largest Session log the sync transfers, in bytes. */
  readonly maxObjectBytes: number
  /** Absolute directory holding the sync state and preserved local conflict copies. */
  readonly stateDir: string
}

/**
 * Validate the effective configuration. Endpoint, bucket, and region are required while enabled;
 * callers that only project status read the fields without this validation.
 * @param snapshot - effective values, as {@link snapshotOf} read them.
 * @param env - environment that resolves the Harness home when `dshHome` is omitted.
 * @returns the immutable configuration.
 * @throws {SessionSyncError} `SESSION_SYNC_INVALID_CONFIG` when a field violates its documented constraint.
 */
export function resolveConfig(snapshot: ConfigSnapshot, env: Record<string, string | undefined> = process.env): ResolvedConfig {
  const prefix = normalizePrefix(snapshot.prefix)
  const home = resolveDshHome(snapshot.dshHome, env)
  const sessionsRoot = snapshot.sessionsRoot === undefined
    ? join(home, 'sessions')
    : resolve(expandAbsolute(snapshot.sessionsRoot, 'sessionsRoot'))
  const { accessKeyIdRef, secretAccessKeyRef } = credentialRefs(snapshot)
  return {
    endpoint: parseEndpoint(snapshot.endpoint),
    bucket: nonEmpty(snapshot.bucket, 'bucket'),
    region: nonEmpty(snapshot.region, 'region'),
    sessionsPrefix: `${prefix}sessions/`,
    conflictsPrefix: `${prefix}conflicts/`,
    forcePathStyle: snapshot.forcePathStyle,
    sessionsRoot,
    ...accessKeyIdRef === undefined ? {} : { accessKeyIdRef },
    ...secretAccessKeyRef === undefined ? {} : { secretAccessKeyRef },
    pollIntervalMs: snapshot.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS,
    uploadDebounceMs: snapshot.uploadDebounceMs ?? DEFAULT_UPLOAD_DEBOUNCE_MS,
    maxObjectBytes: snapshot.maxObjectBytes ?? DEFAULT_MAX_OBJECT_BYTES,
    stateDir: join(home, 'session-sync-s3'),
  }
}

/**
 * Read the configured endpoint.
 * @param endpoint - configured URL, required while enabled.
 * @returns the parsed endpoint.
 * @throws {SessionSyncError} `SESSION_SYNC_INVALID_CONFIG` when absent or not an `http(s)` URL.
 */
export function parseEndpoint(endpoint: string | undefined): URL {
  if (endpoint === undefined || endpoint.length === 0) {
    throw invalidConfig('endpoint is required while the sync is enabled')
  }
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    throw invalidConfig(`endpoint ${JSON.stringify(endpoint)} is not a URL`)
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw invalidConfig(`endpoint ${JSON.stringify(endpoint)} must use http or https`)
  }
  return url
}

/**
 * Normalize one configured key prefix: trimmed, no leading slash, one trailing slash.
 * @param prefix - configured prefix; empty selects the bucket root.
 * @returns the normalized prefix, empty for the bucket root.
 */
export function normalizePrefix(prefix: string): string {
  const trimmed = prefix.trim().replace(/^\/+/u, '')
  return trimmed.length === 0 || trimmed.endsWith('/') ? trimmed : `${trimmed}/`
}

function nonEmpty(value: string | undefined, field: string): string {
  if (value === undefined || value.trim().length === 0) {
    throw invalidConfig(`${field} is required while the sync is enabled`)
  }
  return value.trim()
}

function expandAbsolute(path: string, field: string): string {
  if (!isAbsolute(path)) throw invalidConfig(`${field} ${JSON.stringify(path)} must be an absolute path`)
  return path
}

/**
 * Validate the credential reference pair.
 * @param snapshot - effective values.
 * @returns both branded references, neither, or the failure for a half-configured pair.
 * @throws {SessionSyncError} `SESSION_SYNC_INVALID_CONFIG` when exactly one reference is configured or a name is invalid.
 */
function credentialRefs(snapshot: ConfigSnapshot): { accessKeyIdRef?: CredentialRef; secretAccessKeyRef?: CredentialRef } {
  const id = snapshot.accessKeyIdRef
  const secret = snapshot.secretAccessKeyRef
  if (id === undefined && secret === undefined) return {}
  if (id === undefined || secret === undefined) {
    throw invalidConfig('accessKeyIdRef and secretAccessKeyRef must be configured as a pair')
  }
  for (const [field, value] of [['accessKeyIdRef', id], ['secretAccessKeyRef', secret]] as const) {
    if (!isCredentialRefName(value)) {
      throw invalidConfig(`${field} ${JSON.stringify(value)} is not a valid credential reference name`)
    }
  }
  return { accessKeyIdRef: credentialRef(id), secretAccessKeyRef: credentialRef(secret) }
}
