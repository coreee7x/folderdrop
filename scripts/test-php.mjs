// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { nextcloudImage, nextcloudVersion } from './nextcloud-version.mjs'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const tool = JSON.parse(readFileSync(join(root, 'tools/phpunit.json'), 'utf8'))
const directory = join(root, 'local/test-tools')
mkdirSync(directory, { recursive: true })
mkdirSync(join(root, 'local/test-reports'), { recursive: true })
const phar = join(directory, `phpunit-${tool.version}.phar`)
if (!existsSync(phar)) {
  const response = await fetch(tool.url, { signal: AbortSignal.timeout(60000) })
  if (!response.ok) throw new Error(`PHPUnit download: HTTP ${response.status}`)
  const data = Buffer.from(await response.arrayBuffer())
  if (createHash('sha256').update(data).digest('hex') !== tool.sha256) throw new Error('PHPUnit checksum mismatch')
  writeFileSync(phar, data)
}
if (createHash('sha256').update(readFileSync(phar)).digest('hex') !== tool.sha256) throw new Error('Cached PHPUnit checksum mismatch')
execFileSync('docker', ['run', '--rm', '--network=none', '--entrypoint', 'php',
  '--mount', `type=bind,source=${join(root, 'apps/folderdrop')},target=/app,readonly`,
  '--mount', `type=bind,source=${join(root, 'tests/php')},target=/tests,readonly`,
  '--mount', `type=bind,source=${phar},target=/phpunit.phar,readonly`,
  '--mount', `type=bind,source=${join(root, 'local/test-reports')},target=/reports`,
  nextcloudImage, '/phpunit.phar', '--configuration', '/tests/phpunit.xml',
  '--do-not-record-test-run-history', '--display-phpunit-deprecations', '--display-phpunit-notices', '--log-junit', `/reports/phpunit-${nextcloudVersion}.xml`], { cwd: root, stdio: 'inherit' })
