// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, users, check, request, dav, mkdir, ocs, sharesApi, docker, base } from './lib.mjs';

// Synthetic fixture only; all anonymous links are revoked in finally.
const fixture = `FolderDrop-Native-${Date.now()}`;
const results = [], ids = new Set();
const attributes = enabled => JSON.stringify([{ scope: 'folderdrop', key: 'enabled', value: enabled }]);
let share;
async function mode(id, enabled, user = users.archiv) {
  return request(`/ocs/v2.php/apps/folderdrop/api/v1/shares/${id}?format=json`, {
    user, method: 'PUT', headers: { 'OCS-APIRequest': 'true', 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled }),
  });
}
async function withReceivedShare(group, run) {
  check(process.env.FOLDERDROP_COMPOSE_PROJECT?.startsWith('folderdrop-ci-'), 'Recipient fixtures require an isolated CI project');
  const groupId = `folderdrop-${Date.now()}`;
  let internal;
  const links = [];
  try {
    if (group) {
      await ocs('cloud/groups', { method: 'POST', data: { groupid: groupId } });
      await ocs(`cloud/users/${users.outsider[0]}/groups`, { method: 'POST', data: { groupid: groupId } });
    }
    internal = await ocs(sharesApi, { user: users.archiv, method: 'POST', data: {
      path: '/' + fixture, shareType: group ? '1' : '0', shareWith: group ? groupId : users.outsider[0], permissions: '21',
    } });
    const createLink = async (extra = {}) => {
      const link = await ocs(sharesApi, { user: users.outsider, method: 'POST', data: {
        path: '/' + fixture, shareType: '3', permissions: '4', ...extra,
      } });
      links.push(link);
      return link;
    };
    await run({ internal, createLink, groupId });
  } finally {
    for (const link of links) await request(`/ocs/v2.php/${sharesApi}/${link.id}?format=json`, { user: users.outsider, method: 'DELETE', headers: { 'OCS-APIRequest': 'true' } });
    if (internal) await ocs(`${sharesApi}/${internal.id}`, { user: users.archiv, method: 'DELETE' });
    if (group) await ocs(`cloud/groups/${groupId}`, { method: 'DELETE' });
  }
}
const page = s => `/index.php/s/${s.token}`;
async function getShare(id) {
  const data = await ocs(`${sharesApi}/${id}`, { user: users.archiv });
  return Array.isArray(data) ? data[0] : data;
}
const folders = (s, path = '') => `/index.php/apps/folderdrop/s/${s.token}/folders?path=${encodeURIComponent(path)}`;
const publicDav = (s, path = '') => `/public.php/dav/files/${s.token}/${path.split('/').map(encodeURIComponent).join('/')}`;
async function view(s, path = '', headers = {}) {
  const r = await request(folders(s, path), { headers });
  check(r.status === 200, `Folder listing HTTP ${r.status}: ${r.body.toString().slice(0, 100)}`);
  return JSON.parse(r.body.toString());
}
async function test(name, fn) {
  try { await fn(); results.push({ name, status: 'passed' }); console.log(`OK: ${name}`); }
  catch (error) { results.push({ name, status: 'failed', detail: error.message }); console.error(`ERROR: ${name}: ${error.message}`); }
}
async function create(extra = {}) {
  const s = await ocs(sharesApi, { user: users.archiv, method: 'POST', data: {
    path: '/' + fixture, shareType: '3', permissions: '1', ...extra,
  } }); ids.add(s.id); return s;
}
const cookies = new Map();
function remember(headers) {
  for (const cookie of headers.getSetCookie()) { const pair = cookie.split(';')[0], at = pair.indexOf('='); cookies.set(pair.slice(0, at), pair.slice(at + 1)); }
}
const cookieHeader = () => [...cookies].map(([key, value]) => `${key}=${value}`).join('; ');
async function restartTestApp() {
  check(process.env.FOLDERDROP_COMPOSE_PROJECT?.startsWith('folderdrop-ci-'), 'Worker restart requires the isolated CI project');
  docker(['restart', 'app']);
  docker(['up', '-d', '--wait', '--wait-timeout', '180', 'app']);
  for (let attempt = 0; attempt < 30; attempt++) {
    try { if ((await request('/status.php')).status === 200) return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Test HTTP port did not become ready after the worker restart');
}
async function sessionRequest(path, options = {}) {
  const r = await request(path, { ...options, headers: { Cookie: cookieHeader(), ...options.headers } }); remember(r.headers); return r;
}
try {
  for (const path of [fixture, `${fixture}/2026`, `${fixture}/2026/SummerCamp`, `${fixture}/Café & Friends`, `${fixture}/.Hidden`]) await mkdir(users.archiv, path);
  await dav(users.archiv, `${fixture}/2026/SummerCamp/private-photo.jpg`, 'PUT', Buffer.from('PRIVATE SYNTHETIC PHOTO'));
  share = await create();
  await test('Enable the mode: same native link, CREATE only, no extra links', async () => {
    const before = await ocs(`${sharesApi}?path=${encodeURIComponent('/' + fixture)}&reshares=true`, { user: users.archiv });
    const r = await mode(share.id, true); check(r.status === 200, `Mode HTTP ${r.status}: ${r.body}`);
    const after = await getShare(share.id);
    check(Number(after.permissions) === 4 && after.token === share.token, 'Incorrect permissions or token');
    const list = await ocs(`${sharesApi}?path=${encodeURIComponent('/' + fixture)}&reshares=true`, { user: users.archiv });
    check(list.length === before.length, 'An extra share was created');
  });
  await test('The normal /s/ link renders folder selection', async () => {
    const r = await request(page(share)); check(r.status === 200 && r.body.toString().includes('id="folderdrop-public"'), `Page HTTP ${r.status}`);
    check(r.body.toString().includes('Select files') && r.body.toString().includes('Choose a folder and upload your files there.'), 'The public picker is not in English');
    check(!r.body.toString().includes('private-photo.jpg'), 'File name was exposed');
  });
  await test('Public pages and folder errors follow English and German language selection', async () => {
    for (const [language, label, error] of [['en', 'Select files', 'Folder unavailable.'], ['de', 'Dateien auswählen', 'Ordner nicht verfügbar.']]) {
      const headers = { 'Accept-Language': language };
      const html = await request(page(share) + '?forceLanguage=' + language, { headers });
      check(html.status === 200 && html.body.toString().includes(label), `Public ${language} translation missing`);
      const invalid = await request(folders(share, '..') + '&forceLanguage=' + language, { headers });
      check(invalid.status === 404 && JSON.parse(invalid.body.toString()).message === error, `Folder API ${language} translation missing`);
    }
  });
  await test('Folder names are visible; files and hidden folders are omitted', async () => {
    const data = await view(share); check(data.folders.length === 2, JSON.stringify(data));
    const nested = await view(share, '2026/SummerCamp'); check(nested.folders.length === 0, 'Files were listed');
    check(Object.keys(data).sort().join() === 'folders,path', 'Unexpected metadata');
    check((await request(folders(share))).headers.get('cache-control')?.includes('no-store'), 'Caching is enabled');
  });
  await test('Folder names with umlauts and special characters', async () => { await view(share, 'Café & Friends'); });
  await test('Traversal and file destinations are rejected', async () => {
    for (const path of ['..', '../..', '2026/../', '/2026', '2026//SummerCamp', '2026\\SummerCamp', '.Hidden', '2026/SummerCamp/private-photo.jpg']) {
      check((await request(folders(share, path))).status === 404, `Path was accepted: ${path}`);
    }
  });
  await test('Upload reaches the selected subfolder with the correct contents', async () => {
    const r = await request(publicDav(share, '2026/SummerCamp/new.jpg'), { method: 'PUT', body: 'NEW SYNTHETIC PHOTO', headers: { 'X-Requested-With': 'XMLHttpRequest', 'If-None-Match': '*' } });
    check(r.status === 201, `Upload HTTP ${r.status}: ${r.body}`);
    check((await dav(users.archiv, `${fixture}/2026/SummerCamp/new.jpg`)).body.toString() === 'NEW SYNTHETIC PHOTO', 'Incorrect upload destination');
  });
  await test('Upload to the root folder', async () => {
    check((await request(publicDav(share, 'in-root-folder.txt'), { method: 'PUT', body: 'fixture' })).status === 201, 'Root upload failed');
  });
  await test('DAV GET, HEAD, PROPFIND and DELETE do not expose files', async () => {
    for (const method of ['GET', 'HEAD', 'DELETE']) {
      const r = await request(publicDav(share, '2026/SummerCamp/private-photo.jpg'), { method }); check(r.status >= 400, `${method} HTTP ${r.status}`);
    }
    const r = await request(publicDav(share), { method: 'PROPFIND', headers: { Depth: 'infinity' } }); check(r.status >= 400 && !r.body.toString().includes('private-photo.jpg'), `PROPFIND HTTP ${r.status}`);
  });
  await test('Native download route is blocked', async () => {
    const r = await request(page(share) + '/download?path=%2F2026%2FSummerCamp&files=private-photo.jpg'); check(r.status >= 400, `Download HTTP ${r.status}`);
  });
  await test('Native public preview route is blocked', async () => {
    const r = await request(page(share) + '/preview?path=%2F2026%2FSummerCamp%2Fprivate-photo.jpg&x=100&y=100');
    check(r.status >= 400, `Preview HTTP ${r.status}`);
  });
  await test('A name collision preserves the existing file', async () => {
    const r = await request(publicDav(share, '2026/SummerCamp/private-photo.jpg'), { method: 'PUT', body: 'REPLACEMENT', headers: { 'If-None-Match': '*' } });
    check([201, 412, 403].includes(r.status), `Collision HTTP ${r.status}`);
    check((await dav(users.archiv, `${fixture}/2026/SummerCamp/private-photo.jpg`)).body.toString() === 'PRIVATE SYNTHETIC PHOTO', 'Original was overwritten');
  });
  await test('Native permission escalation is rejected before saving', async () => {
    const r = await request(`/ocs/v2.php/${sharesApi}/${share.id}?format=json`, { user: users.archiv, method: 'PUT', headers: { 'OCS-APIRequest': 'true', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ permissions: '5' }).toString() });
    check(r.status === 400, `Permission update HTTP ${r.status}`);
    check(Number((await getShare(share.id)).permissions) === 4, 'READ permission was persisted');
  });
  await test('Other users and anonymous guests cannot manage the mode', async () => {
    check((await mode(share.id, false, users.outsider)).status === 403, 'Another user was granted access');
    check((await mode(share.id, false, null)).status === 401, 'Anonymous management was accepted');
  });
  await test('New folders appear without creating a new share', async () => {
    await mkdir(users.archiv, `${fixture}/New`); check((await view(share)).folders.some(f => f.name === 'New'), 'New folder is missing');
  });
  await test('Disabling preserves CREATE and removes folder selection', async () => {
    check((await mode(share.id, false)).status === 200, 'Disabling failed');
    check((await request(folders(share))).status === 404, 'Folder selection is still available');
    check(Number((await getShare(share.id)).permissions) === 4, 'Unexpected READ permissions');
    const r = await request(page(share)); check(r.status === 200 && !r.body.toString().includes('id="folderdrop-public"'), 'Native file drop is missing');
    check((await mode(share.id, true)).status === 200, 'Re-enabling failed');
  });
  await test('Direct creation with the attribute enforces CREATE', async () => {
    const s = await create({ permissions: '15', attributes: attributes(true) }); check(Number(s.permissions) === 4, 'Creation granted READ permissions');
    await ocs(`${sharesApi}/${s.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(s.id);
  });
  await test('Normal shares keep their standard permissions', async () => {
    const s = await create();
    await ocs(`${sharesApi}/${s.id}`, { user: users.archiv, method: 'PUT', data: { permissions: '5' } });
    check((Number((await getShare(s.id)).permissions) & 15) === 5, 'Standard share was changed');
    check((await request(folders(s))).status === 404, 'Folder endpoint is active for a standard share');
    await ocs(`${sharesApi}/${s.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(s.id);
  });
  await test('Changing the mode preserves the password and expiration', async () => {
    const expiry = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const s = await create({ password: 'synthetic-mode-password-19', expireDate: expiry });
    const before = await getShare(s.id);
    check((await mode(s.id, true)).status === 200, 'Mode update failed');
    const after = await getShare(s.id);
    check(after.expiration === before.expiration && !!after.password, 'Password or expiration was changed');
    const r = await request(publicDav(s, 'password-retained.txt'), { user: [s.token, 'synthetic-mode-password-19'], method: 'PUT', body: 'fixture' });
    check(r.status === 201, `Existing password is no longer valid: ${r.status}`);
    await ocs(`${sharesApi}/${s.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(s.id);
  });
  await test('Expired shares block folder listing and upload', async () => {
    const s = await create({ permissions: '4', attributes: attributes(true) });
    // Simulate time passing for this synthetic share only; do not change the server clock.
    check(/^\d+$/.test(s.id), 'Invalid share ID');
    docker(['exec', '-T', '-u', 'www-data', 'app', 'php', '-r',
      'require "/var/www/html/lib/base.php"; $db=\\OCP\\Server::get(\\OCP\\IDBConnection::class); $share=\\OCP\\Server::get(\\OCP\\Share\\IManager::class)->getShareById("ocinternal:".$argv[1]); if (!str_starts_with($share->getNode()->getName(), "FolderDrop-Native-")) {exit(1);} $q=$db->getQueryBuilder(); $q->update("share")->set("expiration", $q->createNamedParameter("2000-01-01 00:00:00"))->where($q->expr()->eq("id", $q->createNamedParameter((int)$argv[1])))->executeStatement();', s.id]);
    check((await request(folders(s))).status === 404, 'Expired folders are still visible');
    check((await request(publicDav(s, 'expired.txt'), { method: 'PUT', body: 'fixture' })).status >= 400, 'Expired share still allows uploads');
    ids.delete(s.id); // Native getShareByToken deletes expired shares.
  });
  await test('Native password authentication protects folder listing and DAV', async () => {
    await ocs(`${sharesApi}/${share.id}`, { user: users.archiv, method: 'PUT', data: { password: 'synthetic-only-password-17' } });
    const r = await sessionRequest(page(share)); check(r.status === 303 || r.status === 302, `Password redirect HTTP ${r.status}`);
    check((await request(folders(share))).status === 404, 'Folders are visible without a password');
    check((await request(publicDav(share, 'without-password.txt'), { method: 'PUT', body: 'fixture' })).status >= 400, 'Upload is allowed without a password');
    const auth = await sessionRequest(r.headers.get('location').replace(base, '').replace('http://localhost:8080', ''));
    const html = auth.body.toString(); const csrf = html.match(/data-requesttoken="([^"]+)"/)?.[1]; check(csrf, 'CSRF token is missing');
    const action = html.match(/<form[^>]+action="([^"]+)"/)?.[1] || r.headers.get('location');
    const loggedIn = await sessionRequest(action.replaceAll('&amp;', '&').replace(base, '').replace('http://localhost:8080', ''), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ password: 'synthetic-only-password-17', requesttoken: csrf }).toString() });
    check([302, 303].includes(loggedIn.status), `Password authentication HTTP ${loggedIn.status}`);
    const listing = await sessionRequest(folders(share));
    check(listing.status === 200, `Folder listing after authentication: HTTP ${listing.status}`);
    const upload = await sessionRequest(publicDav(share, 'with-password.txt'), { method: 'PUT', headers: { 'X-Requested-With': 'XMLHttpRequest' }, body: 'AUTHENTICATED FIXTURE' }); check(upload.status === 201, `Authenticated upload HTTP ${upload.status}`);
  });
  await test('A password change revokes an existing session', async () => {
    await ocs(`${sharesApi}/${share.id}`, { user: users.archiv, method: 'PUT', data: { password: 'synthetic-replacement-password-23' } });
    const listing = await sessionRequest(folders(share));
    check(listing.status === 404, `Old password session: HTTP ${listing.status}`);
    check((await sessionRequest(publicDav(share, 'old-session.txt'), { method: 'PUT', body: 'fixture' })).status >= 400, 'Old DAV session is still valid');
    await ocs(`${sharesApi}/${share.id}`, { user: users.archiv, method: 'PUT', data: { password: '' } });
  });
  await test('Legacy portal UI and management API are removed', async () => {
    check((await request('/index.php/apps/folderdrop/')).status === 404, 'Legacy UI is still available');
    check((await request('/ocs/v2.php/apps/folderdrop/api/v1/portals?format=json', { user: users.archiv, headers: { 'OCS-APIRequest': 'true' } })).status === 404, 'Legacy API is still available');
    const proof = docker(['exec', '-T', '-u', 'www-data', 'app', 'php', '-r', 'require "/var/www/html/lib/base.php"; echo \\OCP\\Server::get(\\OCP\\IDBConnection::class)->tableExists("folderdrop_portals") ? "present" : "removed";'], { encoding: 'utf8' }); check(proof.trim() === 'removed', 'Legacy database table remains');
  });
  if (process.env.FOLDERDROP_COMPOSE_PROJECT?.startsWith('folderdrop-ci-')) {
    await test('Files and internal user shares cannot enable folder selection', async () => {
      const file = await ocs(sharesApi, { user: users.archiv, method: 'POST', data: { path: `/${fixture}/2026/SummerCamp/private-photo.jpg`, shareType: '3', permissions: '1' } });
      ids.add(file.id);
      check((await mode(file.id, true)).status === 400, 'A file share enabled folder selection');
      await ocs(`${sharesApi}/${file.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(file.id);
      const internal = await ocs(sharesApi, { user: users.archiv, method: 'POST', data: { path: '/' + fixture, shareType: '0', shareWith: users.outsider[0], permissions: '31' } });
      ids.add(internal.id);
      try {
        check((await mode(internal.id, true)).status === 400, 'An internal share enabled a public-link-only mode');
      } finally {
        await ocs(`${sharesApi}/${internal.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(internal.id);
      }
    });
    await test('Authorized user-share recipients can enable their own CREATE-only public link', async () => {
      await withReceivedShare(false, async ({ createLink }) => {
        const link = await createLink();
        check((await mode(link.id, true, users.outsider)).status === 200, 'Recipient could not enable folder selection');
        check((await view(link)).folders.some(folder => folder.name === '2026'), 'Recipient folder structure is missing');
        check((await mode(link.id, false)).status === 403, 'Original owner managed a different link creator\'s mode');
        const updated = await ocs(`${sharesApi}/${link.id}`, { user: users.outsider });
        check(Number((Array.isArray(updated) ? updated[0] : updated).permissions) === 4, 'Recipient link gained extra permissions');
      });
    });
    await test('Group-share recipients can select subfolders and upload without exposing existing files', async () => {
      await withReceivedShare(true, async ({ createLink }) => {
        const link = await createLink();
        check((await mode(link.id, true, users.outsider)).status === 200, 'Group recipient could not enable folder selection');
        const listing = await view(link, '2026/SummerCamp');
        check(listing.folders.every(folder => !folder.name.includes('private-photo')), 'A received share exposed a file');
        const bytes = 'SYNTHETIC GROUP RECIPIENT UPLOAD';
        const uploaded = await request(publicDav(link, '2026/SummerCamp/group-recipient.txt'), { method: 'PUT', body: bytes, headers: { 'If-None-Match': '*' } });
        check(uploaded.status === 201, `Group recipient upload HTTP ${uploaded.status}`);
        check((await dav(users.archiv, `${fixture}/2026/SummerCamp/group-recipient.txt`)).body.toString() === bytes, 'Group upload reached the wrong destination');
        check((await request(publicDav(link, '2026/SummerCamp/private-photo.jpg'))).status >= 400, 'A received link downloaded an existing file');
        const nestedLink = await createLink({ path: `/${fixture}/2026` });
        check((await mode(nestedLink.id, true, users.outsider)).status === 200, 'A received subfolder could not enable folder selection');
        check((await view(nestedLink)).folders.some(folder => folder.name === 'SummerCamp'), 'Received subfolder mount was not resolved');
      });
    });
    await test('Removing group membership revokes folder listing and native uploads', async () => {
      await withReceivedShare(true, async ({ createLink, groupId }) => {
        const link = await createLink();
        check((await mode(link.id, true, users.outsider)).status === 200, 'Group link activation failed');
        await ocs(`cloud/users/${users.outsider[0]}/groups`, { method: 'DELETE', data: { groupid: groupId } });
        check((await request(folders(link))).status === 404, 'Removed group member still exposes folder names');
        check((await request(publicDav(link, 'after-group-removal.txt'), { method: 'PUT', body: 'must be denied' })).status >= 400, 'Removed group member still accepts uploads');
      });
    });
    await test('Removing upload rights from a group share prevents folder selection and uploads', async () => {
      await withReceivedShare(true, async ({ internal, createLink }) => {
        const link = await createLink();
        check((await mode(link.id, true, users.outsider)).status === 200, 'Group link activation failed');
        await ocs(`${sharesApi}/${internal.id}`, { user: users.archiv, method: 'PUT', data: { permissions: '17' } });
        check((await request(folders(link))).status === 404, 'A read/share-only grant exposes upload folders');
        check((await request(publicDav(link, 'after-upload-revocation.txt'), { method: 'PUT', body: 'must be denied' })).status >= 400, 'A read/share-only grant accepts uploads');
        check((await mode(link.id, true, users.outsider)).status >= 400, 'Missing upload permission could be re-enabled');
      });
    });
    await test('Direct creation with the mode attribute supports authorized group recipients', async () => {
      await withReceivedShare(true, async ({ createLink }) => {
        const link = await createLink({ attributes: attributes(true) });
        check(Number(link.permissions) === 4, 'Direct recipient link has broader permissions');
        check((await request(folders(link))).status === 200, 'Direct recipient creation did not activate folder selection');
      });
    });
    await test('Removing reshare rights prevents folder selection', async () => {
      await withReceivedShare(true, async ({ internal, createLink }) => {
        const link = await createLink();
        check((await mode(link.id, true, users.outsider)).status === 200, 'Group link activation failed');
        await ocs(`${sharesApi}/${internal.id}`, { user: users.archiv, method: 'PUT', data: { permissions: '5' } });
        check((await request(folders(link))).status === 404, 'A grant without reshare rights exposes folder names');
        check((await mode(link.id, true, users.outsider)).status >= 400, 'Missing reshare permission could be re-enabled');
      });
    });
    await test('Populated legacy migration revokes only matching recorded links and preserves file bytes', async () => {
      const output = docker(['exec', '-T', '-u', 'www-data', 'app', 'php', '/opt/folderdrop-tests/legacy-upgrade.php'], { encoding: 'utf8' });
      const proof = JSON.parse(output.trim());
      check(Object.values(proof).every(value => value === true), 'Legacy upgrade fixture failed');
    });
    await test('Disabling and re-enabling the app preserves native CREATE-only links', async () => {
      docker(['exec', '-T', '-u', 'www-data', 'app', 'php', 'occ', 'app:disable', 'folderdrop']);
      // CLI and Apache have separate APCu caches in the official test image.
      await restartTestApp();
      try {
        const disabled = await request(folders(share));
        check(disabled.status === 404, `Disabled app folder API: HTTP ${disabled.status}, ${disabled.headers.get('content-type')}`);
        const html = await request(page(share));
        check(html.status === 200 && !html.body.toString().includes('id="folderdrop-public"'), `Native file drop did not replace the picker: HTTP ${html.status}`);
        check(Number((await getShare(share.id)).permissions) === 4, 'Disabling changed native permissions');
        check((await request(publicDav(share, 'while-disabled.txt'), { method: 'PUT', body: 'SYNTHETIC DISABLED-APP FIXTURE' })).status === 201, 'Native upload stopped working');
        check((await request(publicDav(share, '2026/SummerCamp/private-photo.jpg'))).status >= 400, 'Disabled app exposed a file');
      } finally {
        docker(['exec', '-T', '-u', 'www-data', 'app', 'php', 'occ', 'app:enable', 'folderdrop']);
        await restartTestApp();
      }
      check((await request(folders(share))).status === 200, 'Re-enabled app did not restore folder selection');
    });
  }
  if (process.argv.includes('--browser')) {
    const marker = join(root, 'local', 'app-browser-continue'); if (existsSync(marker)) unlinkSync(marker);
    writeFileSync(join(root, 'local', 'app-browser-fixture.json'), JSON.stringify({ fixture, shareId: share.id, url: base + page(share), token: share.token }, null, 2));
    console.log('BROWSER_FIXTURE_READY');
    const until = Date.now() + 8 * 60000;
    while (!existsSync(marker) && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 1000));
    if (existsSync(marker)) unlinkSync(marker);
  }
  await test('Deleting the native share revokes folder listing and upload', async () => {
    await ocs(`${sharesApi}/${share.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(share.id);
    const listing = await request(folders(share));
    check(listing.status === 404, `Folder listing after revocation: HTTP ${listing.status}`);
    check((await request(publicDav(share, 'after-revocation.txt'), { method: 'PUT', body: 'fixture' })).status >= 400, 'Upload remains possible after revocation');
  });
} finally {
  for (const id of ids) { try { await ocs(`${sharesApi}/${id}`, { user: users.archiv, method: 'DELETE' }); } catch (e) { console.error('Cleanup share:', e.message); } }
  await dav(users.archiv, fixture, 'DELETE');
  mkdirSync(join(root, 'local'), { recursive: true });
  writeFileSync(process.env.FOLDERDROP_RESULTS_FILE || join(root, 'local', 'app-test-results.json'), JSON.stringify({ at: new Date().toISOString(), nextcloudVersion: process.env.FOLDERDROP_NEXTCLOUD_VERSION, fixture, results }, null, 2));
}
const failed = results.filter(r => r.status !== 'passed'); console.log(`${results.length - failed.length}/${results.length} app checks passed.`); if (failed.length) process.exitCode = 1;
