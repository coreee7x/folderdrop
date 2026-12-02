// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sharingEnvironment, share, settle } from './environment.mjs'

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

test('reusing the component for another share resets the displayed choice', async t => {
  const { window, element } = sharingEnvironment()
  t.after(() => window.close())
  element.share = share(42, true); window.document.body.append(element)
  element.share = share(43, false)
  await settle()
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

test('save failures reject, retain the upload-only draft and show a German message', async t => {
  const { window, element } = sharingEnvironment('de', async () => ({ ok: false, json: async () => ({ ocs: { meta: { statuscode: 400, message: 'Rejected' } } }) }))
  t.after(() => window.close())
  const model = share(); element.share = model; window.document.body.append(element)
  element.querySelector('input').click()
  let save; element.onSave = callback => { save = callback }
  await assert.rejects(save, /Rejected/)
  assert.equal(model.permissions, 4)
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

function nativeEditor(window, element, model) {
  const editor = window.document.createElement('div')
  editor.className = 'sharingTabDetailsView'
  editor.innerHTML = `<div class="sharingTabDetailsView__quick-permissions">
    ${['read-only', 'upload-edit', 'file-drop', 'custom'].map(type => `<span class="checkbox-radio-switch"><input type="radio" name="native-permission" value="${type === 'file-drop' ? '4' : type}" data-native-bundle="${type}" ${type === 'custom' ? 'checked' : ''}></span>`).join('')}
  </div><section><span class="checkbox-radio-switch"><input type="checkbox" data-native-password></span></section>`
  const section = editor.querySelector('section')
  section.append(element)
  const custom = window.document.createElement('span')
  custom.className = 'checkbox-radio-switch'
  custom.innerHTML = '<input type="checkbox" data-native-custom checked>'
  section.append(custom)
  const group = window.document.createElement('section')
  group.className = 'custom-permissions-group'
  group.innerHTML = ['read', 'create', 'update', 'delete'].map(type => `<span class="checkbox-radio-switch"><input type="checkbox" checked data-cy-files-sharing-share-permissions-checkbox="${type}"></span>`).join('')
  section.append(group)
  let changes = 0
  const fileDrop = editor.querySelector('[data-native-bundle="file-drop"]')
  fileDrop.addEventListener('change', () => {
    changes++
    model.permissions = 4
    custom.querySelector('input').checked = false
    group.querySelectorAll('input').forEach(input => { input.checked = input.dataset.cyFilesSharingSharePermissionsCheckbox === 'create' })
  })
  window.document.body.append(editor)
  return { editor, custom, group, fileDrop, changes: () => changes }
}

test('enabling immediately selects native upload only and hides conflicting permissions', async t => {
  const { window, element } = sharingEnvironment()
  t.after(() => window.close())
  const model = share(); model.permissions = 15; element.share = model
  const native = nativeEditor(window, element, model)
  element.querySelector('input').click()
  await settle()
  assert.equal(model.permissions, 4)
  assert.equal(native.fileDrop.checked, true)
  assert.equal(native.changes(), 1)
  assert.equal(native.custom.querySelector('input').checked, false)
  assert.equal(window.getComputedStyle(native.custom).display, 'none')
  assert.equal(window.getComputedStyle(native.group).display, 'none')
  const readOnly = native.editor.querySelector('[data-native-bundle="read-only"]').parentElement
  assert.equal(readOnly.hasAttribute('inert'), true)
  assert.equal(readOnly.getAttribute('aria-disabled'), 'true')
  assert.equal(window.getComputedStyle(readOnly).opacity, '0.5')
  assert.notEqual(window.getComputedStyle(native.fileDrop.parentElement).display, 'none')
  assert.equal(native.group.querySelector('[data-cy-files-sharing-share-permissions-checkbox="read"]').checked, false)
  assert.equal(native.group.querySelector('[data-cy-files-sharing-share-permissions-checkbox="create"]').checked, true)
  const password = native.editor.querySelector('[data-native-password]')
  assert.equal(password.disabled, false)
  assert.notEqual(window.getComputedStyle(password.parentElement).display, 'none')
})

test('disabling restores native choices while retaining create-only permissions', async t => {
  const { window, element } = sharingEnvironment()
  t.after(() => window.close())
  const model = share(42, true); element.share = model
  const native = nativeEditor(window, element, model)
  element.querySelector('input').click()
  await settle()
  assert.equal(native.editor.hasAttribute('data-folderdrop-upload-only'), false)
  assert.notEqual(window.getComputedStyle(native.custom).display, 'none')
  assert.equal(model.permissions, 4)
  assert.equal(model.attributes[0].value, false)
  const readOnly = native.editor.querySelector('[data-native-bundle="read-only"]').parentElement
  assert.equal(readOnly.hasAttribute('inert'), false)
  assert.equal(readOnly.hasAttribute('aria-disabled'), false)
})

test('unmounting and switching shares release the native editor lock', async t => {
  const { window, element } = sharingEnvironment()
  t.after(() => window.close())
  const model = share(42, true); element.share = model
  const native = nativeEditor(window, element, model)
  assert.equal(native.editor.hasAttribute('data-folderdrop-upload-only'), true)
  element.share = share(43, false)
  await settle()
  assert.equal(native.editor.hasAttribute('data-folderdrop-upload-only'), false)
  element.share = model
  await settle()
  assert.equal(native.editor.hasAttribute('data-folderdrop-upload-only'), true)
  element.remove()
  assert.equal(native.editor.hasAttribute('data-folderdrop-upload-only'), false)
  assert.equal(native.custom.hasAttribute('data-folderdrop-custom-permissions'), false)
  assert.equal(element.childElementCount, 0)
})

test('native styling keeps a single accessible checkbox row without a visible paragraph', t => {
  const { window, element } = sharingEnvironment('de')
  t.after(() => window.close())
  element.share = share(); window.document.body.append(element)
  assert.ok(element.querySelector('.checkbox-radio-switch'))
  assert.equal(element.querySelector('p'), null)
  assert.equal(element.querySelector('input').getAttribute('aria-description'), element.title)
  assert.match(element.title, /Zum Ändern der Berechtigungen ausschalten/)
})

test('cancelling a disabled draft restores the saved mode on the reused share', async t => {
  const { window, element } = sharingEnvironment()
  t.after(() => window.close())
  const model = share(42, true); element.share = model
  nativeEditor(window, element, model)
  element.querySelector('input').click()
  await settle()
  assert.equal(model.attributes[0].value, false)
  element.remove()
  assert.equal(model.attributes[0].value, true)
  const reopened = window.document.createElement('oca_folderdrop-sharing-action')
  reopened.share = model
  window.document.body.append(reopened)
  assert.equal(reopened.querySelector('input').checked, true)
})

test('closing after a successful native save keeps the disabled mode', async t => {
  const { window, element } = sharingEnvironment()
  t.after(() => window.close())
  const model = share(42, true); element.share = model
  nativeEditor(window, element, model)
  element.querySelector('input').click()
  let save; element.onSave = callback => { save = callback }
  await save()
  element.remove()
  assert.equal(model.attributes[0].value, false)
})
