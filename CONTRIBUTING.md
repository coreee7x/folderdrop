# Contributing to FolderDrop

FolderDrop adds folder selection to native CREATE-only public links on Nextcloud 35. The repository also contains a local Docker test stack. App code is in `apps/folderdrop`; frontend build sources and locked dependencies are in `tools/folderdrop-ui`.

## Build and validate

Node.js 22 or newer and Docker Compose are required. The server does not need Node.js.

```sh
npm ci --prefix tools/folderdrop-ui
npm run build --prefix tools/folderdrop-ui
npm test --prefix tools/folderdrop-ui
node scripts/test-php.mjs
node scripts/check-release.mjs
node scripts/ci-app.mjs
node scripts/package-app.mjs --unsigned
```

The CI integration test uses a separate Compose project and synthetic fixtures. It does not use or alter the development `.env`, its volumes or the real photo archive. See `docs/RELEASING.md` for release signing and store registration.

Report ordinary bugs through https://github.com/coreee7x/folderdrop/issues. See SECURITY.md for sensitive vulnerability reports. Include Nextcloud/PHP/app versions, reproduction steps and expected/actual behavior. Never include a share token, password, real photos or a database dump in a public issue.

## Compatibility and security

Use the public OCP interfaces and documented Files sharing UI/event hooks. The middleware guards the documented public OCS share-update endpoint and must not reference private controllers. Compatibility is deliberately limited to the tested Nextcloud 35 release; verify it before extending the range. Folder selection must never add READ, UPDATE, DELETE or SHARE permissions. All transfers go through native Public DAV. Preserve password, expiry and revocation behavior.

Use English source strings and Nextcloud's translation helpers. Maintain `apps/folderdrop/l10n/de.json`; the frontend build generates its JavaScript catalog. Translation tests require complete German coverage and unchanged placeholders. Do not edit generated `js/sharing.js` or `src/sharing.js` directly.

The PHP runner downloads a pinned official PHPUnit PHAR and verifies its recorded SHA-256 before execution. Unit tests use the real interfaces from the official Nextcloud image without network access. The populated-upgrade fixture runs only in the isolated CI stack; tests are excluded from release archives.

Runtime changes need appropriate automated tests and a live Nextcloud check, including the anonymous public-link view. Contributor review and testing remain required before submission to Nextcloud.

## License and AI assistance

Original project code is AGPL-3.0-or-later. Preserve bundled third-party notices. This project was developed with Codex assistance. Disclose AI assistance in contributions and use an `Assisted-by:` commit trailer, as required by the Nextcloud AI contribution policy when submitting to its ecosystem.

Only a human may certify the Developer Certificate of Origin. Do not have a bot or coding assistant add a `Signed-off-by:` trailer on your behalf. The Nextcloud certificate request has a separate mandatory DCO step; its template is prepared but intentionally not signed automatically.
