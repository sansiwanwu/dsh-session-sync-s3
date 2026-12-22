import { build } from 'esbuild'
import { writeFile } from 'node:fs/promises'

// Keep framework singletons in the host. AWS is an ordinary package dependency.
const host = await build({
  entryPoints: ['src/host/index.ts'], bundle: true, write: false, platform: 'node',
  format: 'cjs', target: 'node22', packages: 'external',
})
const bootstrap = `import { createRequire } from 'node:module'
import { join, dirname } from 'node:path'
import { pathToFileURL } from 'node:url'
const local = createRequire(import.meta.url)
const root = process.env.DSH_INSTALL_DIR ?? join(process.resourcesPath ?? join(dirname(process.execPath), 'resources'), 'app.asar', 'dsh')
const runtime = createRequire(join(root, 'package.json'))
const shared = new Map()
for (const id of MODULE_IDS) {
  const url = pathToFileURL(runtime.resolve(id)).href
  const namespace = await import(url)
  shared.set(id, id === '@deepseek-ai/schemastery' ? namespace.default : namespace)
}
const require = id => shared.has(id) ? shared.get(id) : local(id)
const module = { exports: {} }
`
const code = host.outputFiles[0].text
const shared = [...new Set(Array.from(code.matchAll(/require\("(@deepseek-ai\/[^"\n]+)"\)/g), m => m[1]))]
if (!shared.includes('@deepseek-ai/dsh-typert-protocol')) throw Error('Missing DSH protocol import')
const hostCode = bootstrap.replace('MODULE_IDS', JSON.stringify(shared)) + code + '\nexport default module.exports.default\n'
if (process.argv.includes('--host-only')) {
  await writeFile('host-preview.mjs', hostCode)
} else {
  const client = await build({
    entryPoints: ['src/browser.ts'], bundle: true, write: false, platform: 'browser',
    format: 'cjs', target: 'es2022', external: ['react'], jsx: 'transform',
    banner: { js: `window.__ModuleLoader__.load({id:'dsh-session-sync-s3',factory(require){const module={exports:{}};` },
    footer: { js: 'return module.exports;}});' },
  })
  await writeFile('index.js', hostCode)
  await writeFile('client.js', client.outputFiles[0].text)
}
