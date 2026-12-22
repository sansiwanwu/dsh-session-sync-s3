/** Copy for the bundle configuration page. */
const en = {
  enabled: 'Enable session sync', autoSync: 'Sync automatically', forcePathStyle: 'Use path-style URLs',
  privacy: 'Use a private bucket. Session logs can contain messages, tool output and sensitive data.',
  endpoint: 'S3 endpoint URL', bucket: 'Bucket', region: 'Region', prefix: 'Key prefix (optional)',
  id: 'Access key ID', secret: 'Secret access key', keep: 'Configured · leave blank to keep',
  missing: 'Not configured', readonly: 'Read only', unknown: 'Credential status unavailable',
  save: 'Save settings', discard: 'Discard changes', refresh: 'Refresh status',
  loading: 'Loading settings…', unavailable: 'Settings unavailable. Check that the host plugin is enabled.',
  busy: 'Working…', saved: 'Settings saved', disabled: 'Sync off', ready: 'Manual sync ready', auto: 'Automatic sync on',
  ongoing: 'Sync in progress', statusError: 'Cannot read sync status. Check the connection and refresh.',
  invalid: 'Enter an HTTP or HTTPS endpoint without credentials, a bucket and a region.',
  changed: 'Settings changed elsewhere. Discard this draft and review the latest values.',
  saveError: 'Save not confirmed. Some credentials may have changed. Check permissions and refresh before retrying.',
  push: 'Push to S3', pull: 'Pull to this device', confirm: 'Continue', cancel: 'Cancel',
  pushCheck: 'Replace differing remote sessions with local copies? Replaced copies go to conflicts/.',
  pullCheck: 'Replace differing local sessions with remote copies? Replaced copies go to conflicts/.',
  syncError: 'Sync did not finish as expected. Check the connection, settings and bucket permissions, then refresh.',
  listError: 'Reload the page to see downloaded sessions.',
  report: 'Uploaded {uploaded} · Downloaded {downloaded} · Conflicts {conflicts} · Oversized {withheld} · Failed {failed}',
}

const zh: typeof en = {
  enabled: '启用会话同步', autoSync: '自动同步', forcePathStyle: '使用路径式 URL',
  privacy: '请使用私有存储桶。会话日志可能包含消息、工具输出和敏感数据',
  endpoint: 'S3 服务地址', bucket: '存储桶', region: '区域', prefix: '对象前缀（可选）',
  id: '访问密钥 ID', secret: '访问密钥 Secret', keep: '已配置，留空保留原值',
  missing: '未配置', readonly: '只读', unknown: '无法读取凭据状态',
  save: '保存设置', discard: '放弃修改', refresh: '刷新状态',
  loading: '正在加载设置…', unavailable: '无法读取设置，请检查主机端插件是否已启用',
  busy: '处理中…', saved: '设置已保存', disabled: '同步已关闭', ready: '可手动同步', auto: '自动同步已开启',
  ongoing: '正在同步', statusError: '无法读取同步状态，请检查连接后刷新',
  invalid: '请填写不含凭据的 HTTP 或 HTTPS 服务地址、存储桶和区域',
  changed: '设置已在其他位置修改，请放弃草稿并检查最新设置',
  saveError: '无法确认保存结果，部分凭据可能已更新。请检查权限并刷新后重试',
  push: '推送到 S3', pull: '拉取到本机', confirm: '继续', cancel: '取消',
  pushCheck: '用本机会话替换内容不同的远端会话？被替换的副本将保留在 conflicts/ 下',
  pullCheck: '用远端会话替换内容不同的本机会话？被替换的副本将保留在 conflicts/ 下',
  syncError: '同步未正常完成，请检查连接、配置和存储桶权限后刷新',
  listError: '请重新加载页面以查看已下载的会话',
  report: '上传 {uploaded} · 下载 {downloaded} · 冲突 {conflicts} · 超限 {withheld} · 失败 {failed}',
}

export const dictionaries = { en, zh }
export type Key = keyof typeof en
