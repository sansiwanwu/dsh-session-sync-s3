import { createRequire } from 'node:module'
import { join, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
const local = createRequire(import.meta.url)
const root = process.env.DSH_INSTALL_DIR ?? join(process.resourcesPath ?? join(dirname(process.execPath), 'resources'), 'app.asar', 'dsh')
const runtime = createRequire(join(root, 'package.json'))
const shared = new Map()
for (const id of ["@deepseek-ai/cordis","@deepseek-ai/dsh-credentials","@deepseek-ai/dsh-typert-protocol","@deepseek-ai/schemastery","@deepseek-ai/dsh-home-paths","@deepseek-ai/dsh-error","@deepseek-ai/dsh-session-persistence"]) {
  const url = pathToFileURL(runtime.resolve(id)).href
  const namespace = await import(url)
  shared.set(id, id === '@deepseek-ai/schemastery' ? namespace.default : namespace)
}
const require = id => shared.has(id) ? shared.get(id) : local(id)
const module = { exports: {} }
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __knownSymbol = (name, symbol) => (symbol = Symbol[name]) ? symbol : /* @__PURE__ */ Symbol.for("Symbol." + name);
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var __decoratorStart = (base) => [, , , __create(base?.[__knownSymbol("metadata")] ?? null)];
var __decoratorStrings = ["class", "method", "getter", "setter", "accessor", "field", "value", "get", "set"];
var __expectFn = (fn) => fn !== void 0 && typeof fn !== "function" ? __typeError("Function expected") : fn;
var __decoratorContext = (kind, name, done, metadata, fns) => ({ kind: __decoratorStrings[kind], name, metadata, addInitializer: (fn) => done._ ? __typeError("Already initialized") : fns.push(__expectFn(fn || null)) });
var __decoratorMetadata = (array, target) => __defNormalProp(target, __knownSymbol("metadata"), array[3]);
var __runInitializers = (array, flags, self, value) => {
  for (var i = 0, fns = array[flags >> 1], n = fns && fns.length; i < n; i++) flags & 1 ? fns[i].call(self) : value = fns[i].call(self, value);
  return value;
};
var __decorateElement = (array, flags, name, decorators, target, extra) => {
  var fn, it, done, ctx, access, k = flags & 7, s = !!(flags & 8), p = !!(flags & 16);
  var j = k > 3 ? array.length + 1 : k ? s ? 1 : 2 : 0, key = __decoratorStrings[k + 5];
  var initializers = k > 3 && (array[j - 1] = []), extraInitializers = array[j] || (array[j] = []);
  var desc = k && (!p && !s && (target = target.prototype), k < 5 && (k > 3 || !p) && __getOwnPropDesc(k < 4 ? target : { get [name]() {
    return __privateGet(this, extra);
  }, set [name](x) {
    return __privateSet(this, extra, x);
  } }, name));
  k ? p && k < 4 && __name(extra, (k > 2 ? "set " : k > 1 ? "get " : "") + name) : __name(target, name);
  for (var i = decorators.length - 1; i >= 0; i--) {
    ctx = __decoratorContext(k, name, done = {}, array[3], extraInitializers);
    if (k) {
      ctx.static = s, ctx.private = p, access = ctx.access = { has: p ? (x) => __privateIn(target, x) : (x) => name in x };
      if (k ^ 3) access.get = p ? (x) => (k ^ 1 ? __privateGet : __privateMethod)(x, target, k ^ 4 ? extra : desc.get) : (x) => x[name];
      if (k > 2) access.set = p ? (x, y) => __privateSet(x, target, y, k ^ 4 ? extra : desc.set) : (x, y) => x[name] = y;
    }
    it = (0, decorators[i])(k ? k < 4 ? p ? extra : desc[key] : k > 4 ? void 0 : { get: desc.get, set: desc.set } : target, ctx), done._ = 1;
    if (k ^ 4 || it === void 0) __expectFn(it) && (k > 4 ? initializers.unshift(it) : k ? p ? extra = it : desc[key] = it : target = it);
    else if (typeof it !== "object" || it === null) __typeError("Object expected");
    else __expectFn(fn = it.get) && (desc.get = fn), __expectFn(fn = it.set) && (desc.set = fn), __expectFn(fn = it.init) && initializers.unshift(fn);
  }
  return k || __decoratorMetadata(array, target), desc && __defProp(target, name, desc), p ? k ^ 4 ? extra : desc : target;
};
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateIn = (member, obj) => Object(obj) !== obj ? __typeError('Cannot use the "in" operator on this value') : member.has(obj);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);

// src/host/index.ts
var index_exports = {};
__export(index_exports, {
  SessionSyncService: () => SessionSyncService,
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);
var import_node_path5 = require("node:path");
var import_cordis = require("@deepseek-ai/cordis");
var import_dsh_credentials2 = require("@deepseek-ai/dsh-credentials");
var import_dsh_typert_protocol = require("@deepseek-ai/dsh-typert-protocol");

// src/host/config.ts
var import_node_path = require("node:path");
var import_schemastery = __toESM(require("@deepseek-ai/schemastery"), 1);
var import_dsh_credentials = require("@deepseek-ai/dsh-credentials");
var import_dsh_home_paths = require("@deepseek-ai/dsh-home-paths");

// src/host/errors.ts
var import_dsh_error = require("@deepseek-ai/dsh-error");
var SessionSyncError = class extends import_dsh_error.HarnessError {
  code;
  constructor(message, code, options2) {
    super(message, code, options2);
    this.name = "SessionSyncError";
    this.code = code;
  }
};
function invalidConfig(message, cause) {
  return new SessionSyncError(`session-sync-s3: ${message}`, "SESSION_SYNC_INVALID_CONFIG", options(cause));
}
function remoteFailure(error) {
  if (error instanceof SessionSyncError) return error;
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return new SessionSyncError(`session-sync-s3: object storage request failed (${detail})`, "SESSION_SYNC_REMOTE_FAILED", { cause: error });
}
function ioFailure(operation, error) {
  return new SessionSyncError(`session-sync-s3: cannot ${operation}: ${String(error)}`, "SESSION_SYNC_IO_FAILED", { cause: error });
}
function isMissingFile(error) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}
function options(cause) {
  return cause === void 0 ? void 0 : { cause };
}

