// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash, createPrivateKey, X509Certificate } from 'node:crypto';
import { app, version } from './check-release.mjs';
import { nextcloudImage, testedVersions } from './nextcloud-version.mjs';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
const arguments_ = process.argv.slice(2);
const unsigned = arguments_.includes('--unsigned');
const option = name => { const at = arguments_.indexOf(name); return at >= 0 ? arguments_[at + 1] : undefined; };
const key = option('--key'), certificate = option('--certificate');
if (!unsigned && (!key || !certificate)) throw new Error('Supply --key and --certificate for a signed release, or explicitly use --unsigned for a local test package.');
if (unsigned && (key || certificate)) throw new Error('Do not combine --unsigned with signing keys.');
mkdirSync(join(root, 'local/releases'), { recursive: true });
mkdirSync(join(root, 'dist'), { recursive: true });
const staging = mkdtempSync(join(root, `local/releases/${version}-`));
const stagedApp = join(staging, 'folderdrop'); mkdirSync(stagedApp);
for (const name of ['appinfo', 'css', 'img', 'js', 'l10n', 'lib', 'templates', 'COPYING', 'README.md', 'README.de.md', 'SECURITY.md', 'CHANGELOG.md', 'THIRD_PARTY_NOTICES.md']) {
  cpSync(join(app, name), join(stagedApp, name), { recursive: true });
}
// Sign only the staged runtime files. A previously signed source tree is not accepted.
if (existsSync(join(stagedApp, 'appinfo/signature.json'))) throw new Error('Remove source-tree signature.json; signatures belong to each staged release.');
if (!unsigned) {
  if (!existsSync(resolve(key)) || !existsSync(resolve(certificate))) throw new Error('Key or issued certificate missing. A CSR or self-signed certificate is not an issued app certificate.');
  const issued = new X509Certificate(readFileSync(resolve(certificate)));
  const privateKey = createPrivateKey(readFileSync(resolve(key)));
  if (!issued.subject.split('\n').includes('CN=folderdrop') || !issued.checkPrivateKey(privateKey)) throw new Error('Issued app certificate does not match the app ID and key');
  if (issued.checkIssued(issued)) throw new Error('Self-signed test certificates are not accepted');
  const container = ['run', '--rm', '--network=none', '-i', '--entrypoint', 'php', '--mount', `type=bind,source=${stagedApp},target=/app`, '--mount', `type=bind,source=${resolve(certificate)},target=/certificate,readonly`, nextcloudImage, '/usr/src/nextcloud/occ'];
  // Signing is isolated from the running Nextcloud. The private key is provided on stdin only.
  execFileSync('docker', [...container, 'integrity:sign-app', '--privateKey=php://stdin', '--certificate=/certificate', '--path=/app'], { cwd: root, input: readFileSync(resolve(key)), stdio: ['pipe', 'pipe', 'pipe'] });
  for (const checkedVersion of testedVersions) {
    execFileSync('docker', ['run', '--rm', '--network=none', '--entrypoint', 'php', '--mount', `type=bind,source=${stagedApp},target=/app,readonly`, `nextcloud:${checkedVersion}-apache`, '/usr/src/nextcloud/occ', 'integrity:check-app', '--path=/app', 'folderdrop'], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'] });
    console.log(`Native integrity check passed on Nextcloud ${checkedVersion}.`);
  }
}
const fileName = `folderdrop-${version}${unsigned ? '-unsigned' : ''}.tar.gz`;
const archive = join(root, 'dist', fileName);
execFileSync('tar', ['-czf', archive, '-C', staging, 'folderdrop'], { cwd: root });
const listing = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8' }).trim().split(/\r?\n/);
if (listing.some(path => !path.startsWith('folderdrop/') || path.includes('..') || /(?:node_modules|\.env|\.key$|\.pem$)/.test(path))) throw new Error('Unexpected archive content');
if (statSync(archive).size > 20 * 1024 * 1024) throw new Error('Archive exceeds the App Store 20 MiB limit');
const sha256 = createHash('sha256').update(readFileSync(archive)).digest('hex');
writeFileSync(archive + '.sha256', `${sha256}  ${fileName}\n`);
writeFileSync(join(root, 'dist/release-manifest.json'), JSON.stringify({ app: 'folderdrop', version, fileName, signed: !unsigned, sha256, files: listing.length }, null, 2));
console.log(`${unsigned ? 'UNSIGNED TEST PACKAGE — not ready for store submission' : 'Signed release package'}: ${archive}\nSHA256 ${sha256}`);
