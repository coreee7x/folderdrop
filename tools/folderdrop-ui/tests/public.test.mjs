// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { publicEnvironment, selectFiles, settle } from './environment.mjs'

for (const [language, target] of [['en', 'Upload to: Root folder'], ['de', 'Hochladen nach: Startordner']]) {
  test(`public picker uses ${language} and handles untrusted folder names as text`, async t => {
    const name = '<img src=x onerror=alert(1)> & Café'
    const { window } = publicEnvironment(language, async () => ({ ok: true, json: async () => ({ path: '', folders: [{ name, path: name }] }) }))
    t.after(() => window.close()); await settle()
    assert.equal(window.document.getElementById('fd-target').textContent, target)
    assert.ok(window.document.getElementById('fd-folders').textContent.includes(name))
    assert.equal(window.document.querySelectorAll('img').length, 0)
    assert.equal(window.document.getElementById('fd-files').disabled, false)
  })
}

test('stale folder responses cannot replace a newer destination', async t => {
  const pending = {}
  const { window } = publicEnvironment('en', async url => {
    const path = new URL(url, 'https://cloud.example.test').searchParams.get('path')
    if (!path) return { ok: true, json: async () => ({ path: '', folders: [{ name: 'A', path: 'A' }, { name: 'B', path: 'B' }] }) }
    return new Promise(resolve => { pending[path] = resolve })
  })
  t.after(() => window.close()); await settle()
  const buttons = window.document.querySelectorAll('#fd-folders button')
  buttons[0].click(); buttons[1].click()
  pending.B({ ok: true, json: async () => ({ path: 'B', folders: [] }) }); await settle()
  pending.A({ ok: true, json: async () => ({ path: 'A', folders: [] }) }); await settle()
  assert.equal(window.document.getElementById('fd-target').textContent, 'Upload to: B')
})

test('folder API errors keep uploads disabled and show a translated message', async t => {
  const { window } = publicEnvironment('de', async () => ({ ok: false }))
  t.after(() => window.close()); await settle()
  assert.equal(window.document.getElementById('fd-files').disabled, true)
  assert.match(window.document.getElementById('fd-public-status').textContent, /Ordner nicht verfügbar/)
})

test('uploads use the selected encoded destination and cannot overwrite a file', async t => {
  const { window, uploads } = publicEnvironment('en', async url => {
    const path = new URL(url, 'https://cloud.example.test').searchParams.get('path')
    return { ok: true, json: async () => ({ path, folders: path ? [] : [{ name: 'Café & Friends', path: 'Café & Friends' }] }) }
  })
  t.after(() => window.close()); await settle()
  window.document.querySelector('#fd-folders button').click(); await settle()
  selectFiles(window, ['photo#?.txt']); await settle()
  assert.equal(uploads[0].method, 'PUT')
  assert.equal(uploads[0].url, '/public.php/dav/files/synthetic-token/Caf%C3%A9%20%26%20Friends/photo%23%3F.txt')
  assert.equal(uploads[0].headers['If-None-Match'], '*')
  assert.equal(uploads[0].headers['X-NC-WebDAV-AutoMkcol'], 'false')
  assert.equal(window.document.querySelector('#fd-breadcrumbs button').disabled, true)
  uploads[0].complete(); await settle()
  assert.match(window.document.getElementById('fd-results').textContent, /photo#\?\.txt: uploaded/)
  assert.equal(window.document.getElementById('fd-files').disabled, false)
})

test('collisions and connection errors are reported per file in German', async t => {
  const { window, uploads } = publicEnvironment('de')
  t.after(() => window.close()); await settle()
  selectFiles(window, ['same.txt', 'offline.txt']); await settle()
  uploads[0].complete(412); await settle()
  uploads[1].onerror(); await settle()
  const output = window.document.getElementById('fd-results').textContent
  assert.match(output, /Name ist bereits vorhanden/)
  assert.match(output, /Verbindung unterbrochen/)
  assert.equal(window.document.querySelectorAll('#fd-results .fd-error').length, 2)
  assert.equal(window.document.getElementById('fd-progress').hidden, true)
})
