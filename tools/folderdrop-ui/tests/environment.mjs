// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'

const directory = fileURLToPath(new URL('../', import.meta.url))
const mocks = {
  '@nextcloud/sharing/ui': 'export const registerSidebarAction = action => window.registered.push(action)',
  '@nextcloud/router': 'export const generateOcsUrl = (path, params) => "/ocs/v2.php" + path.replace("{id}", params.id); export const generateFilePath = (app, type, file) => "/apps/" + app + "/" + type + "/" + file',
  '@nextcloud/dialogs/toast': 'export const showError = message => window.errors.push(message)',
}
const options = { absWorkingDir: directory, bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2022', outfile: 'test.js', define: { 'process.env.NODE_ENV': '"production"', __VUE_OPTIONS_API__: 'true', __VUE_PROD_DEVTOOLS__: 'false', __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false' } }
const sharing = await build({ ...options, entryPoints: ['sharing.js'], plugins: [{ name: 'native-boundaries', setup(builder) {
  builder.onResolve({ filter: /^@nextcloud\/(?:sharing\/ui|router|dialogs\/toast)$/ }, args => ({ path: args.path, namespace: 'test-boundary' }))
  builder.onLoad({ filter: /.*/, namespace: 'test-boundary' }, args => ({ contents: mocks[args.path], loader: 'js' }))
} }] })
const publicSource = readFileSync(resolve(directory, '../../apps/folderdrop/js/public.js'), 'utf8')
const publicBundle = await build({ ...options, stdin: { contents: "import {translate} from '@nextcloud/l10n'; window.t = translate;\n" + publicSource, resolveDir: directory } })
const german = readFileSync(resolve(directory, '../../apps/folderdrop/l10n/de.js'), 'utf8')

export const settle = async () => { for (let i = 0; i < 4; i++) await new Promise(resolve => setImmediate(resolve)) }

function environment(language, body) {
  const dom = new JSDOM(`<!doctype html><html lang="${language}"><body>${body}</body></html>`, { url: 'https://cloud.example.test/', runScripts: 'outside-only' })
  const { window } = dom
  window.registered = []; window.errors = []
  window.OC = { requestToken: 'synthetic-csrf-token', L10N: { register(app, translations) {
    window._oc_l10n_registry_translations ??= {}
    window._oc_l10n_registry_plural_functions ??= {}
    window._oc_l10n_registry_translations[app] = translations
    window._oc_l10n_registry_plural_functions[app] = n => Number(n !== 1)
  } } }
  if (language === 'de') window.eval(german)
  return dom
}

export function sharingEnvironment(language = 'en', fetch = async () => ({ ok: true, json: async () => ({ ocs: { meta: { statuscode: 200 }, data: { enabled: true, permissions: 4 } } }) })) {
  const dom = environment(language, '')
  dom.window.fetch = fetch
  const style = dom.window.document.createElement('style')
  style.textContent = sharing.outputFiles.find(file => file.path.endsWith('.css')).text
  dom.window.document.head.append(style)
  dom.window.eval(sharing.outputFiles.find(file => file.path.endsWith('.js')).text)
  const element = dom.window.document.createElement('oca_folderdrop-sharing-action')
  return { dom, window: dom.window, element }
}

export function share(id = 42, enabled = false) {
  return { id, permissions: enabled ? 4 : 1, attributes: [{ scope: 'folderdrop', key: 'enabled', value: enabled }], setAttribute(scope, key, value) {
    const attribute = this.attributes.find(a => a.scope === scope && a.key === key)
    if (attribute) attribute.value = value
    else this.attributes.push({ scope, key, value })
  } }
}

export function publicEnvironment(language = 'en', fetch) {
  const dom = environment(language, '<main id="folderdrop-public" data-api="/folders" data-dav="/public.php/dav/files/synthetic-token"><nav id="fd-breadcrumbs"></nav><div id="fd-public-status"></div><div id="fd-folders"></div><h2 id="fd-target"></h2><input id="fd-files" type="file" multiple><progress id="fd-progress" max="100" hidden></progress><ul id="fd-results"></ul></main>')
  const uploads = []
  class Upload {
    constructor() { this.upload = {}; this.headers = {} }
    open(method, url) { this.method = method; this.url = url }
    setRequestHeader(name, value) { this.headers[name] = value }
    send(file) { this.file = file; uploads.push(this) }
    complete(status = 201) { this.status = status; this.onload() }
  }
  dom.window.XMLHttpRequest = Upload
  dom.window.fetch = fetch ?? (async url => ({ ok: true, json: async () => ({ path: new URL(url, dom.window.location).searchParams.get('path') ?? '', folders: [] }) }))
  dom.window.eval(publicBundle.outputFiles[0].text)
  return { dom, window: dom.window, uploads }
}

export function selectFiles(window, names) {
  const input = window.document.getElementById('fd-files')
  Object.defineProperty(input, 'files', { configurable: true, value: names.map(name => new window.File(['synthetic'], name, { type: 'text/plain' })) })
  input.dispatchEvent(new window.Event('change'))
}
