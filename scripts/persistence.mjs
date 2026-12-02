// SPDX-FileCopyrightText: 2026 Finn Beck
// SPDX-License-Identifier: AGPL-3.0-or-later
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, users, archive, check, dav, ocs, sharesApi } from './lib.mjs';

try {
  const current = {};
  for (const role of ['archiv', 'leitung1', 'leitung2']) {
    const photo = await dav(users[role], `${archive}/2026/2026-08-01_Sommerlager/Test-Sommer.jpg`);
    check(photo.status === 200, `Image is not readable for ${role}: HTTP ${photo.status}`);
    current[role] = createHash('sha256').update(photo.body).digest('hex');
  }
  current.users = (await ocs('cloud/users')).users.sort();
  current.group = (await ocs('cloud/groups/foto-team/users')).users.sort();
  current.shares = (await ocs(sharesApi, { user: users.archiv })).map(s => ({
    id: s.id, path: s.path, permissions: s.permissions, type: s.share_type,
  })).sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const snapshot = join(root, 'local/persistence-before.json');
  mkdirSync(join(root, 'local'), { recursive: true });
  if (process.argv[2] === 'before') {
    writeFileSync(snapshot, JSON.stringify(current, null, 2));
    console.log('Saved the pre-restart persistence snapshot (no passwords).');
  } else {
    check(JSON.stringify(JSON.parse(readFileSync(snapshot, 'utf8'))) === JSON.stringify(current), 'Persistence data differs.');
    const report = process.argv[2] === 'restore' ? 'restore-result.json' : 'persistence-result.json';
    writeFileSync(join(root, `local/${report}`), JSON.stringify({ testedAt: new Date().toISOString(), status: 'passed', checks: ['Image hash with three accounts', 'Users', 'Group membership', 'Shares and permissions'] }, null, 2));
    console.log('OK: Photos, users, group, shares and permissions are unchanged after down/up.');
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
