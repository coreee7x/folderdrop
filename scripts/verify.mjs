// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, base, users, archive, check, request, ocs, dav, davPath, mkdir, sharesApi, createDrop, syntheticPhoto } from './lib.mjs';

// Uses only a newly created acceptance-test folder and its share.
const results = [];
let drop;
const testFolder = `${archive}/2026/Acceptance-${Date.now()}`;
const uploadedName = `Parent-Test-${Date.now()}.jpg`;
async function test(name, fn) {
  try { const detail = await fn(); results.push({ name, status: 'passed', detail }); console.log(`OK: ${name}`); }
  catch (error) { results.push({ name, status: 'failed', detail: error.message }); console.error(`ERROR: ${name}: ${error.message}`); }
}
try {
  await test('Nextcloud is installed and reachable locally', async () => {
    const s = await request('/status.php'); const data = JSON.parse(s.body.toString());
    check(s.status === 200 && data.installed && !data.maintenance && !data.needsDbUpgrade, 'Instance is not ready.');
    return `Nextcloud ${data.versionstring}`;
  });
  for (const role of ['leitung1', 'leitung2']) await test(`${users[role][0]} can read and edit the archive`, async () => {
    const listing = await dav(users[role], archive, 'PROPFIND', undefined, { Depth: '1' });
    check(listing.status === 207, `Archive listing: HTTP ${listing.status}`);
    const path = `${archive}/2026/Test-${role}-${Date.now()}.txt`;
    check((await dav(users[role], path, 'PUT', 'Harmless write test')).status === 201, 'Write failed.');
    check((await dav(users[role], path, 'GET')).body.toString() === 'Harmless write test', 'Downloaded contents differ.');
    const moved = `${path}.moved`;
    check((await dav(users[role], path, 'MOVE', undefined, { Destination: `${base}${davPath(users[role], moved)}`, Overwrite: 'F' })).status === 201, 'Rename or move failed.');
    check((await dav(users[role], moved, 'DELETE')).status === 204, 'Deleting the temporary test file failed.');
  });
  await test('Unauthorized account cannot see the archive', async () => {
    const s = await dav(users.outsider, archive, 'PROPFIND', undefined, { Depth: '1' });
    check([403, 404].includes(s.status), `Unexpected archive access: HTTP ${s.status}`);
  });
  for (const role of ['leitung1', 'leitung2']) await test(`Memories: timeline, EXIF date and preview for ${users[role][0]}`, async () => {
    const r = await request('/index.php/apps/memories/api/days', { user: users[role], headers: { 'OCS-APIRequest': 'true' } });
    check(r.status === 200, `Timeline: HTTP ${r.status}`);
    const days = JSON.parse(r.body.toString());
    check(days.every((day, i) => i === 0 || days[i - 1].dayid >= day.dayid), 'Timeline is not chronological.');
    const photos = days.flatMap(day => day.detail || []);
    for (const [name, date] of [['Test-Pfingsten.jpg', '2026-05-23'], ['Test-Sommer.jpg', '2026-08-01'], ['Test-Gruppe.jpg', '2026-11-20']]) {
      const photo = photos.find(p => p.basename === name);
      check(photo && new Date(photo.epoch * 1000).toISOString().slice(0, 10) === date, `${name}: Capture date is missing or incorrect.`);
      const preview = await request(`/index.php/apps/memories/api/image/preview/${photo.fileid}?x=256&y=256&a=1`, { user: users[role], headers: { 'OCS-APIRequest': 'true' } });
      check(preview.status === 200 && preview.headers.get('content-type')?.startsWith('image/') && preview.body.length > 100, `Preview ${name}: HTTP ${preview.status}`);
    }
    return 'Three expected capture dates, descending day order and three image previews';
  });
  await test('Test album contains an image and remains private without an album share', async () => {
    const path = '/remote.php/dav/photos/archiv/albums/Vereins-Testalbum';
    const r = await request(path, { user: users.archiv, method: 'PROPFIND', headers: { Depth: '1' } });
    check(r.status === 207 && (r.body.toString().match(/<d:response>/g) || []).length >= 2, 'Album is empty or unreadable.');
    for (const role of ['leitung1', 'outsider']) {
      const forbidden = await request(path, { user: users[role], method: 'PROPFIND', headers: { Depth: '1' } });
      check([403, 404].includes(forbidden.status), `Album is visible without a share: ${role}, HTTP ${forbidden.status}`);
    }
  });
  await mkdir(users.archiv, testFolder);
  const original = syntheticPhoto('purple', '2026:12:01 10:00:00');
  const uploadPath = `${testFolder}/same-name.jpg`;
  check((await dav(users.archiv, uploadPath, 'PUT', original)).status === 201, 'Original test image is missing.');
  await test('Memories image editing: saving a JPEG copy preserves the original', async () => {
    const prop = await dav(users.leitung1, uploadPath, 'PROPFIND', '<d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop><oc:fileid/></d:prop></d:propfind>', { Depth: '0', 'Content-Type': 'application/xml' });
    const id = prop.body.toString().match(/<oc:fileid>(\d+)<\/oc:fileid>/)?.[1];
    check(id, 'File ID for image editing is missing.');
    const edited = await request(`/index.php/apps/memories/api/image/edit/${id}`, {
      user: users.leitung1, method: 'PUT', headers: { 'OCS-APIRequest': 'true', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Edited.jpg', extension: 'jpg', edits: [], quality: 20, copy: true }),
    });
    check(edited.status === 200, `Image editing: HTTP ${edited.status}`);
    const copy = await dav(users.leitung1, `${testFolder}/Edited.jpg`);
    check(copy.status === 200 && copy.headers.get('content-type')?.startsWith('image/jpeg') && !copy.body.equals(original), 'Re-encoded JPEG copy is missing.');
    check((await dav(users.archiv, uploadPath)).body.equals(original), 'Original changed after editing a copy.');
    return 'JPEG re-encoded at quality 20 with copy=true; original bytes preserved. Replacement was not tested.';
  });
  drop = await createDrop(testFolder, 'Automated acceptance test (link will be revoked)');
  const publicUser = [drop.token, ''];
  const publicRoot = `/public.php/dav/files/${encodeURIComponent(drop.token)}/`;
  await test('File drop: anonymous upload reaches the correct folder', async () => {
    const response = await request(`${publicRoot}${uploadedName}`, { user: publicUser, method: 'PUT', body: original, headers: { 'X-Requested-With': 'XMLHttpRequest' } });
    check(response.status === 201, `Upload: HTTP ${response.status}`);
    const saved = await dav(users.archiv, `${testFolder}/${uploadedName}`);
    check(saved.status === 200 && saved.body.equals(original), 'Uploaded contents in the destination folder differ.');
  });
  await test('Anonymous upload appears automatically in Memories for a team member', async () => {
    const r = await request('/index.php/apps/memories/api/days', { user: users.leitung1, headers: { 'OCS-APIRequest': 'true' } });
    check(r.status === 200, `Timeline: HTTP ${r.status}`);
    const photos = JSON.parse(r.body.toString()).flatMap(day => day.detail || []);
    check(photos.some(p => p.basename === uploadedName), 'Upload was not indexed automatically.');
  });
  for (const [name, method, path] of [
    ['list', 'PROPFIND', publicRoot], ['view or download', 'GET', `${publicRoot}same-name.jpg`],
    ['delete', 'DELETE', `${publicRoot}same-name.jpg`],
  ]) await test(`File drop: cannot ${name} existing photos`, async () => {
    const s = await request(path, { user: publicUser, method, headers: { Depth: '1', 'X-Requested-With': 'XMLHttpRequest' } });
    check([401, 403, 404, 405].includes(s.status), `Access was not blocked: HTTP ${s.status}`);
    return `HTTP ${s.status}`;
  });
  await test('File drop: same-name upload preserves the original', async () => {
    const response = await request(`${publicRoot}same-name.jpg`, { user: publicUser, method: 'PUT', body: syntheticPhoto('orange', '2026:12:01 11:00:00'), headers: { 'X-Requested-With': 'XMLHttpRequest' } });
    const saved = await dav(users.archiv, uploadPath);
    check(saved.status === 200 && saved.body.equals(original), 'Original was changed!');
    check([201, 403, 409, 412].includes(response.status), `Unexpected conflict response: HTTP ${response.status}`);
    return `HTTP ${response.status}; Original bytes preserved`;
  });
  await ocs(`${sharesApi}/${drop.id}`, { user: users.archiv, method: 'DELETE' });
  await test('Revoked file drop rejects uploads', async () => {
    const s = await request(`${publicRoot}after-revocation.jpg`, { user: publicUser, method: 'PUT', body: original, headers: { 'X-Requested-With': 'XMLHttpRequest' } });
    check([401, 403, 404].includes(s.status), `Upload after revocation: HTTP ${s.status}`);
    check((await dav(users.archiv, `${testFolder}/after-revocation.jpg`, 'HEAD')).status === 404, 'File exists after revocation.');
  });
  drop = undefined;
} catch (error) { results.push({ name: 'Test setup', status: 'failed', detail: error.message }); console.error(error.message); }
finally {
  if (drop) await ocs(`${sharesApi}/${drop.id}`, { user: users.archiv, method: 'DELETE' }).catch(() => {});
  // Test images remain in the acceptance folder for visual inspection.
  mkdirSync(join(root, 'local'), { recursive: true });
  writeFileSync(join(root, 'local/verification.json'), JSON.stringify({ testedAt: new Date().toISOString(), testFolder, results }, null, 2));
  if (results.some(r => r.status === 'failed')) process.exitCode = 1;
}
