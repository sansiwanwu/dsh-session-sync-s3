window.__ModuleLoader__.load({id:'dsh-session-sync-s3',factory(require){const module={exports:{}};
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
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

// src/browser.ts
var browser_exports = {};
__export(browser_exports, {
  apply: () => apply2,
  inject: () => inject2
});
module.exports = __toCommonJS(browser_exports);

// src/client/index.tsx
var React = __toESM(require("react"), 1);

// src/client/locales.ts
var en = {
  enabled: "Enable session sync",
  autoSync: "Sync automatically",
  forcePathStyle: "Use path-style URLs",
  privacy: "Use a private bucket. Session logs can contain messages, tool output and sensitive data.",
  endpoint: "S3 endpoint URL",
  bucket: "Bucket",
  region: "Region",
  prefix: "Key prefix (optional)",
  id: "Access key ID",
  secret: "Secret access key",
  keep: "Configured \xB7 leave blank to keep",
  missing: "Not configured",
  readonly: "Read only",
  unknown: "Credential status unavailable",
  save: "Save settings",
  discard: "Discard changes",
  refresh: "Refresh status",
  loading: "Loading settings\u2026",
  unavailable: "Settings unavailable. Check that the host plugin is enabled.",
  busy: "Working\u2026",
  saved: "Settings saved",
  disabled: "Sync off",
  ready: "Manual sync ready",
  auto: "Automatic sync on",
  ongoing: "Sync in progress",
  statusError: "Cannot read sync status. Check the connection and refresh.",
  invalid: "Enter an HTTP or HTTPS endpoint without credentials, a bucket and a region.",
  changed: "Settings changed elsewhere. Discard this draft and review the latest values.",
  saveError: "Save not confirmed. Some credentials may have changed. Check permissions and refresh before retrying.",
  push: "Push to S3",
  pull: "Pull to this device",
  confirm: "Continue",
  cancel: "Cancel",
  pushCheck: "Replace differing remote sessions with local copies? Replaced copies go to conflicts/.",
  pullCheck: "Replace differing local sessions with remote copies? Replaced copies go to conflicts/.",
  syncError: "Sync did not finish as expected. Check the connection, settings and bucket permissions, then refresh.",
  listError: "Reload the page to see downloaded sessions.",
  report: "Uploaded {uploaded} \xB7 Downloaded {downloaded} \xB7 Conflicts {conflicts} \xB7 Oversized {withheld} \xB7 Failed {failed}"
};
var zh = {
  enabled: "\u542F\u7528\u4F1A\u8BDD\u540C\u6B65",
  autoSync: "\u81EA\u52A8\u540C\u6B65",
  forcePathStyle: "\u4F7F\u7528\u8DEF\u5F84\u5F0F URL",
  privacy: "\u8BF7\u4F7F\u7528\u79C1\u6709\u5B58\u50A8\u6876\u3002\u4F1A\u8BDD\u65E5\u5FD7\u53EF\u80FD\u5305\u542B\u6D88\u606F\u3001\u5DE5\u5177\u8F93\u51FA\u548C\u654F\u611F\u6570\u636E",
  endpoint: "S3 \u670D\u52A1\u5730\u5740",
  bucket: "\u5B58\u50A8\u6876",
  region: "\u533A\u57DF",
  prefix: "\u5BF9\u8C61\u524D\u7F00\uFF08\u53EF\u9009\uFF09",
  id: "\u8BBF\u95EE\u5BC6\u94A5 ID",
  secret: "\u8BBF\u95EE\u5BC6\u94A5 Secret",
  keep: "\u5DF2\u914D\u7F6E\uFF0C\u7559\u7A7A\u4FDD\u7559\u539F\u503C",
  missing: "\u672A\u914D\u7F6E",
  readonly: "\u53EA\u8BFB",
  unknown: "\u65E0\u6CD5\u8BFB\u53D6\u51ED\u636E\u72B6\u6001",
  save: "\u4FDD\u5B58\u8BBE\u7F6E",
  discard: "\u653E\u5F03\u4FEE\u6539",
  refresh: "\u5237\u65B0\u72B6\u6001",
  loading: "\u6B63\u5728\u52A0\u8F7D\u8BBE\u7F6E\u2026",
  unavailable: "\u65E0\u6CD5\u8BFB\u53D6\u8BBE\u7F6E\uFF0C\u8BF7\u68C0\u67E5\u4E3B\u673A\u7AEF\u63D2\u4EF6\u662F\u5426\u5DF2\u542F\u7528",
  busy: "\u5904\u7406\u4E2D\u2026",
  saved: "\u8BBE\u7F6E\u5DF2\u4FDD\u5B58",
  disabled: "\u540C\u6B65\u5DF2\u5173\u95ED",
  ready: "\u53EF\u624B\u52A8\u540C\u6B65",
  auto: "\u81EA\u52A8\u540C\u6B65\u5DF2\u5F00\u542F",
  ongoing: "\u6B63\u5728\u540C\u6B65",
  statusError: "\u65E0\u6CD5\u8BFB\u53D6\u540C\u6B65\u72B6\u6001\uFF0C\u8BF7\u68C0\u67E5\u8FDE\u63A5\u540E\u5237\u65B0",
  invalid: "\u8BF7\u586B\u5199\u4E0D\u542B\u51ED\u636E\u7684 HTTP \u6216 HTTPS \u670D\u52A1\u5730\u5740\u3001\u5B58\u50A8\u6876\u548C\u533A\u57DF",
  changed: "\u8BBE\u7F6E\u5DF2\u5728\u5176\u4ED6\u4F4D\u7F6E\u4FEE\u6539\uFF0C\u8BF7\u653E\u5F03\u8349\u7A3F\u5E76\u68C0\u67E5\u6700\u65B0\u8BBE\u7F6E",
  saveError: "\u65E0\u6CD5\u786E\u8BA4\u4FDD\u5B58\u7ED3\u679C\uFF0C\u90E8\u5206\u51ED\u636E\u53EF\u80FD\u5DF2\u66F4\u65B0\u3002\u8BF7\u68C0\u67E5\u6743\u9650\u5E76\u5237\u65B0\u540E\u91CD\u8BD5",
  push: "\u63A8\u9001\u5230 S3",
  pull: "\u62C9\u53D6\u5230\u672C\u673A",
  confirm: "\u7EE7\u7EED",
  cancel: "\u53D6\u6D88",
  pushCheck: "\u7528\u672C\u673A\u4F1A\u8BDD\u66FF\u6362\u5185\u5BB9\u4E0D\u540C\u7684\u8FDC\u7AEF\u4F1A\u8BDD\uFF1F\u88AB\u66FF\u6362\u7684\u526F\u672C\u5C06\u4FDD\u7559\u5728 conflicts/ \u4E0B",
  pullCheck: "\u7528\u8FDC\u7AEF\u4F1A\u8BDD\u66FF\u6362\u5185\u5BB9\u4E0D\u540C\u7684\u672C\u673A\u4F1A\u8BDD\uFF1F\u88AB\u66FF\u6362\u7684\u526F\u672C\u5C06\u4FDD\u7559\u5728 conflicts/ \u4E0B",
  syncError: "\u540C\u6B65\u672A\u6B63\u5E38\u5B8C\u6210\uFF0C\u8BF7\u68C0\u67E5\u8FDE\u63A5\u3001\u914D\u7F6E\u548C\u5B58\u50A8\u6876\u6743\u9650\u540E\u5237\u65B0",
  listError: "\u8BF7\u91CD\u65B0\u52A0\u8F7D\u9875\u9762\u4EE5\u67E5\u770B\u5DF2\u4E0B\u8F7D\u7684\u4F1A\u8BDD",
  report: "\u4E0A\u4F20 {uploaded} \xB7 \u4E0B\u8F7D {downloaded} \xB7 \u51B2\u7A81 {conflicts} \xB7 \u8D85\u9650 {withheld} \xB7 \u5931\u8D25 {failed}"
};
var dictionaries = { en, zh };

// src/client/index.tsx
var bundle = "dsh-session-sync-s3";
var fields = ["endpoint", "bucket", "region", "prefix"];
var toggles = ["enabled", "autoSync", "forcePathStyle"];
var credentials = ["id", "secret"];
function refs(snapshot) {
  return {
    id: snapshot.value?.accessKeyIdRef || "DSH_SESSION_SYNC_ACCESS_KEY_ID",
    secret: snapshot.value?.secretAccessKeyRef || "DSH_SESSION_SYNC_SECRET_ACCESS_KEY"
  };
}
function actions(ctx, form) {
  return {
    readStatus: async () => ctx.remote.sansiwanwuSyncS3.status(),
    describe: async (names) => ctx.remote.credentials.describe(names),
    async save(base, values, keys) {
      if (base.revision === void 0 || base.revision !== form.getSnapshot().revision) return "changed";
      const names = refs(base);
      for (const field of credentials) {
        if (keys[field] && !(await ctx.remote.credentials.set(names[field], keys[field])).ok) return "saveError";
      }
      const ops = Object.entries(values).map(([name, value]) => ({ op: "set", path: [name], value }));
      if (ops.length && !await form.mutate(ops, base.revision)) return "saveError";
      return "saved";
    },
    async run(direction, revision) {
      if (form.getSnapshot().revision !== revision) return "changed";
      const response = await ctx.remote.sansiwanwuSyncS3[direction]();
      if (!response.ok) return "syncError";
      if (response.value.downloaded) {
        try {
          await ctx.sessions.refresh();
        } catch {
          return "listError";
        }
      }
      return response.value.failed ? "syncError" : void 0;
    }
  };
}
var inject = ["slots", "locale", "remote", "remote.credentials", "remote.sansiwanwuSyncS3", "configForms", "sessions"];
function apply(ctx) {
  const form = ctx.configForms.get("session-sync-s3");
  const face = { ...actions(ctx, form), hooks: { syncConfig: form } };
  ctx.effect(() => ctx.locale.register(bundle, dictionaries), "Session sync translations");
  const name = "plugins.bundle.config";
  ctx.effect(() => ctx.slots.inject(name, () => ctx.slots.register({
    name,
    key: bundle,
    locale: bundle,
    inject: () => face
  }, Page)), "Session sync configuration");
}
var styles = `
.dsh-sync-s3 {display:grid;grid-template-columns:minmax(0,1fr);gap:14px;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.dsh-sync-s3 .row {display:flex;gap:8px 14px;flex-wrap:wrap;align-items:center}
.dsh-sync-s3 .fields {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:12px}
.dsh-sync-s3 label {display:flex;align-items:center;gap:6px;min-width:0}
.dsh-sync-s3 .fields label {display:grid;grid-template-columns:minmax(0,1fr);gap:4px}
.dsh-sync-s3 .text,.dsh-sync-s3 button {font:inherit;color:inherit;background:var(--dsw-alias-interactive-bg-hover);border:1px solid transparent;border-radius:var(--dsw-radius-sm);padding:6px 10px;min-width:0}
.dsh-sync-s3 button:enabled {cursor:pointer}
.dsh-sync-s3 :focus-visible {outline:2px solid currentColor;outline-offset:2px}
.dsh-sync-s3 :disabled,.dsh-sync-s3 .note {color:var(--dsw-alias-label-secondary)}
.dsh-sync-s3 button:disabled {opacity:.65}
.dsh-sync-s3 button:enabled.primary {border-color:currentColor;font-weight:500}
@media (hover:hover) {.dsh-sync-s3 button:enabled:hover {text-decoration:underline}}
@media (pointer:coarse) {.dsh-sync-s3 .text {font-size:16px}}
`;
var select = (value) => value;
function Page(props) {
  const snapshot = props.useSyncConfig(select);
  if (snapshot.status !== "ready") return /* @__PURE__ */ React.createElement("div", { role: "status" }, props.t(snapshot.status));
  return /* @__PURE__ */ React.createElement(Editor, { ...props, snapshot });
}
function validEndpoint(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:"].includes(url.protocol) && !url.username && !url.password && !url.search && !url.hash;
  } catch {
    return false;
  }
}
function Editor({ snapshot, readStatus, describe, run, save, t }) {
  const [draft, setDraft] = React.useState();
  const [busy, setBusy] = React.useState(false);
  const [feedback, setFeedback] = React.useState();
  const [confirm, setConfirm] = React.useState();
  const [refresh, reload] = React.useReducer((i) => i + 1, 0);
  const [status, setStatus] = React.useState();
  const [info, setInfo] = React.useState();
  const { base, values, keys } = draft ?? { base: snapshot, values: {}, keys: { id: "", secret: "" } };
  const current = { enabled: false, autoSync: false, forcePathStyle: true, ...base.value, ...values };
  const { id, secret } = refs(base);
  React.useEffect(() => {
    let live = true;
    setStatus(void 0);
    void readStatus().then((reply) => {
      if (live) setStatus(reply.ok ? reply.value : null);
    }, () => {
      if (live) setStatus(null);
    });
    void describe([id, secret]).then((reply) => {
      if (live) setInfo(reply.ok ? reply.value : void 0);
    }, () => {
      if (live) setInfo(void 0);
    });
    return () => {
      live = false;
    };
  }, [readStatus, describe, refresh, snapshot.revision, id, secret]);
  function edit(patch, credentialsPatch = {}) {
    setFeedback(void 0);
    setConfirm(void 0);
    setDraft({ base, values: { ...values, ...patch }, keys: { ...keys, ...credentialsPatch } });
  }
  async function submit(direction) {
    if (busy) return;
    if (!direction && (values.endpoint && !validEndpoint(values.endpoint) || current.enabled && (!validEndpoint(current.endpoint ?? "") || !current.bucket?.trim() || !current.region?.trim()))) {
      setFeedback("invalid");
      return;
    }
    setBusy(true);
    setFeedback(void 0);
    setConfirm(void 0);
    try {
      const message = direction ? await run(direction, confirm?.revision) : await save(base, values, keys);
      if (message === "saved") setDraft(void 0);
      setFeedback(message);
    } catch {
      setFeedback(direction ? "syncError" : "saveError");
    } finally {
      setBusy(false);
      reload();
    }
  }
  const locked = busy || !snapshot.writable;
  const canSync = !draft && !busy && status?.enabled && !status.ongoing;
  const last = status?.lastPass;
  return /* @__PURE__ */ React.createElement("section", { className: "dsh-sync-s3", "aria-busy": busy }, /* @__PURE__ */ React.createElement("style", null, styles), /* @__PURE__ */ React.createElement("div", { className: "note" }, t("privacy")), /* @__PURE__ */ React.createElement("div", { className: "row" }, toggles.map((field) => /* @__PURE__ */ React.createElement("label", { key: field }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "checkbox",
      checked: current[field],
      disabled: locked || field === "autoSync" && !current.enabled,
      onChange: (e) => edit(field === "enabled" && !e.target.checked ? { enabled: false, autoSync: false } : { [field]: e.target.checked })
    }
  ), t(field)))), /* @__PURE__ */ React.createElement("div", { className: "fields" }, fields.map((field) => /* @__PURE__ */ React.createElement("label", { key: field }, t(field), /* @__PURE__ */ React.createElement(
    "input",
    {
      className: "text",
      type: field === "endpoint" ? "url" : "text",
      value: current[field] ?? "",
      autoComplete: "off",
      spellCheck: false,
      disabled: locked,
      onChange: (e) => edit({ [field]: e.target.value })
    }
  ))), credentials.map((field) => {
    const view = info?.[field === "id" ? id : secret];
    return /* @__PURE__ */ React.createElement("label", { key: field }, t(field), /* @__PURE__ */ React.createElement(
      "input",
      {
        className: "text",
        type: "password",
        autoComplete: "new-password",
        value: keys[field],
        disabled: locked || !view?.writable,
        placeholder: t(!view ? "unknown" : !view.writable ? "readonly" : view.configured ? "keep" : "missing"),
        onChange: (e) => edit({}, { [field]: e.target.value })
      }
    ));
  })), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "primary", disabled: locked || !draft, onClick: () => void submit() }, t("save")), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy || !draft, onClick: () => {
    setDraft(void 0);
    setFeedback(void 0);
  } }, t("discard")), !snapshot.writable && t("readonly")), /* @__PURE__ */ React.createElement("div", { role: "status" }, busy ? t("busy") : status === void 0 ? t("loading") : !status ? t("statusError") : status.problem || t(status.ongoing ? "ongoing" : !status.enabled ? "disabled" : status.autoSync ? "auto" : "ready"), last && /* @__PURE__ */ React.createElement("div", { className: "note" }, new Date(last.finishedAt).toLocaleString(), " \xB7 ", t("report", last)), feedback && /* @__PURE__ */ React.createElement("div", { role: feedback === "saved" ? "status" : "alert" }, t(feedback))), /* @__PURE__ */ React.createElement("div", { className: "row" }, confirm ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", null, t(confirm.direction === "push" ? "pushCheck" : "pullCheck")), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: !canSync, onClick: () => void submit(confirm.direction) }, t("confirm")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setConfirm(void 0) }, t("cancel"))) : ["push", "pull"].map((direction) => /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      key: direction,
      disabled: !canSync,
      onClick: () => setConfirm({ direction, revision: snapshot.revision })
    },
    t(direction)
  )), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: busy, onClick: () => {
    setConfirm(void 0);
    reload();
  } }, t("refresh"))));
}

// src/browser.ts
var pkg = "dsh-session-sync-s3";
var namespace = "sansiwanwuSyncS3";
var inject2 = ["remote", "typert"];
async function apply2(ctx) {
  const descriptors = ["status", "push", "pull"].map((method) => ({
    id: `${pkg}#${namespace}/${method}`,
    namespace,
    method,
    service: namespace,
    invocation: { kind: "direct" },
    parameters: [],
    result: { mode: "src-json" }
  }));
  await ctx.remote.$mount({ package: pkg, descriptors });
  await ctx.plugin({ name: "s3-sync-settings", inject, apply });
}
return module.exports;}});
