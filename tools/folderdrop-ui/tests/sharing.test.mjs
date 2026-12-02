// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sharingEnvironment, share } from './environment.mjs'

for (const [language, label] of [['en', 'Upload with folder selection'], ['de', 'Hochladen mit Ordnerauswahl']]) {
  test(`sharing checkbox uses ${language} and remains restricted to public folders`, t => {
    const { window, element } = sharingEnvironment(language)
    t.after(() => window.close())
    element.share = share(); window.document.body.append(element)
    assert.ok(element.textContent.includes(label))
    const action = window.registered[0]
    assert.equal(action.enabled({ type: 3 }, { type: 'folder' }), true)
    assert.equal(action.enabled({ type: 0 }, { type: 'folder' }), false)
    assert.equal(action.enabled({ type: 3 }, { type: 'file' }), false)
  })
}

test('enabling sends an authenticated update and applies server permissions', async t => {
  const requests = []
  const { window, element } = sharingEnvironment('en', async (url, options) => {
    requests.push({ url, options })
    return { ok: true, json: async () => ({ ocs: { meta: { statuscode: 200 }, data: { enabled: true, permissions: 4 } } }) }
  })
  t.after(() => window.close())
  const model = share(); element.share = model; window.document.body.append(element)
  element.querySelector('input').click()
  let save; element.onSave = callback => { save = callback }
  await save()
  assert.equal(requests[0].url, '/ocs/v2.php/apps/folderdrop/api/v1/shares/42?format=json')
  assert.equal(requests[0].options.headers.requesttoken, 'synthetic-csrf-token')
  assert.equal(requests[0].options.credentials, 'same-origin')
  assert.deepEqual(JSON.parse(requests[0].options.body), { enabled: true })
  assert.equal(model.permissions, 4)
  assert.equal(model.attributes[0].value, true)
})

test('new-share persistence and ID type changes retain an unsaved checkbox choice', async t => {
  const { window, element } = sharingEnvironment()
  t.after(() => window.close())
  element.share = share(undefined); element.share.id = undefined
  window.document.body.append(element); element.querySelector('input').click()
  const persisted = share(42); element.share = persisted
  element.share = { ...persisted, id: '42' }
  assert.equal(element.querySelector('input').checked, true)
  let save; element.onSave = callback => { save = callback }; await save()
  assert.equal(element.share.permissions, 4)
})

test('reusing the component for another share resets the displayed choice', t => {
  const { window, element } = sharingEnvironment()
  t.after(() => window.close())
  element.share = share(42, true); window.document.body.append(element)
  element.share = share(43, false)
  assert.equal(element.querySelector('input').checked, false)
})

test('a late response cannot alter a different share', async t => {
  let resolve
  const { window, element } = sharingEnvironment('en', () => new Promise(done => { resolve = done }))
  t.after(() => window.close())
  const first = share(42, true), second = share(43, false)
  element.share = first; window.document.body.append(element)
  let save; element.onSave = callback => { save = callback }
  const pending = save(); element.share = second
  resolve({ ok: true, json: async () => ({ ocs: { meta: { statuscode: 200 }, data: { enabled: true, permissions: 4 } } }) })
  await pending
  assert.equal(first.permissions, 4)
  assert.equal(second.permissions, 1)
  assert.equal(second.attributes[0].value, false)
})

test('save failures reject, preserve model state and show a German message', async t => {
  const { window, element } = sharingEnvironment('de', async () => ({ ok: false, json: async () => ({ ocs: { meta: { statuscode: 400, message: 'Rejected' } } }) }))
  t.after(() => window.close())
  const model = share(); element.share = model; window.document.body.append(element)
  element.querySelector('input').click()
  let save; element.onSave = callback => { save = callback }
  await assert.rejects(save, /Rejected/)
  assert.equal(model.permissions, 1)
  assert.equal(model.attributes[0].value, false)
  assert.match(window.errors[0], /Die Ordnerauswahl wurde nicht gespeichert/)
})

test('an unchanged disabled option makes no extra request', async t => {
  let calls = 0
  const { window, element } = sharingEnvironment('en', async () => { calls++; throw Error('Unexpected request') })
  t.after(() => window.close())
  element.share = share(); window.document.body.append(element)
  let save; element.onSave = callback => { save = callback }; await save()
  assert.equal(calls, 0)
})
