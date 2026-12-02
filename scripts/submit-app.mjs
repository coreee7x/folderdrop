// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { createSign, createHash, X509Certificate, createPrivateKey } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const option = name => { const at = args.indexOf(name); return at >= 0 ? args[at + 1] : undefined; };
const keyPath = option('--key'), certificatePath = option('--certificate'), download = option('--download');
if (!keyPath || !certificatePath || !download) throw new Error('Required: --key PRIVATE_KEY --certificate ISSUED_CERTIFICATE --download HTTPS_RELEASE_URL. Default is dry-run; --submit performs the API requests.');
const url = new URL(download);
if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Release URL must use HTTPS and contain no credentials');
const manifest = JSON.parse(readFileSync(join(root, 'dist/release-manifest.json'), 'utf8'));
if (!manifest.signed) throw new Error('Only a signed release may be submitted');
if (createHash('sha256').update(readFileSync(join(root, 'dist', manifest.fileName))).digest('hex') !== manifest.sha256) throw new Error('Release archive changed after packaging');
const pem = readFileSync(certificatePath, 'utf8');
const certificate = new X509Certificate(pem);
const key = createPrivateKey(readFileSync(keyPath));
if (!certificate.subject.split('\n').includes('CN=folderdrop') || !certificate.checkPrivateKey(key)) throw new Error('Certificate app ID or private key does not match');
if (Date.parse(certificate.validTo) < Date.now()) throw new Error('App certificate expired');
if (certificate.checkIssued(certificate)) throw new Error('Self-signed certificates cannot register an App Store release');
const sign = content => createSign('SHA512').update(content).end().sign(key, 'base64');
const registration = { certificate: pem, signature: sign('folderdrop') };
const release = { download: url.href, signature: sign(readFileSync(join(root, 'dist', manifest.fileName))) };
mkdirSync(join(root, 'local'), { recursive: true });
writeFileSync(join(root, 'local/store-registration.json'), JSON.stringify(registration, null, 2));
writeFileSync(join(root, 'local/store-release.json'), JSON.stringify(release, null, 2));
if (!args.includes('--submit')) {
  console.log('Prepared local/store-registration.json and local/store-release.json. Nothing submitted.');
} else {
  const token = process.env.NEXTCLOUD_APPSTORE_TOKEN;
  if (!token) throw new Error('NEXTCLOUD_APPSTORE_TOKEN is required for --submit; do not put it in a command argument or Git');
  // Ensure the exact signed bytes are publicly downloadable before registering a release.
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`Public release download failed: HTTP ${response.status}`);
  const downloaded = Buffer.from(await response.arrayBuffer());
  if (!downloaded.equals(readFileSync(join(root, 'dist', manifest.fileName)))) throw new Error('Public download differs from the signed archive');
  for (const [path, body] of [['apps', registration], ['apps/releases', release]]) {
    const result = await fetch(`https://apps.nextcloud.com/api/v1/${path}`, { method: 'POST', headers: { Authorization: `Token ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
    if (!result.ok) throw new Error(`App Store ${path}: HTTP ${result.status}; inspect the Store account for details`);
    console.log(`App Store ${path}: HTTP ${result.status}`);
  }
}
