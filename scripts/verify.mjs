import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, base, users, archive, check, request, ocs, dav, davPath, mkdir, sharesApi, createDrop, syntheticPhoto } from './lib.mjs';

// Testet ausschliesslich einen neu angelegten Abnahmeordner und dessen Freigabe.
const results = [];
let drop;
const testFolder = `${archive}/2026/Abnahme-${Date.now()}`;
const uploadedName = `Eltern-Test-${Date.now()}.jpg`;
async function test(name, fn) {
  try { const detail = await fn(); results.push({ name, status: 'bestanden', detail }); console.log(`OK: ${name}`); }
  catch (error) { results.push({ name, status: 'fehlgeschlagen', detail: error.message }); console.error(`FEHLER: ${name}: ${error.message}`); }
}
try {
  await test('Nextcloud installiert und lokal erreichbar', async () => {
    const s = await request('/status.php'); const data = JSON.parse(s.body.toString());
    check(s.status === 200 && data.installed && !data.maintenance && !data.needsDbUpgrade, 'Status nicht betriebsbereit.');
    return `Nextcloud ${data.versionstring}`;
  });
  for (const role of ['leitung1', 'leitung2']) await test(`${users[role][0]} kann Archiv lesen und bearbeiten`, async () => {
    const listing = await dav(users[role], archive, 'PROPFIND', undefined, { Depth: '1' });
    check(listing.status === 207, `Archivauflistung: HTTP ${listing.status}`);
    const path = `${archive}/2026/Test-${role}-${Date.now()}.txt`;
    check((await dav(users[role], path, 'PUT', 'Unverfaenglicher Schreibtest')).status === 201, 'Schreiben fehlgeschlagen.');
    check((await dav(users[role], path, 'GET')).body.toString() === 'Unverfaenglicher Schreibtest', 'Download weicht ab.');
    const moved = `${path}.verschoben`;
    check((await dav(users[role], path, 'MOVE', undefined, { Destination: `${base}${davPath(users[role], moved)}`, Overwrite: 'F' })).status === 201, 'Umbenennen/Verschieben fehlgeschlagen.');
    check((await dav(users[role], moved, 'DELETE')).status === 204, 'Loeschen der eigenen Testdatei fehlgeschlagen.');
  });
  await test('Unberechtigtes Konto sieht kein Archiv', async () => {
    const s = await dav(users.outsider, archive, 'PROPFIND', undefined, { Depth: '1' });
    check([403, 404].includes(s.status), `Unerwarteter Archivzugriff: HTTP ${s.status}`);
  });
  for (const role of ['leitung1', 'leitung2']) await test(`Memories: Zeitleiste, EXIF-Datum und Vorschau fuer ${users[role][0]}`, async () => {
    const r = await request('/index.php/apps/memories/api/days', { user: users[role], headers: { 'OCS-APIRequest': 'true' } });
    check(r.status === 200, `Zeitleiste: HTTP ${r.status}`);
    const days = JSON.parse(r.body.toString());
    check(days.every((day, i) => i === 0 || days[i - 1].dayid >= day.dayid), 'Zeitleiste nicht chronologisch.');
    const photos = days.flatMap(day => day.detail || []);
    for (const [name, date] of [['Test-Pfingsten.jpg', '2026-05-23'], ['Test-Sommer.jpg', '2026-08-01'], ['Test-Gruppe.jpg', '2026-11-20']]) {
      const photo = photos.find(p => p.basename === name);
      check(photo && new Date(photo.epoch * 1000).toISOString().slice(0, 10) === date, `${name}: Aufnahmedatum fehlt/falsch.`);
      const preview = await request(`/index.php/apps/memories/api/image/preview/${photo.fileid}?x=256&y=256&a=1`, { user: users[role], headers: { 'OCS-APIRequest': 'true' } });
      check(preview.status === 200 && preview.headers.get('content-type')?.startsWith('image/') && preview.body.length > 100, `Vorschau ${name}: HTTP ${preview.status}`);
    }
    return 'Drei erwartete Aufnahmedaten, absteigende Tagesfolge und drei Bildvorschauen';
  });
  await test('Testalbum mit Bild vorhanden; andere Konten sehen es ohne Albumfreigabe nicht', async () => {
    const path = '/remote.php/dav/photos/archiv/albums/Vereins-Testalbum';
    const r = await request(path, { user: users.archiv, method: 'PROPFIND', headers: { Depth: '1' } });
    check(r.status === 207 && (r.body.toString().match(/<d:response>/g) || []).length >= 2, 'Album leer oder nicht lesbar.');
    for (const role of ['leitung1', 'outsider']) {
      const forbidden = await request(path, { user: users[role], method: 'PROPFIND', headers: { Depth: '1' } });
      check([403, 404].includes(forbidden.status), `Album ohne Freigabe sichtbar: ${role}, HTTP ${forbidden.status}`);
    }
  });
  await mkdir(users.archiv, testFolder);
  const original = syntheticPhoto('purple', '2026:12:01 10:00:00');
  const uploadPath = `${testFolder}/gleichnamig.jpg`;
  check((await dav(users.archiv, uploadPath, 'PUT', original)).status === 201, 'Original-Testbild fehlt.');
  await test('Memories-Bildbearbeitung: JPEG als Kopie speichern erhaelt Original', async () => {
    const prop = await dav(users.leitung1, uploadPath, 'PROPFIND', '<d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns"><d:prop><oc:fileid/></d:prop></d:propfind>', { Depth: '0', 'Content-Type': 'application/xml' });
    const id = prop.body.toString().match(/<oc:fileid>(\d+)<\/oc:fileid>/)?.[1];
    check(id, 'Datei-ID fuer Bildbearbeitung fehlt.');
    const edited = await request(`/index.php/apps/memories/api/image/edit/${id}`, {
      user: users.leitung1, method: 'PUT', headers: { 'OCS-APIRequest': 'true', 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Bearbeitet.jpg', extension: 'jpg', edits: [], quality: 20, copy: true }),
    });
    check(edited.status === 200, `Bildbearbeitung: HTTP ${edited.status}`);
    const copy = await dav(users.leitung1, `${testFolder}/Bearbeitet.jpg`);
    check(copy.status === 200 && copy.headers.get('content-type')?.startsWith('image/jpeg') && !copy.body.equals(original), 'Neu codierte JPEG-Kopie fehlt.');
    check((await dav(users.archiv, uploadPath)).body.equals(original), 'Original nach Kopiebearbeitung veraendert.');
    return 'JPEG mit Qualitaet 20 neu codiert; copy=true; Original bytegleich erhalten. Ueberschreiben nicht getestet.';
  });
  drop = await createDrop(testFolder, 'Automatische Abnahme (wird deaktiviert)');
  const publicUser = [drop.token, ''];
  const publicRoot = `/public.php/dav/files/${encodeURIComponent(drop.token)}/`;
  await test('File Drop: anonymer Upload in richtigen Ordner', async () => {
    const response = await request(`${publicRoot}${uploadedName}`, { user: publicUser, method: 'PUT', body: original, headers: { 'X-Requested-With': 'XMLHttpRequest' } });
    check(response.status === 201, `Upload: HTTP ${response.status}`);
    const saved = await dav(users.archiv, `${testFolder}/${uploadedName}`);
    check(saved.status === 200 && saved.body.equals(original), 'Upload im Zielordner stimmt nicht ueberein.');
  });
  await test('Anonymer Upload erscheint automatisch in Memories fuer Leitung', async () => {
    const r = await request('/index.php/apps/memories/api/days', { user: users.leitung1, headers: { 'OCS-APIRequest': 'true' } });
    check(r.status === 200, `Zeitleiste: HTTP ${r.status}`);
    const photos = JSON.parse(r.body.toString()).flatMap(day => day.detail || []);
    check(photos.some(p => p.basename === uploadedName), 'Upload wurde nicht automatisch indexiert.');
  });
  for (const [name, method, path] of [
    ['auflisten', 'PROPFIND', publicRoot], ['ansehen/herunterladen', 'GET', `${publicRoot}gleichnamig.jpg`],
    ['loeschen', 'DELETE', `${publicRoot}gleichnamig.jpg`],
  ]) await test(`File Drop: bestehende Fotos nicht ${name}`, async () => {
    const s = await request(path, { user: publicUser, method, headers: { Depth: '1', 'X-Requested-With': 'XMLHttpRequest' } });
    check([401, 403, 404, 405].includes(s.status), `Zugriff nicht gesperrt: HTTP ${s.status}`);
    return `HTTP ${s.status}`;
  });
  await test('File Drop: gleichnamiger Upload ueberschreibt Original nicht', async () => {
    const response = await request(`${publicRoot}gleichnamig.jpg`, { user: publicUser, method: 'PUT', body: syntheticPhoto('orange', '2026:12:01 11:00:00'), headers: { 'X-Requested-With': 'XMLHttpRequest' } });
    const saved = await dav(users.archiv, uploadPath);
    check(saved.status === 200 && saved.body.equals(original), 'Original wurde veraendert!');
    check([201, 403, 409, 412].includes(response.status), `Unerwartete Konfliktantwort: HTTP ${response.status}`);
    return `HTTP ${response.status}; Original bytegleich erhalten`;
  });
  await ocs(`${sharesApi}/${drop.id}`, { user: users.archiv, method: 'DELETE' });
  await test('Deaktivierter File Drop erlaubt keinen Upload', async () => {
    const s = await request(`${publicRoot}Nach-Sperre.jpg`, { user: publicUser, method: 'PUT', body: original, headers: { 'X-Requested-With': 'XMLHttpRequest' } });
    check([401, 403, 404].includes(s.status), `Upload nach Sperre: HTTP ${s.status}`);
    check((await dav(users.archiv, `${testFolder}/Nach-Sperre.jpg`, 'HEAD')).status === 404, 'Datei nach Sperre vorhanden.');
  });
  drop = undefined;
} catch (error) { results.push({ name: 'Testvorbereitung', status: 'fehlgeschlagen', detail: error.message }); console.error(error.message); }
finally {
  if (drop) await ocs(`${sharesApi}/${drop.id}`, { user: users.archiv, method: 'DELETE' }).catch(() => {});
  // Testbilder bleiben fuer die visuelle Kontrolle im Abnahmeordner erhalten.
  mkdirSync(join(root, 'local'), { recursive: true });
  writeFileSync(join(root, 'local/verification.json'), JSON.stringify({ testedAt: new Date().toISOString(), testFolder, results }, null, 2));
  if (results.some(r => r.status === 'fehlgeschlagen')) process.exitCode = 1;
}