// src/host/config.ts
var DEFAULT_POLL_INTERVAL_MS = 6e4;
var DEFAULT_UPLOAD_DEBOUNCE_MS = 5e3;
var DEFAULT_MAX_OBJECT_BYTES = 256 * 1024 * 1024;
var Config = import_schemastery.default.object({
  enabled: import_schemastery.default.boolean().default(false).volatile(),
  autoSync: import_schemastery.default.boolean().default(false).volatile(),
  endpoint: import_schemastery.default.string().volatile(),
  bucket: import_schemastery.default.string().volatile(),
  region: import_schemastery.default.string().volatile(),
  prefix: import_schemastery.default.string().default("").volatile(),
  forcePathStyle: import_schemastery.default.boolean().default(true).volatile(),
  accessKeyIdRef: import_schemastery.default.string().role("credential-ref").volatile(),
  secretAccessKeyRef: import_schemastery.default.string().role("credential-ref").volatile(),
  sessionsRoot: import_schemastery.default.string(),
  dshHome: import_schemastery.default.string(),
  pollIntervalMs: import_schemastery.default.number().step(1).min(1e3).default(DEFAULT_POLL_INTERVAL_MS),
  uploadDebounceMs: import_schemastery.default.number().step(1).min(0).default(DEFAULT_UPLOAD_DEBOUNCE_MS),
  maxObjectBytes: import_schemastery.default.number().step(1).min(1).default(DEFAULT_MAX_OBJECT_BYTES)
});
function snapshotOf(config) {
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
    maxObjectBytes: config.maxObjectBytes
  };
}
function resolveConfig(snapshot, env = process.env) {
  const prefix = normalizePrefix(snapshot.prefix);
  const home = (0, import_dsh_home_paths.resolveDshHome)(snapshot.dshHome, env);
  const sessionsRoot = snapshot.sessionsRoot === void 0 ? (0, import_node_path.join)(home, "sessions") : (0, import_node_path.resolve)(expandAbsolute(snapshot.sessionsRoot, "sessionsRoot"));
  const { accessKeyIdRef, secretAccessKeyRef } = credentialRefs(snapshot);
  return {
    endpoint: parseEndpoint(snapshot.endpoint),
    bucket: nonEmpty(snapshot.bucket, "bucket"),
    region: nonEmpty(snapshot.region, "region"),
    sessionsPrefix: `${prefix}sessions/`,
    conflictsPrefix: `${prefix}conflicts/`,
    forcePathStyle: snapshot.forcePathStyle,
    sessionsRoot,
    ...accessKeyIdRef === void 0 ? {} : { accessKeyIdRef },
    ...secretAccessKeyRef === void 0 ? {} : { secretAccessKeyRef },
    pollIntervalMs: snapshot.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS,
    uploadDebounceMs: snapshot.uploadDebounceMs ?? DEFAULT_UPLOAD_DEBOUNCE_MS,
    maxObjectBytes: snapshot.maxObjectBytes ?? DEFAULT_MAX_OBJECT_BYTES,
    stateDir: (0, import_node_path.join)(home, "session-sync-s3")
  };
}
function parseEndpoint(endpoint) {
  if (endpoint === void 0 || endpoint.length === 0) {
    throw invalidConfig("endpoint is required while the sync is enabled");
  }
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    throw invalidConfig(`endpoint ${JSON.stringify(endpoint)} is not a URL`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw invalidConfig(`endpoint ${JSON.stringify(endpoint)} must use http or https`);
  }
  return url;
}
function normalizePrefix(prefix) {
  const trimmed = prefix.trim().replace(/^\/+/u, "");
  return trimmed.length === 0 || trimmed.endsWith("/") ? trimmed : `${trimmed}/`;
}
function nonEmpty(value, field) {
  if (value === void 0 || value.trim().length === 0) {
    throw invalidConfig(`${field} is required while the sync is enabled`);
  }
  return value.trim();
}
function expandAbsolute(path, field) {
  if (!(0, import_node_path.isAbsolute)(path)) throw invalidConfig(`${field} ${JSON.stringify(path)} must be an absolute path`);
  return path;
}
function credentialRefs(snapshot) {
  const id = snapshot.accessKeyIdRef;
  const secret = snapshot.secretAccessKeyRef;
  if (id === void 0 && secret === void 0) return {};
  if (id === void 0 || secret === void 0) {
    throw invalidConfig("accessKeyIdRef and secretAccessKeyRef must be configured as a pair");
  }
  for (const [field, value] of [["accessKeyIdRef", id], ["secretAccessKeyRef", secret]]) {
    if (!(0, import_dsh_credentials.isCredentialRefName)(value)) {
      throw invalidConfig(`${field} ${JSON.stringify(value)} is not a valid credential reference name`);
    }
  }
  return { accessKeyIdRef: (0, import_dsh_credentials.credentialRef)(id), secretAccessKeyRef: (0, import_dsh_credentials.credentialRef)(secret) };
}

// src/host/passes.ts
function runPasses(ctx, engine, pacing, settled) {
  let timer;
  let stopped;
  const settle = (run2) => {
    void run2.then(
      (report) => settled({ status: "fulfilled", value: report }),
      (error) => settled({ status: "rejected", reason: error })
    );
  };
  const run = (all) => {
    settle(engine.synchronize("auto", all));
  };
  const schedule = () => {
    if (timer !== void 0 || stopped !== void 0) return;
    timer = setTimeout(() => {
      timer = void 0;
      run(false);
    }, pacing.uploadDebounceMs);
  };
  const changed = (session) => {
    engine.markDirty(session.id);
    schedule();
  };
  const removeFlush = ctx.on("session/flush", changed);
  const removeDisposed = ctx.on("session/disposed", changed);
  const fire = () => {
    run(true);
  };
  const poll = setInterval(fire, pacing.pollIntervalMs);
  run(true);
  return () => {
    stopped ??= (async () => {
      removeFlush();
      removeDisposed();
      if (timer !== void 0) clearTimeout(timer);
      clearInterval(poll);
    })();
    return stopped;
  };
}

