// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, users, check, docker, ocs, mkdir, dav, sharesApi, base } from './lib.mjs'

check(/^folderdrop-ci-\d+$/.test(process.env.FOLDERDROP_COMPOSE_PROJECT ?? ''), 'Review fixtures require the isolated CI project')
docker(['exec', '-T', 'app', 'php', '-r', "exit(getenv('FOLDERDROP_ISOLATED_TEST') === '1' ? 0 : 1);"])
const fixture = `FolderDrop-Review-${Date.now()}`
for (const path of [fixture, `${fixture}/2026`, `${fixture}/2026/SummerCamp`, `${fixture}/Café & Friends`]) await mkdir(users.archiv, path)
await dav(users.archiv, `${fixture}/2026/SummerCamp/private-existing.txt`, 'PUT', 'PRIVATE SYNTHETIC REVIEW FIXTURE')
await ocs('cloud/users/archiv', { method: 'PUT', data: { key: 'quota', value: '128 MB' } })
const attributes = JSON.stringify([{ scope: 'folderdrop', key: 'enabled', value: true }])
const create = data => ocs(sharesApi, { user: users.archiv, method: 'POST', data: { path: '/' + fixture, shareType: '3', permissions: '4', attributes, expireDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), ...data } })
const publicShare = await create({ label: 'FolderDrop review' })
const protectedPassword = 'synthetic-browser-password-32'
const protectedShare = await create({ label: 'FolderDrop password review', password: protectedPassword })
const port = new URL(base).port
const guest = `http://folderdrop-guest.localhost:${port}`
writeFileSync(join(root, 'local/review-context.json'), JSON.stringify({
  project: process.env.FOLDERDROP_COMPOSE_PROJECT,
  nextcloudVersion: process.env.FOLDERDROP_NEXTCLOUD_VERSION,
  environmentFile: process.env.FOLDERDROP_ENV_FILE,
  composeFile: process.env.FOLDERDROP_COMPOSE_FILE,
  port, fixture, shareId: publicShare.id, protectedShareId: protectedShare.id,
  ownerUrl: `http://folderdrop-test.localhost:${port}/index.php/apps/files/`,
  publicUrl: guest + '/index.php/s/' + publicShare.token,
  protectedUrl: guest + '/index.php/s/' + protectedShare.token,
  protectedPassword,
}, null, 2))
writeFileSync(join(root, 'local/review-upload.txt'), 'SYNTHETIC ENGLISH AND GERMAN UPLOAD VERIFICATION\n')
console.log('Synthetic review fixtures prepared; URLs and local context are in ignored local/review-context.json.')
