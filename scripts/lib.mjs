// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

export const root = fileURLToPath(new URL('../', import.meta.url));
export const env = Object.fromEntries(readFileSync(process.env.FOLDERDROP_ENV_FILE || new URL('../.env', import.meta.url), 'utf8')
  .split(/\r?\n/).filter(line => line && !line.startsWith('#')).map(line => {
    const at = line.indexOf('='); return [line.slice(0, at), line.slice(at + 1)];
  }));
export const base = `http://127.0.0.1:${process.env.FOTOCLOUD_TEST_PORT || env.HTTP_PORT || 8080}`;
export const users = {
  admin: [env.NC_ADMIN_USER || 'admin', env.NC_ADMIN_PASSWORD],
  archiv: ['archiv', env.ARCHIV_PASSWORD],
  leitung1: ['test-leitung1', env.LEITUNG1_PASSWORD],
  leitung2: ['test-leitung2', env.LEITUNG2_PASSWORD],
  outsider: ['test-unberechtigt', env.UNBERECHTIGT_PASSWORD],
};
export const archive = 'Pfadfinder-Fotoarchiv';
export function check(value, message) { if (!value) throw new Error(message); }
export function docker(args, options = {}) {
  const context = process.env.FOLDERDROP_COMPOSE_FILE ? ['--env-file', process.env.FOLDERDROP_ENV_FILE,
    '--file', process.env.FOLDERDROP_COMPOSE_FILE, '--project-name', process.env.FOLDERDROP_COMPOSE_PROJECT] : [];
  return execFileSync('docker', ['compose', ...context, ...args], { cwd: root, maxBuffer: 8 * 1024 * 1024, ...options });
}
export function occ(...args) {
  return docker(['exec', '-T', '-u', 'www-data', 'app', 'php', 'occ', ...args], { encoding: 'utf8' });
}
export async function request(path, { user, method = 'GET', headers = {}, body } = {}) {
  const auth = user ? { Authorization: `Basic ${Buffer.from(user.join(':')).toString('base64')}` } : {};
  const response = await fetch(`${base}${path}`, {
    method, headers: { Connection: 'close', ...auth, ...headers }, body, redirect: 'manual', signal: AbortSignal.timeout(60000),
  });
  return { status: response.status, headers: response.headers, body: Buffer.from(await response.arrayBuffer()) };
}
export async function ocs(path, { user = users.admin, method = 'GET', data } = {}) {
  const response = await request(`/ocs/v2.php/${path}${path.includes('?') ? '&' : '?'}format=json`, {
    user, method, headers: { 'OCS-APIRequest': 'true', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: data ? new URLSearchParams(data).toString() : undefined,
  });
  let json;
  try { json = JSON.parse(response.body.toString()).ocs; } catch { throw new Error(`Invalid OCS response: HTTP ${response.status}`); }
  check([100, 200].includes(json.meta.statuscode), `OCS ${method} ${path}: ${json.meta.statuscode} ${json.meta.message}`);
  return json.data;
}
export function davPath(user, path = '') {
  return `/remote.php/dav/files/${encodeURIComponent(user[0])}/${path.split('/').map(encodeURIComponent).join('/')}`;
}
export async function dav(user, path, method = 'GET', body, headers = {}) {
  return request(davPath(user, path), { user, method, body, headers });
}
export async function mkdir(user, path) {
  const response = await dav(user, path, 'MKCOL');
  check([201, 405].includes(response.status), `Folder ${path}: HTTP ${response.status}`);
}
export const sharesApi = 'apps/files_sharing/api/v1/shares';
export async function createDrop(path, label) {
  const expiry = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  const share = await ocs(sharesApi, { user: users.archiv, method: 'POST', data: {
    path: `/${path}`, shareType: '3', permissions: '4', expireDate: expiry, label,
  } });
  check(Number(share.permissions) === 4, 'File drop has unexpected permissions.');
  return share;
}
export function syntheticPhoto(color, date) {
  const jpeg = docker(['exec', '-T', 'app', 'ffmpeg', '-v', 'error', '-f', 'lavfi', '-i',
    `color=c=${color}:s=640x480`, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'mjpeg', 'pipe:1']);
  // Minimal EXIF block: DateTimeOriginal in the Exif IFD; no personal or GPS data.
  const tiff = Buffer.alloc(64);
  tiff.write('II'); tiff.writeUInt16LE(42, 2); tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8); tiff.writeUInt16LE(0x8769, 10); tiff.writeUInt16LE(4, 12);
  tiff.writeUInt32LE(1, 14); tiff.writeUInt32LE(26, 18);
  tiff.writeUInt16LE(1, 26); tiff.writeUInt16LE(0x9003, 28); tiff.writeUInt16LE(2, 30);
  tiff.writeUInt32LE(20, 32); tiff.writeUInt32LE(44, 36); tiff.write(`${date}\0`, 44, 'ascii');
  const exif = Buffer.concat([Buffer.from('Exif\0\0'), tiff]);
  const segment = Buffer.alloc(4); segment.writeUInt16BE(0xffe1); segment.writeUInt16BE(exif.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), segment, exif, jpeg.subarray(2)]);
}
