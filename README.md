# FolderDrop

**Choose a folder and upload files without seeing existing files.**

FolderDrop adds **Upload with folder selection** to Nextcloud's native sharing dialog. The public link stays the same. Guests browse existing subfolders and upload directly to their chosen destination. The link keeps CREATE-only permissions; existing files, previews and downloads remain inaccessible.

## Features

- Extends native sharing settings without patching Nextcloud core.
- Uses Nextcloud's checkbox design and immediately selects upload-only permissions; conflicting controls are unavailable while folder selection is enabled.
- Folder navigation, breadcrumbs and multiple-file selection.
- Native passwords, expiration dates and link revocation.
- Nextcloud Public DAV uploads with progress and a result for each file.
- No telemetry, external upload platform or additional database table.

## Requirements and status

Published version **0.2.3**, Nextcloud **34–35**, PHP **8.3+**. Install from the [Nextcloud App Store](https://apps.nextcloud.com/apps/folderdrop) or download the [signed GitHub release](https://github.com/coreee7x/folderdrop/releases/tag/v0.2.3). English is the source language; German interface translations follow Nextcloud's language settings. A [German user guide](apps/folderdrop/README.de.md) is included.

Version **0.2.3** was published on **2026-12-03**, with a native checkbox and consistent permission controls. Existing installations can update through Nextcloud's Apps page once their cached Store catalog refreshes.

Public links to folders owned by the contributor are supported. Team Folders and reshares of another user's folders are not supported. Uploads do not use chunking or resume. Wait for successful saving before distributing a link.

## Usage

**Files → share your folder → Customize link → Advanced settings → Upload with folder selection → Update share.**

Set the password and expiration date in the same native dialog. Password rules come from the Nextcloud instance; the local test instance requires at least 10 characters. Turning the option off does not add READ permission.

[User guide](apps/folderdrop/README.md) · [Administration and installation](docs/ADMIN.md) · [Security and privacy](SECURITY.md)

## Development and validation

```sh
npm ci --prefix tools/folderdrop-ui
npm run build --prefix tools/folderdrop-ui
npm test --prefix tools/folderdrop-ui
node scripts/test-php.mjs
node scripts/check-release.mjs
node scripts/ci-app.mjs
node scripts/package-app.mjs --unsigned
```

Development and tests require Node.js 22+ and Docker Compose. The Nextcloud server does not need a Node.js process. CI tests both Nextcloud 34.0.6 and 35.0.3. Set `FOLDERDROP_NEXTCLOUD_VERSION=34.0.6` to select the older server for local PHP/integration tests; the default is 35.0.3. Integration tests create a separate fresh instance with synthetic fixtures and do not use the development photo archive. Test containers are stopped afterwards; volumes remain available for inspection.

[Contributing](CONTRIBUTING.md) · [Executed release checks](docs/VALIDATION.md) · [Releases and the App Store](docs/RELEASING.md)

## Local photo-cloud test environment

This repository also includes the original Docker test stack with MariaDB, Redis, cron and Memories. Its setup and historical reports are available in [local setup](docs/LOCAL_TEST_SETUP.md), [stack test results](TEST_RESULTS.md) and [earlier app test results](APP_TEST_RESULTS.md). Credentials, fixtures, backups, archives and private signing keys are excluded from Git.

Hetzner Storage Share requires a supported installation method and a compatible instance version. Private installation has not been confirmed. See the [Hetzner assessment](HETZNER.md).

## License and contact

[AGPL-3.0-or-later](LICENSE). Bundled libraries retain their [license notices](apps/folderdrop/THIRD_PARTY_NOTICES.md). Issues and questions: https://github.com/coreee7x/folderdrop/issues. Code and documentation were developed with Codex assistance. The maintainer remains responsible for personal review and public submissions.
