// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, users, archive, check, request, ocs, occ, dav, mkdir, sharesApi, createDrop, syntheticPhoto } from './lib.mjs';

try {
  const groups = await ocs('cloud/groups');
  if (!groups.groups.includes('foto-team')) await ocs('cloud/groups', { method: 'POST', data: { groupid: 'foto-team' } });
  const existing = (await ocs('cloud/users')).users;
  for (const role of ['archiv', 'leitung1', 'leitung2', 'outsider']) {
    const [userid, password] = users[role];
    check(password, `Password for ${userid} is missing from .env.`);
    if (!existing.includes(userid)) await ocs('cloud/users', { method: 'POST', data: {
      userid, password, displayName: userid, quota: '1 GB', language: 'en',
    } });
    if (role.startsWith('leitung')) {
      const membership = await ocs(`cloud/users/${userid}/groups`);
      if (!membership.groups.includes('foto-team')) await ocs(`cloud/users/${userid}/groups`, {
        method: 'POST', data: { groupid: 'foto-team' },
      });
    }
  }
  occ('config:app:set', 'files_sharing', 'publicUploadEnabled', '--value=yes');
  const folders = [archive, `${archive}/2026`, `${archive}/2026/2026-05-23_Pfingstlager`,
    `${archive}/2026/2026-08-01_Sommerlager`, `${archive}/2026/Gruppenstunden`,
    `${archive}/2027`, `${archive}/2027/Winterlager`, `${archive}/2027/Gruppenstunden`];
  for (const folder of folders) await mkdir(users.archiv, folder);
  const shares = await ocs(sharesApi, { user: users.archiv });
  if (!shares.some(s => s.path === `/${archive}` && Number(s.share_type) === 1 && s.share_with === 'foto-team')) {
    await ocs(sharesApi, { user: users.archiv, method: 'POST', data: {
      path: `/${archive}`, shareType: '1', shareWith: 'foto-team', permissions: '15',
    } });
  }
  for (const [name, folder, color, date] of [
    ['Test-Pfingsten.jpg', '2026-05-23_Pfingstlager', 'forestgreen', '2026:05:23 12:00:00'],
    ['Test-Sommer.jpg', '2026-08-01_Sommerlager', 'goldenrod', '2026:08:01 15:00:00'],
    ['Test-Gruppe.jpg', 'Gruppenstunden', 'steelblue', '2026:11:20 17:00:00'],
  ]) {
    const path = `${archive}/2026/${folder}/${name}`;
    const existing = await dav(users.archiv, path, 'HEAD');
    if (existing.status === 404) {
      const result = await dav(users.archiv, path, 'PUT', syntheticPhoto(color, date), { 'Content-Type': 'image/jpeg', 'If-None-Match': '*' });
      check(result.status === 201, `Test photo ${name}: HTTP ${result.status}`);
    } else check(existing.status === 200, `Test photo ${name}: HTTP ${existing.status}`);
  }
  for (const role of ['archiv', 'leitung1', 'leitung2']) {
    occ('user:setting', users[role][0], 'memories', 'timelinePath', `/${archive}`);
  }
  const albumPath = '/remote.php/dav/photos/archiv/albums/Vereins-Testalbum';
  const album = await request(albumPath, { user: users.archiv, method: 'MKCOL' });
  check([201, 405].includes(album.status), `Testalbum: HTTP ${album.status}`);
  const albumFiles = await request(albumPath, { user: users.archiv, method: 'PROPFIND', headers: { Depth: '1' } });
  check(albumFiles.status === 207, 'Test album is not readable.');
  if ((albumFiles.body.toString().match(/<d:response>/g) || []).length === 1) {
    occ('photos:albums:add', 'archiv', 'Vereins-Testalbum', `${archive}/2026/2026-08-01_Sommerlager/Test-Sommer.jpg`);
  }
  let drop = shares.find(s => s.path === `/${archive}/2026/2026-08-01_Sommerlager` && Number(s.share_type) === 3 && Number(s.permissions) === 4);
  if (!drop) drop = await createDrop(`${archive}/2026/2026-08-01_Sommerlager`, 'Local summer camp test: upload only');
  mkdirSync(join(root, 'local'), { recursive: true });
  writeFileSync(join(root, 'local/demo-links.json'), JSON.stringify({
    uploadUrl: drop.url, expires: drop.expiration, permissions: Number(drop.permissions),
  }, null, 2));
  console.log('Demo ready: archive, foto-team, four test accounts and three synthetic JPEGs.');
  console.log('The local upload link is in local/demo-links.json; passwords are stored only in .env.');
} catch (error) { console.error(error.message); process.exitCode = 1; }
