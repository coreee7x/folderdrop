// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import assert from 'node:assert/strict';
const root = dirname(dirname(fileURLToPath(import.meta.url)));
export const app = join(root, 'apps/folderdrop');
export const version = readFileSync(join(app, 'appinfo/info.xml'), 'utf8').match(/<version>([^<]+)<\/version>/)?.[1];
assert.match(version, /^\d+\.\d+\.\d+$/);
function walk(directory) { return readdirSync(directory).flatMap(name => { const path = join(directory, name); return statSync(path).isDirectory() ? walk(path) : [path]; }); }
for (const required of ['COPYING', 'CHANGELOG.md', 'README.md', 'README.de.md', 'SECURITY.md', 'THIRD_PARTY_NOTICES.md', 'appinfo/routes.php', 'js/sharing.js', 'css/sharing.css', 'l10n/de.js', 'l10n/de.json']) assert(existsSync(join(app, required)), `Missing ${required}`);
const xml = readFileSync(join(app, 'appinfo/info.xml'), 'utf8');
assert(xml.includes('<licence>AGPL-3.0-or-later</licence>'));
assert(xml.includes('<bugs>https://github.com/coreee7x/folderdrop/issues</bugs>'));
assert(xml.includes('<nextcloud min-version="34" max-version="35"/>'));
assert.equal(readFileSync(join(app, 'src/sharing.js'), 'utf8'), readFileSync(join(root, 'tools/folderdrop-ui/sharing.js'), 'utf8'), 'Rebuild the frontend before packaging');
assert.equal(readFileSync(join(app, 'src/sharing.css'), 'utf8'), readFileSync(join(root, 'tools/folderdrop-ui/sharing.css'), 'utf8'), 'Rebuild the sharing styles before packaging');
for (const path of walk(app)) {
  assert(!/\.(?:key|pem|pfx|p12|sql|zip)$/.test(path), `Unexpected release file: ${path}`);
  assert(!path.includes('node_modules'), 'Dependencies must not be copied into the runtime app');
  const source = readFileSync(path, 'utf8');
  assert(!/-----BEGIN (?:RSA |EC |ENCRYPTED )?PRIVATE KEY-----/.test(source), `Private key in ${path}`);
  if (/\.(?:php|js|css|svg|xml)$/.test(path)) {
    assert(source.includes('SPDX-License-Identifier: AGPL-3.0-or-later'), `Missing source license in ${path}`);
    assert(source.includes('SPDX-FileCopyrightText: 2026 Finn Beck'), `Missing source copyright in ${path}`);
  }
  if (path.endsWith('.php')) {
    assert(!/\b(?:use|new|extends)\s+\\?OC\\/.test(source), `Private core API in ${path}`);
    assert(!source.includes('OCA\\Files_Sharing\\Controller'), `Private sharing controller import in ${path}`);
    assert(!source.includes('OCA\\\\Files_Sharing\\\\Controller'), `Private sharing controller reference in ${path}`);
  }
}
console.log(`FolderDrop ${version}: release files, metadata, source mirror and secret checks passed.`);