// src/host/s3-gateway.ts
var import_node_stream = require("node:stream");
var import_client_s3 = require("@aws-sdk/client-s3");
var SHA256 = /^[0-9a-f]{64}$/u;
var SDK_TELEMETRY_HEADERS = ["amz-sdk-invocation-id", "amz-sdk-request", "x-amz-user-agent"];
var stripSdkTelemetryHeaders = (next) => (args) => {
  const headers = args.request.headers;
  for (const header of SDK_TELEMETRY_HEADERS) Reflect.deleteProperty(headers, header);
  return next(args);
};
function createS3Client(config, credentials) {
  const client = new import_client_s3.S3Client({
    endpoint: config.endpoint.href,
    region: config.region,
    forcePathStyle: config.forcePathStyle,
    credentials,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED"
  });
  client.middlewareStack.addRelativeTo(stripSdkTelemetryHeaders, {
    name: "dsh-strip-sdk-telemetry",
    relation: "before",
    toMiddleware: "httpSigningMiddleware"
  });
  return client;
}
function createS3Gateway(sender, config, now = Date.now) {
  const bucket = config.bucket;
  const guarded = async (request) => {
    try {
      return await request();
    } catch (error) {
      throw remoteFailure(error);
    }
  };
  return {
    async list(signal) {
      const objects = [];
      let continuation;
      for (; ; ) {
        const page = await guarded(() => sender.send(
          new import_client_s3.ListObjectsV2Command({ Bucket: bucket, Prefix: config.sessionsPrefix, ContinuationToken: continuation }),
          { abortSignal: signal }
        ));
        for (const item of page.Contents ?? []) {
          objects.push(remoteObject(required(item.Key, "Key"), required(item.ETag, "ETag"), required(item.Size, "Size"), required(item.LastModified, "LastModified")));
        }
        if (page.IsTruncated !== true) break;
        continuation = required(page.NextContinuationToken, "NextContinuationToken");
      }
      return objects;
    },
    async inspect(key, signal) {
      let output;
      try {
        output = await sender.send(new import_client_s3.HeadObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: signal });
      } catch (error) {
        if (isNotFound(error)) return void 0;
        throw remoteFailure(error);
      }
      return remoteVersion(key, output.ETag, output.ContentLength, output.LastModified, output.Metadata?.sha256);
    },
    async put(key, body, sha256, signal) {
      const output = await guarded(() => sender.send(
        new import_client_s3.PutObjectCommand({ Bucket: bucket, Key: key, Body: body, Metadata: { sha256 } }),
        { abortSignal: signal }
      ));
      return remoteObject(key, output.ETag, body.byteLength, new Date(now()));
    },
    async open(key, signal) {
      const output = await guarded(() => sender.send(new import_client_s3.GetObjectCommand({ Bucket: bucket, Key: key }), { abortSignal: signal }));
      const body = required(output.Body, "Body");
      if (!(body instanceof import_node_stream.Readable)) {
        throw new SessionSyncError(`object storage returned ${JSON.stringify(key)} as a body that is not a Node stream`, "SESSION_SYNC_REMOTE_FAILED");
      }
      return { ...remoteVersion(key, output.ETag, output.ContentLength, output.LastModified, output.Metadata?.sha256), chunks: body };
    },
    async copy(sourceKey, destinationKey, signal) {
      await guarded(() => sender.send(
        new import_client_s3.CopyObjectCommand({ Bucket: bucket, Key: destinationKey, CopySource: encodeURIComponent(`${bucket}/${sourceKey}`) }),
        { abortSignal: signal }
      ));
    }
  };
}
function required(value, field) {
  if (value === void 0) throw new SessionSyncError(`object storage response lacks ${field}`, "SESSION_SYNC_REMOTE_FAILED");
  return value;
}
function remoteObject(key, etag, size, modified) {
  return { key, etag: required(etag, "ETag").replace(/^"|"$/gu, ""), size: required(size, "Size"), lastModified: required(modified, "LastModified").getTime() };
}
function remoteVersion(key, etag, size, modified, digest) {
  const object = remoteObject(key, etag, size, modified);
  const sha256 = required(digest, "Metadata.sha256");
  if (!SHA256.test(sha256)) {
    throw new SessionSyncError(`object ${JSON.stringify(key)} carries no valid sha256 metadata; only objects this plugin stored can be synced`, "SESSION_SYNC_REMOTE_FAILED");
  }
  return { ...object, sha256 };
}
function isNotFound(error) {
  if (typeof error !== "object" || error === null) return false;
  if ("name" in error && (error.name === "NotFound" || error.name === "NoSuchKey")) return true;
  return "$metadata" in error && typeof error.$metadata === "object" && error.$metadata !== null && "httpStatusCode" in error.$metadata && error.$metadata.httpStatusCode === 404;
}

// src/host/sync.ts
var import_node_crypto = require("node:crypto");
var import_promises = require("node:fs/promises");
var import_node_path3 = require("node:path");
var import_dsh_session_persistence = require("@deepseek-ai/dsh-session-persistence");

// src/host/keys.ts
var import_node_path2 = require("node:path");
var KEY_SEGMENT = /^(?!\.{1,2}$)[A-Za-z0-9._~-]+$/u;
var LOG_FILENAME = /^session(?:\.v[1-9][0-9]*)?\.jsonl(?:\.zstd)?$/u;
function sessionLogPath(path) {
  const segments = path.split("/");
  const [project, session, filename] = segments;
  if (segments.length !== 3 || project === void 0 || session === void 0 || filename === void 0) return void 0;
  return KEY_SEGMENT.test(project) && KEY_SEGMENT.test(session) && LOG_FILENAME.test(filename) ? path : void 0;
}
function logPathBelow(root, path) {
  return sessionLogPath((0, import_node_path2.relative)(root, path).replaceAll("\\", "/"));
}
function logPathUnder(root, keyPath) {
  return (0, import_node_path2.join)(root, ...keyPath.split("/"));
}

