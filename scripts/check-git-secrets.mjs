// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
const paths = execFileSync('git', ['ls-files'], {encoding:'utf8'}).trim().split(/\r?\n/).filter(Boolean);
const secrets = existsSync('.env') ? readFileSync('.env','utf8').split(/\r?\n/).filter(line => /^[A-Z0-9_]*(?:PASSWORD|TOKEN|SECRET|PRIVATE_KEY)=/.test(line)).map(line => line.slice(line.indexOf('=')+1)).filter(value => value.length >= 8) : [];
let invalid = false;
for (const path of paths) {
  if (/^(?:local|backups|dist)\/|(?:^|\/)\.env$|\.(?:key|pem|pfx|p12)$/.test(path)) { console.error(`Excluded path is tracked: ${path}`); invalid = true; }
  const content = execFileSync('git', ['show', ':'+path], {encoding:'utf8', maxBuffer:8*1024*1024});
  if (/^-----BEGIN (?:RSA |EC |ENCRYPTED )?PRIVATE KEY-----\r?$/m.test(content) || secrets.some(value => content.includes(value))) {
    console.error(`Private material detected in ${path}`); invalid = true;
  }
}
if (invalid) process.exit(1);
console.log(`Git secret check passed: ${paths.length} staged files; no local credentials or private keys.`);
