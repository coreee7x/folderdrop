import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, users, check, request, dav, mkdir, ocs, sharesApi, docker, base } from './lib.mjs';

// Synthetic fixture only; all anonymous links are revoked in finally.
const fixture = `FolderDrop-Nativ-${Date.now()}`;
const results = [], ids = new Set();
const attributes = enabled => JSON.stringify([{ scope: 'folderdrop', key: 'enabled', value: enabled }]);
let share;
async function mode(id, enabled, user = users.archiv) {
  return request(`/ocs/v2.php/apps/folderdrop/api/v1/shares/${id}?format=json`, {
    user, method: 'PUT', headers: { 'OCS-APIRequest': 'true', 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled }),
  });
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
  check(r.status === 200, `Ordner HTTP ${r.status}: ${r.body.toString().slice(0, 100)}`);
  return JSON.parse(r.body.toString());
}
async function test(name, fn) {
  try { await fn(); results.push({ name, status: 'bestanden' }); console.log(`OK: ${name}`); }
  catch (error) { results.push({ name, status: 'fehlgeschlagen', detail: error.message }); console.error(`FEHLER: ${name}: ${error.message}`); }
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
async function sessionRequest(path, options = {}) {
  const r = await request(path, { ...options, headers: { Cookie: cookieHeader(), ...options.headers } }); remember(r.headers); return r;
}
try {
  for (const path of [fixture, `${fixture}/2026`, `${fixture}/2026/Sommerlager`, `${fixture}/Mädchen & Jungen`, `${fixture}/.Versteckt`]) await mkdir(users.archiv, path);
  await dav(users.archiv, `${fixture}/2026/Sommerlager/geheimes-foto.jpg`, 'PUT', Buffer.from('PRIVATE SYNTHETIC PHOTO'));
  share = await create();
  await test('Native Freigabe umstellen: derselbe Link, nur CREATE, keine Zusatzlinks', async () => {
    const before = await ocs(`${sharesApi}?path=${encodeURIComponent('/' + fixture)}&reshares=true`, { user: users.archiv });
    const r = await mode(share.id, true); check(r.status === 200, `Modus HTTP ${r.status}: ${r.body}`);
    const after = await getShare(share.id);
    check(Number(after.permissions) === 4 && after.token === share.token, 'Rechte oder Token falsch');
    const list = await ocs(`${sharesApi}?path=${encodeURIComponent('/' + fixture)}&reshares=true`, { user: users.archiv });
    check(list.length === before.length, 'Zusatzfreigabe entstanden');
  });
  await test('Normales /s/ Linkziel zeigt die Ordnerauswahl', async () => {
    const r = await request(page(share)); check(r.status === 200 && r.body.toString().includes('id="folderdrop-public"'), `Seite HTTP ${r.status}`);
    check(!r.body.toString().includes('geheimes-foto.jpg'), 'Dateiname sichtbar');
  });
  await test('Ordnernamen sichtbar, Dateien und versteckte Ordner fehlen', async () => {
    const data = await view(share); check(data.folders.length === 2, JSON.stringify(data));
    const nested = await view(share, '2026/Sommerlager'); check(nested.folders.length === 0, 'Dateien aufgelistet');
    check(Object.keys(data).sort().join() === 'folders,path', 'Unerwartete Metadaten');
    check((await request(folders(share))).headers.get('cache-control')?.includes('no-store'), 'Cache aktiv');
  });
  await test('Ordner mit Umlauten und Sonderzeichen', async () => { await view(share, 'Mädchen & Jungen'); });
  await test('Pfadwechsel und Dateiziele werden abgewehrt', async () => {
    for (const path of ['..', '../..', '2026/../', '/2026', '2026//Sommerlager', '2026\\Sommerlager', '.Versteckt', '2026/Sommerlager/geheimes-foto.jpg']) {
      check((await request(folders(share, path))).status === 404, `Pfad akzeptiert: ${path}`);
    }
  });
  await test('Upload in gewählten Unterordner, Inhalt beim Eigentümer korrekt', async () => {
    const r = await request(publicDav(share, '2026/Sommerlager/neu.jpg'), { method: 'PUT', body: 'NEW SYNTHETIC PHOTO', headers: { 'X-Requested-With': 'XMLHttpRequest', 'If-None-Match': '*' } });
    check(r.status === 201, `Upload HTTP ${r.status}: ${r.body}`);
    check((await dav(users.archiv, `${fixture}/2026/Sommerlager/neu.jpg`)).body.toString() === 'NEW SYNTHETIC PHOTO', 'Falsches Uploadziel');
  });
  await test('Upload auch in den Startordner', async () => {
    check((await request(publicDav(share, 'im-startordner.txt'), { method: 'PUT', body: 'fixture' })).status === 201, 'Root-Upload fehlgeschlagen');
  });
  await test('DAV GET, HEAD, PROPFIND und DELETE geben keine Dateien frei', async () => {
    for (const method of ['GET', 'HEAD', 'DELETE']) {
      const r = await request(publicDav(share, '2026/Sommerlager/geheimes-foto.jpg'), { method }); check(r.status >= 400, `${method} HTTP ${r.status}`);
    }
    const r = await request(publicDav(share), { method: 'PROPFIND', headers: { Depth: 'infinity' } }); check(r.status >= 400 && !r.body.toString().includes('geheimes-foto.jpg'), `PROPFIND HTTP ${r.status}`);
  });
  await test('Native Download-Route gesperrt', async () => {
    const r = await request(page(share) + '/download?path=%2F2026%2FSommerlager&files=geheimes-foto.jpg'); check(r.status >= 400, `Download HTTP ${r.status}`);
  });
  await test('Native öffentliche Vorschauroute gesperrt', async () => {
    const r = await request(page(share) + '/preview?path=%2F2026%2FSommerlager%2Fgeheimes-foto.jpg&x=100&y=100');
    check(r.status >= 400, `Vorschau HTTP ${r.status}`);
  });
  await test('Namenskollision überschreibt keine vorhandene Datei', async () => {
    const r = await request(publicDav(share, '2026/Sommerlager/geheimes-foto.jpg'), { method: 'PUT', body: 'REPLACEMENT', headers: { 'If-None-Match': '*' } });
    check([201, 412, 403].includes(r.status), `Kollision HTTP ${r.status}`);
    check((await dav(users.archiv, `${fixture}/2026/Sommerlager/geheimes-foto.jpg`)).body.toString() === 'PRIVATE SYNTHETIC PHOTO', 'Original überschrieben');
  });
  await test('Native Rechteerhöhung bei aktivem Modus wird vor Speichern abgewiesen', async () => {
    const r = await request(`/ocs/v2.php/${sharesApi}/${share.id}?format=json`, { user: users.archiv, method: 'PUT', headers: { 'OCS-APIRequest': 'true', 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ permissions: '5' }).toString() });
    check(r.status === 400, `Rechteänderung HTTP ${r.status}`);
    check(Number((await getShare(share.id)).permissions) === 4, 'READ gespeichert');
  });
  await test('Fremde Nutzer und anonyme Gäste können den Modus nicht verwalten', async () => {
    check((await mode(share.id, false, users.outsider)).status === 403, 'Fremdzugriff akzeptiert');
    check((await mode(share.id, false, null)).status === 401, 'Anonymzugriff akzeptiert');
  });
  await test('Neue Ordner erscheinen ohne neue Freigabe', async () => {
    await mkdir(users.archiv, `${fixture}/Neu`); check((await view(share)).folders.some(f => f.name === 'Neu'), 'Neuer Ordner fehlt');
  });
  await test('Ausschalten lässt CREATE bestehen und entfernt Ordneransicht', async () => {
    check((await mode(share.id, false)).status === 200, 'Ausschalten fehlgeschlagen');
    check((await request(folders(share))).status === 404, 'Ordneransicht bleibt');
    check(Number((await getShare(share.id)).permissions) === 4, 'Ungewollte Leserechte');
    const r = await request(page(share)); check(r.status === 200 && !r.body.toString().includes('id="folderdrop-public"'), 'Standard-Dateiablage fehlt');
    check((await mode(share.id, true)).status === 200, 'Erneutes Einschalten fehlgeschlagen');
  });
  await test('Direktes Anlegen über Attribute erzwingt CREATE', async () => {
    const s = await create({ permissions: '15', attributes: attributes(true) }); check(Number(s.permissions) === 4, 'Anlegen vergibt Leserechte');
    await ocs(`${sharesApi}/${s.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(s.id);
  });
  await test('Normale Freigaben ohne Modus behalten ihre Standardrechte', async () => {
    const s = await create();
    await ocs(`${sharesApi}/${s.id}`, { user: users.archiv, method: 'PUT', data: { permissions: '5' } });
    check((Number((await getShare(s.id)).permissions) & 15) === 5, 'Standardfreigabe verändert');
    check((await request(folders(s))).status === 404, 'Ordner-API für Standardfreigabe aktiv');
    await ocs(`${sharesApi}/${s.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(s.id);
  });
  await test('Moduswechsel erhält vorhandenes Passwort und Ablaufdatum', async () => {
    const expiry = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    const s = await create({ password: 'synthetic-mode-password-19', expireDate: expiry });
    const before = await getShare(s.id);
    check((await mode(s.id, true)).status === 200, 'Moduswechsel fehlgeschlagen');
    const after = await getShare(s.id);
    check(after.expiration === before.expiration && !!after.password, 'Passwort/Ablaufdatum verändert');
    const r = await request(publicDav(s, 'passwort-erhalten.txt'), { user: [s.token, 'synthetic-mode-password-19'], method: 'PUT', body: 'fixture' });
    check(r.status === 201, `Vorhandenes Passwort nicht mehr gültig: ${r.status}`);
    await ocs(`${sharesApi}/${s.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(s.id);
  });
  await test('Abgelaufene Freigabe sperrt Ordner-API und Upload', async () => {
    const s = await create({ permissions: '4', attributes: attributes(true) });
    // Simulate time passing for this synthetic share only; do not change the server clock.
    check(/^\d+$/.test(s.id), 'Share-ID ungültig');
    docker(['exec', '-T', '-u', 'www-data', 'app', 'php', '-r',
      'require "/var/www/html/lib/base.php"; $db=\\OCP\\Server::get(\\OCP\\IDBConnection::class); $share=\\OCP\\Server::get(\\OCP\\Share\\IManager::class)->getShareById("ocinternal:".$argv[1]); if (!str_starts_with($share->getNode()->getName(), "FolderDrop-Nativ-")) {exit(1);} $q=$db->getQueryBuilder(); $q->update("share")->set("expiration", $q->createNamedParameter("2000-01-01 00:00:00"))->where($q->expr()->eq("id", $q->createNamedParameter((int)$argv[1])))->executeStatement();', s.id]);
    check((await request(folders(s))).status === 404, 'Abgelaufene Ordner sichtbar');
    check((await request(publicDav(s, 'abgelaufen.txt'), { method: 'PUT', body: 'fixture' })).status >= 400, 'Abgelaufener Upload erlaubt');
    ids.delete(s.id); // Native getShareByToken deletes expired shares.
  });
  await test('Native Passwortabfrage schützt auch die Ordner-API und DAV', async () => {
    await ocs(`${sharesApi}/${share.id}`, { user: users.archiv, method: 'PUT', data: { password: 'synthetic-only-password-17' } });
    const r = await sessionRequest(page(share)); check(r.status === 303 || r.status === 302, `Passwort-Redirect HTTP ${r.status}`);
    check((await request(folders(share))).status === 404, 'Ordner ohne Passwort sichtbar');
    check((await request(publicDav(share, 'ohne-passwort.txt'), { method: 'PUT', body: 'fixture' })).status >= 400, 'Upload ohne Passwort erlaubt');
    const auth = await sessionRequest(r.headers.get('location').replace(base, '').replace('http://localhost:8080', ''));
    const html = auth.body.toString(); const csrf = html.match(/data-requesttoken="([^"]+)"/)?.[1]; check(csrf, 'CSRF-Token fehlt');
    const action = html.match(/<form[^>]+action="([^"]+)"/)?.[1] || r.headers.get('location');
    const loggedIn = await sessionRequest(action.replaceAll('&amp;', '&').replace(base, '').replace('http://localhost:8080', ''), { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ password: 'synthetic-only-password-17', requesttoken: csrf }).toString() });
    check([302, 303].includes(loggedIn.status), `Passwortprüfung HTTP ${loggedIn.status}`);
    const listing = await sessionRequest(folders(share));
    check(listing.status === 200, `Ordner nach Passwort: HTTP ${listing.status}`);
    const upload = await sessionRequest(publicDav(share, 'mit-passwort.txt'), { method: 'PUT', headers: { 'X-Requested-With': 'XMLHttpRequest' }, body: 'AUTHENTICATED FIXTURE' }); check(upload.status === 201, `Passwort-Upload HTTP ${upload.status}`);
  });
  await test('Passwortwechsel entzieht einer bestehenden Sitzung den Zugriff', async () => {
    await ocs(`${sharesApi}/${share.id}`, { user: users.archiv, method: 'PUT', data: { password: 'synthetic-replacement-password-23' } });
    const listing = await sessionRequest(folders(share));
    check(listing.status === 404, `Alte Passwortsitzung: HTTP ${listing.status}`);
    check((await sessionRequest(publicDav(share, 'alte-sitzung.txt'), { method: 'PUT', body: 'fixture' })).status >= 400, 'Alte DAV-Sitzung weiter gültig');
    await ocs(`${sharesApi}/${share.id}`, { user: users.archiv, method: 'PUT', data: { password: '' } });
  });
  await test('Alte Portaloberfläche und Verwaltungs-API entfernt', async () => {
    check((await request('/index.php/apps/folderdrop/')).status === 404, 'Alte Oberfläche bleibt');
    check((await request('/ocs/v2.php/apps/folderdrop/api/v1/portals?format=json', { user: users.archiv, headers: { 'OCS-APIRequest': 'true' } })).status === 404, 'Alte API bleibt');
    const proof = docker(['exec', '-T', '-u', 'www-data', 'app', 'php', '-r', 'require "/var/www/html/lib/base.php"; echo \\OCP\\Server::get(\\OCP\\IDBConnection::class)->tableExists("folderdrop_portals") ? "present" : "removed";'], { encoding: 'utf8' }); check(proof.trim() === 'removed', 'Alte Datenbanktabelle bleibt');
  });
  if (process.argv.includes('--browser')) {
    const marker = join(root, 'local', 'app-browser-continue'); if (existsSync(marker)) unlinkSync(marker);
    writeFileSync(join(root, 'local', 'app-browser-fixture.json'), JSON.stringify({ fixture, shareId: share.id, url: base + page(share), token: share.token }, null, 2));
    console.log('BROWSER_FIXTURE_READY');
    const until = Date.now() + 8 * 60000;
    while (!existsSync(marker) && Date.now() < until) await new Promise(resolve => setTimeout(resolve, 1000));
    if (existsSync(marker)) unlinkSync(marker);
  }
  await test('Löschen der nativen Freigabe sperrt Ordneransicht und Upload', async () => {
    await ocs(`${sharesApi}/${share.id}`, { user: users.archiv, method: 'DELETE' }); ids.delete(share.id);
    const listing = await request(folders(share));
    check(listing.status === 404, `Ordner nach Widerruf: HTTP ${listing.status}`);
    check((await request(publicDav(share, 'nach-widerruf.txt'), { method: 'PUT', body: 'fixture' })).status >= 400, 'Upload nach Widerruf möglich');
  });
} finally {
  for (const id of ids) { try { await ocs(`${sharesApi}/${id}`, { user: users.archiv, method: 'DELETE' }); } catch (e) { console.error('Cleanup share:', e.message); } }
  await dav(users.archiv, fixture, 'DELETE');
  mkdirSync(join(root, 'local'), { recursive: true });
  writeFileSync(process.env.FOLDERDROP_RESULTS_FILE || join(root, 'local', 'app-test-results.json'), JSON.stringify({ at: new Date().toISOString(), fixture, results }, null, 2));
}
const failed = results.filter(r => r.status !== 'bestanden'); console.log(`${results.length - failed.length}/${results.length} App-Prüfungen bestanden.`); if (failed.length) process.exitCode = 1;