// src/host/sync.ts
function isVersion(object) {
  return "sha256" in object;
}
function emptyReport(direction) {
  return { direction, uploaded: 0, downloaded: 0, conflicts: 0, withheld: 0, failed: 0 };
}
async function verifyBackend(backend) {
  await listStored(backend);
}
var SessionSync = class {
  constructor(deps) {
    this.deps = deps;
  }
  flagged = /* @__PURE__ */ new Set();
  lifetime = new AbortController();
  chain = Promise.resolve();
  suppressing;
  /**
   * Report a Session whose log may have changed. The checkpoint the engine itself requests before
   * an upload does not count as a change.
   * @param sessionId - the changed Session.
   */
  markDirty(sessionId) {
    if (!this.lifetime.signal.aborted && this.suppressing !== sessionId) this.flagged.add(sessionId);
  }
  /**
   * Run one pass in the given direction once the passes before it settle.
   * @param direction - which side a conflict of this pass favors.
   * @param all - compare every local log and remote object; `false` covers only flagged Sessions.
   * @returns the pass's report, or an empty one when the engine already stopped.
   * @throws {SessionSyncError} when the pass itself failed before reconciling logs, or the state write failed.
   */
  synchronize(direction, all) {
    if (this.lifetime.signal.aborted) return Promise.resolve(emptyReport(direction));
    const run = this.chain.then(() => this.pass(direction, all));
    this.chain = run.then(() => void 0, () => void 0);
    return run;
  }
  /**
   * Stop accepting passes and wait for the running one to settle.
   * @returns resolution once no pass is running.
   */
  async dispose() {
    this.lifetime.abort();
    await this.chain;
  }
  async pass(direction, all) {
    const report = { ...emptyReport(direction) };
    try {
      const local = await this.localLogs();
      if (!all && direction === "auto") return await this.flaggedPass(local, report);
      const remote = await this.remoteEntries();
      if (direction === "pull") return await this.pullPass(local, remote, report);
      if (direction === "push") return await this.pushPass(local, remote, report);
      return await this.autoPass(local, remote, report);
    } finally {
      await this.deps.state.save();
    }
  }
  /** Reconcile only the Sessions that reported a checkpoint or disposal. */
  async flaggedPass(local, report) {
    for (const id of [...this.flagged]) {
      if (this.lifetime.signal.aborted) return report;
      this.flagged.delete(id);
      const log = [...local.values()].find((candidate) => candidate.sessionId === id);
      if (log === void 0) continue;
      await this.contain(async () => {
        await this.reconcile(log.key, log, await this.deps.gateway.inspect(log.key, this.lifetime.signal), report);
      }, report);
    }
    return report;
  }
  /** Bring every differing remote copy to this machine, where the remote copy wins. */
  async pullPass(local, remote, report) {
    for (const [key, entry] of remote) {
      if (this.lifetime.signal.aborted) return report;
      await this.contain(() => this.pullOne(key, entry, local.get(key), report), report);
    }
    return report;
  }
  /** Bring every differing local copy to the bucket, where the local copy wins. */
  async pushPass(local, remote, report) {
    for (const [key, log] of local) {
      if (this.lifetime.signal.aborted) return report;
      await this.contain(() => this.pushOne(key, log, remote.get(key)?.object, report), report);
    }
    return report;
  }
  /** Reconcile both sides of every log, then apply the remote-only arrivals. */
  async autoPass(local, remote, report) {
    for (const [key, log] of local) {
      if (this.lifetime.signal.aborted) return report;
      await this.contain(() => this.reconcile(key, log, remote.get(key)?.object, report), report);
    }
    for (const [key, entry] of remote) {
      if (this.lifetime.signal.aborted) return report;
      if (local.has(key)) continue;
      await this.contain(() => this.receive(key, entry, report), report);
    }
    return report;
  }
  /**
   * Bring one remote object to this machine, where the remote copy wins and the local loser is preserved
   * only when it left the agreed version.
   */
  async pullOne(key, entry, log, report) {
    const base = this.deps.state.get(key);
    const listed = entry.object;
    if (base?.withheld === listed.etag) return;
    if (log !== void 0 && base !== void 0 && base.baseEtag === listed.etag && base.localFingerprint === log.fingerprint) return;
    const remote = await this.version(key, listed);
    if (remote === void 0) return;
    if (log === void 0) {
      await this.download(key, entry.target, remote, void 0, report, false);
      return;
    }
    const localSha256 = await this.localSha(log);
    if (remote.sha256 === localSha256) {
      this.agree(key, remote, log);
      return;
    }
    await this.download(key, entry.target, remote, log, report, base?.baseSha256 === void 0 || localSha256 !== base.baseSha256);
  }
  /** Store one local log's bytes remotely, where the local copy wins and the remote loser is preserved. */
  async pushOne(key, log, listed, report) {
    const base = this.deps.state.get(key);
    if (base?.withheld === log.fingerprint) return;
    if (base !== void 0 && listed !== void 0 && base.baseEtag === listed.etag && base.localFingerprint === log.fingerprint) return;
    const remote = listed === void 0 ? void 0 : await this.version(key, listed);
    if (remote === void 0) return this.storeLocal(key, log, report);
    const drained = await this.drainAndRead(key, log, report);
    if (drained === void 0) return;
    if (remote.sha256 === (0, import_node_crypto.createHash)("sha256").update(drained.bytes).digest("hex")) {
      this.agree(key, remote, { ...log, fingerprint: drained.before.fingerprint, modifiedMs: drained.before.modifiedMs });
      return;
    }
    if (base?.baseSha256 === void 0 || remote.sha256 !== base.baseSha256) {
      await this.preserveRemote(key, remote, report);
    }
    await this.storeRead(key, log, drained.before, drained.bytes, report);
  }
  /** Bring one stored log and its remote copy to the same content, by whichever side changed. */
  async reconcile(key, log, listed, report) {
    const base = this.deps.state.get(key);
    const withheld = base?.withheld;
    if (withheld !== void 0 && (withheld === log.fingerprint || withheld === listed?.etag)) return;
    if (listed === void 0) {
      await this.storeLocal(key, log, report);
      return;
    }
    const unchanged = base !== void 0 && base.baseEtag === listed.etag;
    if (!unchanged) {
      const remote = await this.version(key, listed);
      if (remote === void 0) {
        await this.storeLocal(key, log, report);
        return;
      }
      const localSha2562 = await this.localSha(log);
      if (localSha2562 === remote.sha256) {
        this.agree(key, remote, log);
        return;
      }
      if (localSha2562 === base?.baseSha256) {
        await this.download(key, { relative: log.relative, path: log.path }, remote, log, report, false);
        return;
      }
      if (remote.sha256 === base?.baseSha256) {
        await this.storeLocal(key, log, report);
        return;
      }
      await this.settle(key, log, remote, report);
      return;
    }
    if (log.fingerprint === base.localFingerprint) return;
    const localSha256 = await this.localSha(log);
    if (localSha256 === base.baseSha256) this.agree(key, { ...listed, sha256: localSha256 }, log);
    else await this.storeLocal(key, log, report);
  }
  /** Bring one remote object to this machine, where no stored log holds its key. */
  async receive(key, entry, report) {
    const base = this.deps.state.get(key);
    const listed = entry.object;
    if (base?.withheld === listed.etag) return;
    if (base !== void 0 && base.baseEtag === listed.etag && base.localFingerprint === void 0) return;
    const remote = await this.version(key, listed);
    if (remote !== void 0) await this.download(key, entry.target, remote, void 0, report, false);
  }
  /** Apply the newer copy and preserve the other; an equal modification time favors the remote copy. */
  async settle(key, log, remote, report) {
    if (log.modifiedMs > remote.lastModified) {
      const preserved = `${this.deps.config.conflictsPrefix}${log.relative}.${remote.sha256}`;
      this.deps.warn(`session-sync-s3: ${JSON.stringify(key)} changed on this machine and remotely; the newer local copy replaces the remote copy, which is preserved as ${JSON.stringify(preserved)}`);
      await this.preserveRemote(key, remote, report);
      await this.storeLocal(key, log, report);
      return;
    }
    this.deps.warn(`session-sync-s3: ${JSON.stringify(key)} changed on this machine and remotely; the newer remote copy replaces the local copy, which is preserved below ${JSON.stringify((0, import_node_path3.join)(this.deps.config.stateDir, "conflicts"))}`);
    await this.download(key, { relative: log.relative, path: log.path }, remote, log, report, true);
  }
  /** Drain a live Session, then read its log's current bytes and fingerprint. */
  async drainAndRead(key, log, report) {
    const session = this.deps.sessions.get(log.sessionId);
    if (session !== void 0 && !await this.checkpoint(session, key)) {
      report.failed++;
      return void 0;
    }
    const before = await fingerprintOf(log.path);
    if (before === void 0) return void 0;
    return { before, bytes: await this.readLog(log.path) };
  }
  /** Read a log after any live-Session drain and store its bytes remotely. */
  async storeLocal(key, log, report) {
    const drained = await this.drainAndRead(key, log, report);
    if (drained === void 0) return;
    await this.storeRead(key, log, drained.before, drained.bytes, report);
  }
  /** Store already-read bytes remotely and record the agreement, size limits permitting. */
  async storeRead(key, log, before, bytes, report) {
    if (bytes.byteLength > this.deps.config.maxObjectBytes) {
      report.withheld++;
      this.withhold(key, before.fingerprint);
      this.deps.warn(`session-sync-s3: session log ${JSON.stringify(key)} is ${bytes.byteLength} bytes, above maxObjectBytes; it stays on this machine`);
      return;
    }
    const sha256 = (0, import_node_crypto.createHash)("sha256").update(bytes).digest("hex");
    const stored = await this.deps.gateway.put(key, bytes, sha256, this.lifetime.signal);
    const after = await fingerprintOf(log.path);
    report.uploaded++;
    this.agree(key, { ...stored, sha256 }, before.fingerprint === after?.fingerprint ? after : void 0);
  }
  /** Write one remote copy's bytes to the local log it belongs to, replacing the current local file. */
  async download(key, target, remote, log, report, preserve) {
    if (remote.size > this.deps.config.maxObjectBytes) {
      report.withheld++;
      this.withhold(key, remote.etag);
      this.deps.warn(`session-sync-s3: remote session log ${JSON.stringify(key)} is ${remote.size} bytes, above maxObjectBytes; it stays in the bucket`);
      return;
    }
    if (log !== void 0) {
      if (!await this.replaceable(log)) {
        report.failed++;
        this.deps.warn(`session-sync-s3: session ${JSON.stringify(log.sessionId)} is open on this machine, so the remote copy is not applied; close the Session to receive it`);
        return;
      }
      if (preserve) await this.preserveLocal(key, log, report);
    }
    const temporary = (0, import_node_path3.join)((0, import_node_path3.dirname)(target.path), `.sync-${(0, import_node_crypto.randomBytes)(6).toString("hex")}.part`);
    try {
      await io(`create the directory of ${JSON.stringify(target.path)}`, () => (0, import_promises.mkdir)((0, import_node_path3.dirname)(target.path), { recursive: true }));
      await this.fetch(remote, temporary);
      await io(`publish ${JSON.stringify(target.path)}`, () => (0, import_promises.rename)(temporary, target.path));
    } catch (error) {
      try {
        await (0, import_promises.unlink)(temporary);
      } catch (_leftover) {
      }
      throw error;
    }
    report.downloaded++;
    this.agree(key, remote, await fingerprintOf(target.path));
  }
  async fetch(remote, temporary) {
    const download = await this.deps.gateway.open(remote.key, this.lifetime.signal);
    const file = await io(`create ${JSON.stringify(temporary)}`, () => (0, import_promises.open)(temporary, "wx"));
    try {
      const hash = (0, import_node_crypto.createHash)("sha256");
      for await (const chunk of download.chunks) {
        hash.update(chunk);
        await io(`write ${JSON.stringify(temporary)}`, () => file.writeFile(chunk));
      }
      if (hash.digest("hex") !== remote.sha256) {
        throw new SessionSyncError(`session-sync-s3: the downloaded bytes of ${JSON.stringify(remote.key)} do not match their recorded digest`, "SESSION_SYNC_IO_FAILED");
      }
      const time = new Date(remote.lastModified);
      await io(`stamp ${JSON.stringify(temporary)}`, () => (0, import_promises.utimes)(temporary, time, time));
    } catch (error) {
      throw error instanceof SessionSyncError ? error : ioFailure(`read the object storage stream of ${JSON.stringify(remote.key)}`, error);
    } finally {
      await io(`close ${JSON.stringify(temporary)}`, () => file.close());
    }
  }
  /** Preserve the local copy of one key below the state directory before a remote copy replaces it. */
  async preserveLocal(key, log, report) {
    const sha256 = await this.localSha(log);
    const preserved = `${logPathUnder((0, import_node_path3.join)(this.deps.config.stateDir, "conflicts"), key.slice(this.deps.config.sessionsPrefix.length))}.${sha256}`;
    await io(`create the directory of ${JSON.stringify(preserved)}`, () => (0, import_promises.mkdir)((0, import_node_path3.dirname)(preserved), { recursive: true }));
    await io(`preserve the local copy of ${JSON.stringify(key)}`, () => (0, import_promises.copyFile)(log.path, preserved));
    report.conflicts++;
  }
  /** Preserve the remote copy of one key under the conflicts prefix before a local copy replaces it. */
  async preserveRemote(key, remote, report) {
    const preserved = `${this.deps.config.conflictsPrefix}${key.slice(this.deps.config.sessionsPrefix.length)}.${remote.sha256}`;
    await this.deps.gateway.copy(key, preserved, this.lifetime.signal);
    report.conflicts++;
  }
  /** A live Session, or one another holder on this machine writes, keeps its local log. */
  async replaceable(log) {
    if (this.deps.sessions.get(log.sessionId) !== void 0) return false;
    try {
      const handle = await this.deps.persistence.open(log.sessionId, "write");
      await handle.close();
      return true;
    } catch (error) {
      if (error instanceof import_dsh_session_persistence.SessionAlreadyOwnedError) return false;
      throw new SessionSyncError(`session-sync-s3: cannot confirm that session ${JSON.stringify(log.sessionId)} is idle before replacing its log: ${String(error)}`, "SESSION_SYNC_IO_FAILED", { cause: error });
    }
  }
  /** Drain a live Session before its log is read; a failed drain keeps the log off the bucket. */
  async checkpoint(session, key) {
    this.suppressing = session.id;
    try {
      await this.deps.sessions.flush(session);
      return true;
    } catch (error) {
      this.deps.warn(`session-sync-s3: cannot read ${JSON.stringify(key)} for upload because its Session checkpoint failed: ${String(error)}`);
      return false;
    } finally {
      this.suppressing = void 0;
    }
  }
  version(key, listed) {
    return isVersion(listed) ? Promise.resolve(listed) : this.deps.gateway.inspect(key, this.lifetime.signal);
  }
  agree(key, version, local) {
    this.deps.state.set(key, local === void 0 ? { baseEtag: version.etag, baseSha256: version.sha256 } : { baseEtag: version.etag, baseSha256: version.sha256, localFingerprint: local.fingerprint, localSha256: version.sha256 });
  }
  withhold(key, token) {
    this.deps.state.set(key, { ...this.deps.state.get(key), withheld: token });
  }
  async localSha(log) {
    const memo = this.deps.state.get(log.key);
    if (memo?.localFingerprint === log.fingerprint && memo.localSha256 !== void 0) return memo.localSha256;
    const sha256 = (0, import_node_crypto.createHash)("sha256").update(await this.readLog(log.path)).digest("hex");
    this.deps.state.set(log.key, { ...memo, localFingerprint: log.fingerprint, localSha256: sha256 });
    return sha256;
  }
  readLog(path) {
    return io(`read the session log ${JSON.stringify(path)}`, () => (0, import_promises.readFile)(path));
  }
  /** The stored logs below the sessions root, keyed by their remote object key. */
  async localLogs() {
    const stored = await listStored(this.deps);
    const logs = /* @__PURE__ */ new Map();
    for (const log of stored.logs) logs.set(log.key, log);
    return logs;
  }
  /** The remote objects in the sessions prefix, keyed by their object key. */
  async remoteEntries() {
    const { sessionsPrefix, sessionsRoot } = this.deps.config;
    const entries = /* @__PURE__ */ new Map();
    for (const object of await this.deps.gateway.list(this.lifetime.signal)) {
      const relative2 = object.key.startsWith(sessionsPrefix) ? sessionLogPath(object.key.slice(sessionsPrefix.length)) : void 0;
      if (relative2 === void 0) {
        this.deps.warn(`session-sync-s3: skipping the remote object ${JSON.stringify(object.key)} because it is not a session log below ${JSON.stringify(sessionsPrefix)}`);
        continue;
      }
      entries.set(object.key, { object, target: { relative: relative2, path: logPathUnder(sessionsRoot, relative2) } });
    }
    return entries;
  }
  /** Run one log's step; an expected failure is reported and the next pass retries the log. */
  async contain(step, report) {
    try {
      await step();
    } catch (error) {
      if (this.lifetime.signal.aborted) return;
      if (!(error instanceof SessionSyncError)) throw error;
      report.failed++;
      this.deps.warn(error.message);
    }
  }
};
async function listStored(backend) {
  const { sessionsRoot, sessionsPrefix } = backend.config;
  const logs = [];
  const pending = [];
  let fileBackend = false;
  for (const snapshot of await listSessions(backend)) {
    const id = snapshot.header.id;
    if (snapshot.location === void 0) {
      pending.push(id);
      continue;
    }
    if (snapshot.location.kind !== "jsonl") {
      throw invalidConfig(`session ${JSON.stringify(id)} is stored as ${JSON.stringify(snapshot.location.kind)}; the session-persistence-jsonl backend is required`);
    }
    fileBackend = true;
    const relative2 = logPathBelow(sessionsRoot, snapshot.location.path);
    if (relative2 === void 0) {
      throw invalidConfig(`the session log ${JSON.stringify(snapshot.location.path)} does not lie in the three-segment layout below sessionsRoot ${JSON.stringify(sessionsRoot)}`);
    }
    const file = await fingerprintOf(snapshot.location.path);
    if (file === void 0) continue;
    logs.push({ key: `${sessionsPrefix}${relative2}`, relative: relative2, path: snapshot.location.path, sessionId: id, ...file });
  }
  const idle = pending.find((id) => backend.sessions.get(id) === void 0);
  if (!fileBackend && idle !== void 0) {
    throw invalidConfig(`session ${JSON.stringify(idle)} is stored without a per-session file; the session-persistence-jsonl backend is required`);
  }
  return { logs, pending };
}
async function listSessions(backend) {
  try {
    return await backend.persistence.list();
  } catch (error) {
    throw ioFailure("list the stored sessions", error);
  }
}
async function fingerprintOf(path) {
  try {
    const info = await (0, import_promises.stat)(path, { bigint: true });
    return { fingerprint: `${info.size}:${info.mtimeNs}`, modifiedMs: Number(info.mtimeMs) };
  } catch (error) {
    if (isMissingFile(error)) return void 0;
    throw ioFailure(`read the file times of ${JSON.stringify(path)}`, error);
  }
}
async function io(operation, run) {
  try {
    return await run();
  } catch (error) {
    throw ioFailure(operation, error);
  }
}

