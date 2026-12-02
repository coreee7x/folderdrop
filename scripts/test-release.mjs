// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';
import { nextcloudImage } from './nextcloud-version.mjs';
const manifest = JSON.parse(readFileSync('dist/release-manifest.json', 'utf8'));
const archive = 'dist/' + manifest.fileName;
const directory = resolve('local/certificate-test-fixtures');
mkdirSync(directory, { recursive: true });
const fixtures = JSON.parse(execFileSync('docker', ['run', '--rm', '--network=none', '--entrypoint', 'php', '--mount', `type=bind,source=${resolve('tests/certificates.php')},target=/fixtures.php,readonly`, nextcloudImage, '/fixtures.php'], { encoding: 'utf8' }));
const fixtureKey = join(directory, 'synthetic.key'), fixtureCertificate = join(directory, 'untrusted.crt'), fixtureSelfSigned = join(directory, 'self-signed.crt');
writeFileSync(fixtureKey, fixtures.private, { mode: 0o600 });
writeFileSync(fixtureCertificate, fixtures.certificate);
writeFileSync(fixtureSelfSigned, fixtures.selfSigned);
test('release artifact has one app root and contains no development files or credentials', () => {
  const paths = execFileSync('tar', ['-tzf', archive], {encoding:'utf8'}).trim().split(/\r?\n/);
  assert(paths.every(path => path.startsWith('folderdrop/')));
  assert(paths.every(path => !/(?:node_modules|\/src\/|\/tests\/|\.env|\.key$|\.pem$|\.sql$)/.test(path)));
  for(const name of ['appinfo/info.xml','js/sharing.js','css/sharing.css','lib/Controller/PublicController.php','THIRD_PARTY_NOTICES.md','l10n/de.js','l10n/de.json','README.de.md','SECURITY.md']) assert(paths.includes('folderdrop/'+name));
});
test('archive SHA256 matches the release manifest', () => {
  assert.equal(createHash('sha256').update(readFileSync(archive)).digest('hex'), manifest.sha256);
});
test('unsigned test archives cannot be submitted to the Store', () => {
  assert.equal(manifest.signed, false);
  const run = spawnSync(process.execPath, ['scripts/submit-app.mjs','--key','not-used.key','--certificate','not-used.crt','--download',`https://github.com/coreee7x/folderdrop/releases/download/v${manifest.version}/folderdrop-${manifest.version}.tar.gz`], {encoding:'utf8'});
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Only a signed release may be submitted/);
});
test('release packaging requires explicit unsigned mode when no certificate is supplied', () => {
  const run = spawnSync(process.execPath, ['scripts/package-app.mjs'], {encoding:'utf8'});
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Supply --key and --certificate/);
});
test('self-signed certificates are rejected before creating a release', () => {
  const result = spawnSync(process.execPath, ['scripts/package-app.mjs', '--key', fixtureKey, '--certificate', fixtureSelfSigned], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Self-signed test certificates are not accepted/);
});
test('an untrusted issuer cannot produce a releasable signed archive', () => {
  const before = new Set(readdirSync('local/releases'));
  const manifestBefore = readFileSync('dist/release-manifest.json', 'utf8');
  const result = spawnSync(process.execPath, ['scripts/package-app.mjs', '--key', fixtureKey, '--certificate', fixtureCertificate], { encoding: 'utf8' });
  assert.notEqual(result.status, 0);
  const created = readdirSync('local/releases').filter(name => !before.has(name));
  assert.equal(created.length, 1);
  const staged = resolve('local/releases', created[0], 'folderdrop');
  assert.ok(existsSync(join(staged, 'appinfo/signature.json')), 'Native signing did not reach signature generation');
  const checked = spawnSync('docker', ['run', '--rm', '--network=none', '--entrypoint', 'php', '--mount', `type=bind,source=${staged},target=/app,readonly`, nextcloudImage, '/usr/src/nextcloud/occ', 'integrity:check-app', '--path=/app', 'folderdrop'], { encoding: 'utf8' });
  assert.notEqual(checked.status, 0);
  assert.match(checked.stdout + checked.stderr, /certificate|signature|EXCEPTION/i);
  assert.equal(readFileSync('dist/release-manifest.json', 'utf8'), manifestBefore, 'Rejected signing changed the release manifest');
});
