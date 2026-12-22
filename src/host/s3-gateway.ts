/** S3 adapter of the sync gateway over the AWS SDK. */

import { Readable } from 'node:stream'
import {
  CopyObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import type {
  CopyObjectCommandOutput,
  GetObjectCommandOutput,
  HeadObjectCommandOutput,
  ListObjectsV2CommandOutput,
  PutObjectCommandOutput,
} from '@aws-sdk/client-s3'
import type { ResolvedConfig } from './config.ts'
import { remoteFailure, SessionSyncError } from './errors.ts'
import type { AccessKeyPair, RemoteObject, RemoteVersion, SyncGateway } from './types.ts'

const SHA256 = /^[0-9a-f]{64}$/u

/**
 * Headers the AWS JS SDK adds and signs on every request. S3-compatible services that recompute
 * the request signature over a fixed header set — self-hosted gateways and services behind proxies
 * that drop unfamiliar `amz-*` headers — reject them with `SignatureDoesNotMatch`, so the client
 * removes them before signing. The wire keeps the unsigned `user-agent` header with the same data.
 */
export const SDK_TELEMETRY_HEADERS = ['amz-sdk-invocation-id', 'amz-sdk-request', 'x-amz-user-agent'] as const

/**
 * Remove {@link SDK_TELEMETRY_HEADERS} from one request. The SDK types middleware arguments
 * loosely — `request` is `unknown` by design — so the handler narrows the argument once; the
 * generic parameters carry the input and output of the stack it composes into.
 */
const stripSdkTelemetryHeaders = <Input extends object, Output>(
  next: (args: { input: Input; request: unknown }) => Promise<Output>,
) => (args: { input: Input; request: unknown }) => {
  const headers = (args.request as { headers: Record<string, string> }).headers
  for (const header of SDK_TELEMETRY_HEADERS) Reflect.deleteProperty(headers, header)
  return next(args)
}

/** The S3 client face the gateway uses; an `S3Client` satisfies it and tests substitute a stand-in. */
export interface S3Sender {
  send(command: ListObjectsV2Command, options: { abortSignal: AbortSignal }): Promise<ListObjectsV2CommandOutput>
  send(command: HeadObjectCommand, options: { abortSignal: AbortSignal }): Promise<HeadObjectCommandOutput>
  send(command: PutObjectCommand, options: { abortSignal: AbortSignal }): Promise<PutObjectCommandOutput>
  send(command: GetObjectCommand, options: { abortSignal: AbortSignal }): Promise<GetObjectCommandOutput>
  send(command: CopyObjectCommand, options: { abortSignal: AbortSignal }): Promise<CopyObjectCommandOutput>
}

/**
 * Build the S3 client for one configuration.
 * @param config - validated configuration.
 * @param credentials - access key pair supplier, consulted for every request.
 * @returns the client, signing the header set every S3-compatible service accepts.
 */
export function createS3Client(config: ResolvedConfig, credentials: () => Promise<AccessKeyPair>): S3Sender {
  const client = new S3Client({
    endpoint: config.endpoint.href,
    region: config.region,
    forcePathStyle: config.forcePathStyle,
    credentials,
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })
  client.middlewareStack.addRelativeTo(stripSdkTelemetryHeaders, {
    name: 'dsh-strip-sdk-telemetry', relation: 'before', toMiddleware: 'httpSigningMiddleware',
  })
  return client
}

/**
 * Build the sync gateway over one S3 client.
 * @param sender - S3 client face.
 * @param config - validated configuration naming the bucket and key prefixes.
 * @param now - clock that stamps a stored object's modification time.
 * @returns the gateway.
 */
export function createS3Gateway(sender: S3Sender, config: ResolvedConfig, now: () => number = Date.now): SyncGateway {
  const bucket = config.bucket
  const guarded = async <Output>(request: () => Promise<Output>): Promise<Output> => {
    try {
      return await request()
    } catch (error) {
      throw remoteFailure(error)
    }
  }
  return {
    async list(signal) {
      const objects: RemoteObject[] = []
      let continuation: string | undefined
      for (;;) {
        const page = await guarded(() => sender.send(
          new ListObjectsV2Command({ Bucket: bucket, Prefix: config.sessionsPrefix, ContinuationToken: continuation }),
          { abortSignal: signal },
        ))
        for (const item of page.Contents ?? []) {
          objects.push(remoteObject(required(item.Key, 'Key'), required(item.ETag, 'ETag'), required(item.Size, 'Size'), required(item.LastModified, 'LastModified')))
        }
        if (page.IsTruncated !== true) break
        continuation = required(page.NextContinuationToken, 'NextContinuationToken')
      }
      return objects
    },
    async inspect(key, signal) {
      let output: HeadObjectCommandOutput
      try {
        output = await sender.send(new HeadObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: signal })
      } catch (error) {
        if (isNotFound(error)) return undefined
        throw remoteFailure(error)
      }
      return remoteVersion(key, output.ETag, output.ContentLength, output.LastModified, output.Metadata?.sha256)
    },
    async put(key, body, sha256, signal) {
      const output = await guarded(() => sender.send(
        new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, Metadata: { sha256 } }),
        { abortSignal: signal },
      ))
      return remoteObject(key, output.ETag, body.byteLength, new Date(now()))
    },
    async open(key, signal) {
      const output = await guarded(() => sender.send(new GetObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: signal }))
      const body = required(output.Body, 'Body')
      if (!(body instanceof Readable)) {
        throw new SessionSyncError(`object storage returned ${JSON.stringify(key)} as a body that is not a Node stream`, 'SESSION_SYNC_REMOTE_FAILED')
      }
      return { ...remoteVersion(key, output.ETag, output.ContentLength, output.LastModified, output.Metadata?.sha256), chunks: body }
    },
    async copy(sourceKey, destinationKey, signal) {
      await guarded(() => sender.send(
        new CopyObjectCommand({ Bucket: bucket, Key: destinationKey, CopySource: encodeURIComponent(`${bucket}/${sourceKey}`) }),
        { abortSignal: signal },
      ))
    },
  }
}

function required<T>(value: T | undefined, field: string): T {
  if (value === undefined) throw new SessionSyncError(`object storage response lacks ${field}`, 'SESSION_SYNC_REMOTE_FAILED')
  return value
}

function remoteObject(key: string, etag: string | undefined, size: number | undefined, modified: Date | undefined): RemoteObject {
  return { key, etag: required(etag, 'ETag').replace(/^"|"$/gu, ''), size: required(size, 'Size'), lastModified: required(modified, 'LastModified').getTime() }
}

function remoteVersion(
  key: string,
  etag: string | undefined,
  size: number | undefined,
  modified: Date | undefined,
  digest: string | undefined,
): RemoteVersion {
  const object = remoteObject(key, etag, size, modified)
  const sha256 = required(digest, 'Metadata.sha256')
  if (!SHA256.test(sha256)) {
    throw new SessionSyncError(`object ${JSON.stringify(key)} carries no valid sha256 metadata; only objects this plugin stored can be synced`, 'SESSION_SYNC_REMOTE_FAILED')
  }
  return { ...object, sha256 }
}

function isNotFound(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false
  if ('name' in error && (error.name === 'NotFound' || error.name === 'NoSuchKey')) return true
  return '$metadata' in error && typeof error.$metadata === 'object' && error.$metadata !== null
    && 'httpStatusCode' in error.$metadata && error.$metadata.httpStatusCode === 404
}