// src/host/state.ts
var import_node_crypto2 = require("node:crypto");
var import_promises2 = require("node:fs/promises");
var import_node_path4 = require("node:path");
var VERSION = 1;
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function optionalString(record, key) {
  const value = record[key];
  return typeof value === "string" ? value : void 0;
}
function parseEntry(value) {
  if (!isRecord(value) || typeof value.syncedAt !== "number") return void 0;
  const baseEtag = optionalString(value, "baseEtag");
  const baseSha256 = optionalString(value, "baseSha256");
  const localFingerprint = optionalString(value, "localFingerprint");
  const localSha256 = optionalString(value, "localSha256");
  const withheld = optionalString(value, "withheld");
  return {
    ...baseEtag !== void 0 ? { baseEtag } : {},
    ...baseSha256 !== void 0 ? { baseSha256 } : {},
    ...localFingerprint !== void 0 ? { localFingerprint } : {},
    ...localSha256 !== void 0 ? { localSha256 } : {},
    ...withheld !== void 0 ? { withheld } : {},
    syncedAt: value.syncedAt
  };
}
var SyncState = class _SyncState {
  constructor(path, entries, now) {
    this.path = path;
    this.entries = entries;
    this.now = now;
  }
  dirty = false;
  /**
   * Read the memo below a Harness home.
   * @param path - absolute memo file path.
   * @param warn - receiver of the report about an unreadable memo.
   * @param now - clock that stamps changes.
   * @returns the loaded memo.
   * @throws {SessionSyncError} `SESSION_SYNC_IO_FAILED` when the file exists and cannot be read.
   */
  static async load(path, warn, now = Date.now) {
    let text;
    try {
      text = await (0, import_promises2.readFile)(path, "utf8");
    } catch (error) {
      if (isMissingFile(error)) return new _SyncState(path, /* @__PURE__ */ new Map(), now);
      throw ioFailure(`read the sync state at ${JSON.stringify(path)}`, error);
    }
    const parsed = parseFile(text, path, warn);
    return new _SyncState(path, parsed, now);
  }
  /**
   * Read one entry.
   * @param key - session log object key.
   * @returns the entry, or `undefined` when the log was never observed.
   */
  get(key) {
    return this.entries.get(key);
  }
  /**
   * Replace one entry and stamp its change.
   * @param key - session log object key.
   * @param entry - fields to remember; the clock replaces `syncedAt`.
   */
  set(key, entry) {
    this.entries.set(key, { ...entry, syncedAt: this.now() });
    this.dirty = true;
  }
  /**
   * Write changed entries through a temporary file so a reader never sees a partial memo.
   * @returns resolution once the file holds every change, or at once when nothing changed.
   * @throws {SessionSyncError} `SESSION_SYNC_IO_FAILED` when the file cannot be written.
   */
  async save() {
    if (!this.dirty) return;
    const entries = {};
    for (const [key, entry] of this.entries) entries[key] = entry;
    const temporary = `${this.path}.${(0, import_node_crypto2.randomBytes)(6).toString("hex")}.tmp`;
    try {
      await (0, import_promises2.mkdir)((0, import_node_path4.dirname)(this.path), { recursive: true });
      await (0, import_promises2.writeFile)(temporary, JSON.stringify({ version: VERSION, entries }), { flag: "wx" });
      await (0, import_promises2.rename)(temporary, this.path);
    } catch (error) {
      throw ioFailure(`write the sync state at ${JSON.stringify(this.path)}`, error);
    }
    this.dirty = false;
  }
};
function parseFile(text, path, warn) {
  const entries = /* @__PURE__ */ new Map();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    warn(`session-sync-s3: ignoring unparseable sync state ${JSON.stringify(path)}: ${String(error)}`);
    return entries;
  }
  if (!isRecord(parsed) || parsed.version !== VERSION || !isRecord(parsed.entries)) {
    warn(`session-sync-s3: ignoring sync state ${JSON.stringify(path)} with an unsupported format; rebuilding it`);
    return entries;
  }
  for (const [key, value] of Object.entries(parsed.entries)) {
    const entry = parseEntry(value);
    if (entry !== void 0) entries.set(key, entry);
  }
  return entries;
}

