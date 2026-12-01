import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const manifest = JSON.parse(readFileSync('dist/release-manifest.json', 'utf8'));
const archive = 'dist/' + manifest.fileName;
test('release artifact has one app root and contains no development files or credentials', () => {
  const paths = execFileSync('tar', ['-tzf', archive], {encoding:'utf8'}).trim().split(/\r?\n/);
  assert(paths.every(path => path.startsWith('folderdrop/')));
  assert(paths.every(path => !/(?:node_modules|\/src\/|\/tests\/|\.env|\.key$|\.pem$|\.sql$)/.test(path)));
  for(const name of ['appinfo/info.xml','js/sharing.js','lib/Controller/PublicController.php','THIRD_PARTY_NOTICES.md']) assert(paths.includes('folderdrop/'+name));
});
test('archive SHA256 matches the release manifest', () => {
  assert.equal(createHash('sha256').update(readFileSync(archive)).digest('hex'), manifest.sha256);
});
test('unsigned test archives cannot be submitted to the Store', () => {
  assert.equal(manifest.signed, false);
  const run = spawnSync(process.execPath, ['scripts/submit-app.mjs','--key','not-used.key','--certificate','not-used.crt','--download','https://github.com/coreee7x/folderdrop/releases/download/v0.2.1/folderdrop-0.2.1.tar.gz'], {encoding:'utf8'});
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Only a signed release may be submitted/);
});
test('release packaging requires explicit unsigned mode when no certificate is supplied', () => {
  const run = spawnSync(process.execPath, ['scripts/package-app.mjs'], {encoding:'utf8'});
  assert.notEqual(run.status, 0);
  assert.match(run.stderr, /Supply --key and --certificate/);
});
