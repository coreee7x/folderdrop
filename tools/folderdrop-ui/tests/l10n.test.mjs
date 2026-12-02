// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'

const app = fileURLToPath(new URL('../../../apps/folderdrop/', import.meta.url))
const catalog = JSON.parse(readFileSync(join(app, 'l10n/de.json'), 'utf8'))
const walk = directory => readdirSync(directory, { withFileTypes: true }).flatMap(item => item.isDirectory() ? walk(join(directory, item.name)) : [join(directory, item.name)])

test('every translatable source string has a German translation with matching placeholders', () => {
  const paths = [...walk(join(app, 'lib')), ...walk(join(app, 'templates')), join(app, 'js/public.js'), fileURLToPath(new URL('../sharing.js', import.meta.url))]
  const strings = new Set()
  for (const path of paths) {
    const source = readFileSync(path, 'utf8')
    const expression = path.endsWith('.php') ? /->t\(\s*'((?:\\.|[^'])*)'/g : /\bt\(\s*'folderdrop'\s*,\s*'((?:\\.|[^'])*)'/g
    for (const match of source.matchAll(expression)) strings.add(match[1].replace(/\\'/g, "'"))
  }
  assert.ok(strings.size >= 25)
  const placeholders = value => [...value.matchAll(/\{[a-zA-Z]+\}|%\d*\$?[sd]/g)].map(match => match[0]).sort()
  for (const text of strings) {
    assert.ok(catalog.translations[text], `Missing German translation: ${text}`)
    assert.deepEqual(placeholders(catalog.translations[text]), placeholders(text), `Placeholder mismatch: ${text}`)
  }
  assert.equal(Object.keys(catalog.translations).length, strings.size, 'Remove unused translation entries')
})

test('the shipped JavaScript and JSON catalogs are identical', () => {
  let actual
  runInNewContext(readFileSync(join(app, 'l10n/de.js'), 'utf8'), { OC: { L10N: { register(appId, translations, pluralForm) {
    actual = { appId, translations, pluralForm }
  } } } })
  assert.equal(actual.appId, 'folderdrop')
  assert.equal(JSON.stringify(actual.translations), JSON.stringify(catalog.translations))
  assert.equal(actual.pluralForm, catalog.pluralForm)
})