// src/host/index.ts
var _pull_dec, _push_dec, _status_dec, _a, _init, _b;
var SessionSyncService = class extends (_b = import_dsh_typert_protocol.TypertRemoteService) {
  /**
   * @param ctx - Host services owning the stored Sessions and their logs.
   * @param config - the validated configuration, volatile fields included.
   */
  constructor(ctx, config) {
    super(ctx, "sansiwanwuSyncS3");
    this.config = config;
    __runInitializers(_init, 5, this);
    __publicField(this, "engine");
    __publicField(this, "stopAutoPasses");
    __publicField(this, "problem");
    __publicField(this, "lastPass");
    __publicField(this, "inflight");
    __publicField(this, "reconfigureChain", Promise.resolve());
    __publicField(this, "stopping", false);
  }
  [(_a = import_cordis.Service.init, _status_dec = [import_dsh_typert_protocol.Remote], _push_dec = [(0, import_dsh_typert_protocol.Remote)("push")], _pull_dec = [(0, import_dsh_typert_protocol.Remote)("pull")], _a)]() {
    this.ctx.effect(() => this.ctx.on("loader/volatile-update", () => this.reconfigure()), "session-sync-s3: reconfigure on volatile updates");
    this.ctx.effect(() => async () => {
      this.stopping = true;
      await this.stopEngine();
      await this.reconfigureChain;
    }, "session-sync-s3: engine teardown");
    return this.reconfigure();
  }
  async status() {
    return this.view();
  }
  async push() {
    return this.manual("push");
  }
  async pull() {
    return this.manual("pull");
  }
  /** Rebuild the engine after the running one stops; each rebuild reads the volatile configuration once. */
  reconfigure() {
    if (this.stopping) return Promise.resolve();
    const run = this.reconfigureChain.then(
      async () => {
        if (this.stopping) return;
        await this.stopEngine();
        this.problem = void 0;
        const snapshot = snapshotOf(this.config);
        if (snapshot.enabled) await this.startEngine(snapshot);
        this.emitChanged();
      },
      /* v8 ignore next -- every step a rebuild runs reports its own failure; the handler only guards the chain's shape */
      () => void 0
    );
    this.reconfigureChain = run;
    return run;
  }
  /** Validate the configuration and the credentials, then run one engine below the sessions root. */
  async startEngine(snapshot) {
    try {
      const resolved = resolveConfig(snapshot);
      const credentials = this.accessKeyProvider(resolved);
      if (credentials === void 0) {
        this.problem = "no access key pair is configured; fill in the S3 secret fields or provide the configured credential references";
        this.ctx.logger.warn(`session-sync-s3: ${this.problem}; Session log sync stays off`);
        return;
      }
      await credentials();
      const state = await SyncState.load((0, import_node_path5.join)(resolved.stateDir, "state.json"), (message) => this.ctx.logger.warn(message));
      const shared = {
        persistence: this.ctx.sessionPersistence,
        sessions: this.ctx.sessions,
        state,
        warn: (message) => {
          this.ctx.logger.warn(message);
        }
      };
      await verifyBackend({ ...shared, config: resolved });
      const engine = new SessionSync({
        ...shared,
        gateway: createS3Gateway(createS3Client(resolved, credentials), resolved),
        config: resolved
      });
      this.engine = engine;
      if (snapshot.autoSync) {
        this.stopAutoPasses = runPasses(this.ctx, engine, resolved, (result) => this.recordPass(engine, result));
      }
    } catch (error) {
      this.problem = error instanceof Error ? error.message : String(error);
      this.ctx.logger.warn(`session-sync-s3: ${this.problem}`);
    }
  }
  /** Stop the automatic passes and dispose the engine; a later rebuild builds a fresh one. */
  async stopEngine() {
    const stopAuto = this.stopAutoPasses;
    this.stopAutoPasses = void 0;
    const engine = this.engine;
    this.engine = void 0;
    this.inflight = void 0;
    await stopAuto?.();
    await engine?.dispose();
  }
  /** Run one manual pass on the current engine and record its outcome. */
  async manual(direction) {
    const engine = this.engine;
    if (engine === void 0) {
      const problem = this.problem ?? (snapshotOf(this.config).enabled ? "the sync is still starting" : "the sync is disabled");
      throw new import_dsh_typert_protocol.RemoteError("session-sync/unavailable", `session-sync-s3: ${problem}`, { problem });
    }
    const run = engine.synchronize(direction, true);
    this.inflight = run;
    try {
      const report = await run;
      this.recordPass(engine, { status: "fulfilled", value: report });
      return report;
    } catch (error) {
      this.recordPass(engine, { status: "rejected", reason: error });
      const problem = error instanceof Error ? error.message : (
        /* v8 ignore next -- engine passes reject with SessionSyncError, never a plain value */
        String(error)
      );
      throw new import_dsh_typert_protocol.RemoteError("session-sync/unavailable", `session-sync-s3: the ${direction} pass failed: ${problem}`, { problem });
    } finally {
      if (this.inflight === run) this.inflight = void 0;
    }
  }
  /** Record one pass outcome of the current engine; a pass of a replaced engine is dropped. */
  recordPass(engine, result) {
    if (this.engine !== engine) return;
    if (result.status === "fulfilled") {
      this.problem = void 0;
      this.lastPass = { ...result.value, finishedAt: Date.now() };
    } else {
      this.problem = result.reason instanceof Error ? result.reason.message : (
        /* v8 ignore next -- the engine rejects with SessionSyncError, never a plain value */
        String(result.reason)
      );
    }
    this.emitChanged();
  }
  /** The supplier the S3 client consults for every request, or `undefined` while no reference pair is configured. */
  accessKeyProvider(resolved) {
    const accessKeyIdRef = resolved.accessKeyIdRef;
    const secretAccessKeyRef = resolved.secretAccessKeyRef;
    if (accessKeyIdRef === void 0 || secretAccessKeyRef === void 0) return void 0;
    return async () => {
      const accessKeyId = await (0, import_dsh_credentials2.resolveCredentialRef)(this.ctx, accessKeyIdRef);
      const secretAccessKey = await (0, import_dsh_credentials2.resolveCredentialRef)(this.ctx, secretAccessKeyRef);
      if (accessKeyId === void 0 || secretAccessKey === void 0) {
        throw new Error("session-sync-s3: the configured credential references hold no complete access key pair");
      }
      return { accessKeyId, secretAccessKey };
    };
  }
  /** The current state as `status` answers it and `session-sync/changed` carries it. */
  view() {
    const snapshot = snapshotOf(this.config);
    return {
      enabled: snapshot.enabled,
      autoSync: snapshot.autoSync,
      ongoing: this.inflight !== void 0,
      ...this.lastPass === void 0 ? {} : { lastPass: this.lastPass },
      ...this.problem === void 0 ? {} : { problem: this.problem }
    };
  }
  /** Publish the state after a change; a throwing listener is logged and never fails the change. */
  emitChanged() {
    try {
      this.ctx.emit("session-sync/changed", this.view());
    } catch (error) {
      this.ctx.logger.warn(`session-sync-s3: session-sync/changed dispatch threw: ${String(error)}`);
    }
  }
};
_init = __decoratorStart(_b);
__decorateElement(_init, 1, "status", _status_dec, SessionSyncService);
__decorateElement(_init, 1, "push", _push_dec, SessionSyncService);
__decorateElement(_init, 1, "pull", _pull_dec, SessionSyncService);
__decoratorMetadata(_init, SessionSyncService);
__publicField(SessionSyncService, "inject", ["sessionPersistence", "sessions"]);
__publicField(SessionSyncService, "Config", Config);
var index_default = SessionSyncService;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SessionSyncService
});

export default module.exports.default
