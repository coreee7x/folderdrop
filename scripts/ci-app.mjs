// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { nextcloudVersion, nextcloudImage } from './nextcloud-version.mjs';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
mkdirSync(join(root, 'local'), { recursive: true });
const folder = mkdtempSync(join(root, 'local/ci-'));
const project = `folderdrop-ci-${Date.now()}`;
const server = createServer();
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
await new Promise(resolve => server.close(resolve));
const secret = () => randomBytes(24).toString('hex');
const settings = { HTTP_PORT: port, FOLDERDROP_NEXTCLOUD_IMAGE: nextcloudImage, NC_ADMIN_USER: 'admin', NC_ADMIN_PASSWORD: secret(), DB_PASSWORD: secret(), DB_ROOT_PASSWORD: secret(), ARCHIV_PASSWORD: secret(), UNBERECHTIGT_PASSWORD: secret() };
const environmentFile = join(folder, 'environment');
writeFileSync(environmentFile, Object.entries(settings).map(([key, value]) => `${key}=${value}`).join('\n'));
const context = ['compose', '--env-file', environmentFile, '--file', join(root, 'compose.app-test.yaml'), '--project-name', project];
const compose = (args, options = {}) => execFileSync('docker', [...context, ...args], { cwd: root, stdio: 'inherit', ...options });
const occ = args => compose(['exec', '-T', '-u', 'www-data', 'app', 'php', 'occ', ...args]);
const testEnvironment = { ...process.env, FOLDERDROP_NEXTCLOUD_VERSION: nextcloudVersion, FOLDERDROP_ENV_FILE: environmentFile, FOLDERDROP_COMPOSE_FILE: join(root, 'compose.app-test.yaml'), FOLDERDROP_COMPOSE_PROJECT: project, FOLDERDROP_RESULTS_FILE: join(root, `local/app-ci-results-${nextcloudVersion}.json`), FOTOCLOUD_TEST_PORT: String(port) };
let reviewReady = false;
console.log(`Isolated Nextcloud ${nextcloudVersion} integration test: ${project}, port ${port}. Development volumes are not used.`);
try {
  compose(['up', '-d', '--wait', '--wait-timeout', '600']);
  occ(['app:enable', 'folderdrop']);
  occ(['upgrade']);
  const status = JSON.parse(execFileSync('docker', [...context, 'exec', '-T', '-u', 'www-data', 'app', 'php', 'occ', 'status', '--output=json'], { cwd: root, encoding: 'utf8' }));
  if (status.versionstring !== nextcloudVersion) throw new Error(`Expected Nextcloud ${nextcloudVersion}, got ${status.versionstring}`);
  for (const [user, password] of [['archiv', settings.ARCHIV_PASSWORD], ['test-unberechtigt', settings.UNBERECHTIGT_PASSWORD]]) {
    compose(['exec', '-T', '-u', 'www-data', '-e', 'OC_PASS', 'app', 'php', 'occ', 'user:add', '--password-from-env', user], { env: { ...process.env, OC_PASS: password } });
  }
  execFileSync(process.execPath, ['scripts/verify-app.mjs'], { cwd: root, stdio: 'inherit', env: testEnvironment });
  if (process.argv.includes('--review')) {
    execFileSync(process.execPath, ['scripts/prepare-review.mjs'], { cwd: root, stdio: 'inherit', env: testEnvironment });
    reviewReady = true;
  }
} finally {
  // Stop only this uniquely named test project. Retain its volumes for inspection; never prune the development stack.
  if (!reviewReady) compose(['down']);
  else console.log('Isolated review instance retained. Context: local/review-context.json');
}
