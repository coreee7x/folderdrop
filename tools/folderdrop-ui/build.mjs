// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { build } from 'esbuild'
import { copyFileSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve, parse } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
mkdirSync(join(root, 'local'), { recursive: true })
const result = await build({ absWorkingDir: here, entryPoints: ['sharing.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', outfile: '../../apps/folderdrop/js/sharing.js', metafile: true,
  banner: { js: '/* SPDX-FileCopyrightText: 2026 Finn Beck\n * SPDX-License-Identifier: AGPL-3.0-or-later */' },
})
writeFileSync(join(root, 'local/folderdrop-bundle-meta.json'), JSON.stringify(result.metafile))
mkdirSync(join(root, 'apps/folderdrop/src'), { recursive: true })
copyFileSync(join(here, 'sharing.js'), join(root, 'apps/folderdrop/src/sharing.js'))
copyFileSync(join(root, 'SECURITY.md'), join(root, 'apps/folderdrop/SECURITY.md'))
const german = JSON.parse(readFileSync(join(root, 'apps/folderdrop/l10n/de.json'), 'utf8'))
writeFileSync(join(root, 'apps/folderdrop/l10n/de.js'), '// SPDX-FileCopyrightText: 2026 Finn Beck\n// SPDX-License-Identifier: AGPL-3.0-or-later\nOC.L10N.register("folderdrop", ' + JSON.stringify(german.translations, null, 2) + ', ' + JSON.stringify(german.pluralForm) + ');\n')

const packages = new Map()
for (const input of Object.keys(result.metafile.inputs).filter(path => path.includes('node_modules/'))) {
  let directory = dirname(resolve(here, input))
  while (directory !== parse(directory).root && !existsSync(join(directory, 'package.json'))) directory = dirname(directory)
  const metadata = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8'))
  if (packages.has(metadata.name)) continue
  const licenseFile = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING', 'LICENSE.MD', 'license'].map(name => join(directory, name)).find(existsSync)
  if (!licenseFile) throw new Error(`Missing license file: ${metadata.name}`)
  packages.set(metadata.name, { ...metadata, licenseText: readFileSync(licenseFile, 'utf8') })
}
const notices = ['# Bundled third-party software', '', 'Generated from the modules actually included in js/sharing.js. Original FolderDrop code is AGPL-3.0-or-later. Full corresponding source and locked build dependencies: https://github.com/coreee7x/folderdrop.', '']
for (const metadata of [...packages.values()].sort((a, b) => a.name.localeCompare(b.name))) {
  notices.push(`## ${metadata.name} ${metadata.version}`, '', `License: ${metadata.license}`, '', metadata.licenseText.trim(), '')
}
writeFileSync(join(root, 'apps/folderdrop/THIRD_PARTY_NOTICES.md'), notices.join('\n'))
console.log(`Built sharing.js; included license notices for ${packages.size} packages.`)
