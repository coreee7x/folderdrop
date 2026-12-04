<p align="center">
  <img src="docs/images/folderdrop-banner.svg" alt="FolderDrop — collect files in the right folder, keep existing files private" width="100%">
</p>

# FolderDrop for Nextcloud

**A Nextcloud file drop with folder selection. Collect photos and files without exposing existing files.**

[![Nextcloud](https://img.shields.io/badge/Nextcloud-34%E2%80%9335-0082c9)](https://apps.nextcloud.com/apps/folderdrop)
[![PHP](https://img.shields.io/badge/PHP-8.3%2B-777bb4)](docs/ADMIN.md)
[![Validate FolderDrop](https://github.com/coreee7x/folderdrop/actions/workflows/ci.yml/badge.svg)](https://github.com/coreee7x/folderdrop/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-AGPL--3.0--or--later-216e39)](LICENSE)

[**Install from the Nextcloud App Store →**](https://apps.nextcloud.com/apps/folderdrop) · [Signed releases](https://github.com/coreee7x/folderdrop/releases/latest) · [Deutsche Übersicht](README.de.md)

FolderDrop adds **Upload with folder selection** to Nextcloud's native sharing sidebar. Send one public link. Guests open an existing folder and upload directly to it, without a Nextcloud account. Existing files, previews and downloads remain inaccessible.

![Guest view: choose an existing folder before uploading event photos](docs/images/folderdrop-folder-picker-en.jpg)

## Less sorting after the event

Collect scout camp photos by day, club documents by group, or project contributions by destination. Guests choose the right folder themselves. New subfolders appear automatically, and the original public link stays the same.

| For contributors | For folder owners |
| --- | --- |
| Choose a destination with folders and breadcrumbs | Enable one option in the native sharing dialog |
| Upload multiple files with progress and individual results | Keep native passwords, expiration and revocation |
| Contribute without a Nextcloud account | Keep existing files hidden and prevent overwrites |

## Start with one checkbox

1. Install **FolderDrop** from your Nextcloud **Apps** page.
2. Open your folder's **Sharing** sidebar and choose **Customize link**.
3. Under **Advanced settings**, enable **Upload with folder selection**, then **Update share**.
4. Wait for successful saving and send the normal public link.

FolderDrop immediately selects **Upload only**, hides individual custom rights and grays out conflicting permission presets. Turning the option off restores the controls without granting read access. Password and expiration settings remain available.

![Native Nextcloud sharing sidebar with Upload with folder selection enabled](docs/images/folderdrop-native-sharing-en.jpg)

## The destination stays clear

Guests can navigate into subfolders or upload to the shared root. The current upload destination appears above the file selector. Existing files are preserved if an uploaded name is already in use.

![Breadcrumbs and upload destination inside the Summer camp 2026 folder](docs/images/folderdrop-upload-destination-en.jpg)

[View all six screenshots in English and German](docs/SCREENSHOTS.md)

## Privacy and compatibility

- **Nextcloud 34–35, PHP 8.3+.** Tested on Nextcloud 34.0.6 and 35.0.3.
- Public links to your own folders or folders received through regular **user or group shares**, with permission to read, create files and reshare. Team Folders are not supported.
- Guests can see **folder names** inside the share. Existing file names, contents, previews, downloads and file counts are not shown.
- Uploads go to your own Nextcloud through native Public DAV. No external upload service or telemetry.
- Files upload individually; chunking, resumable uploads and whole local-folder uploads are not supported.
- Password rules, quotas and upload-size limits come from your Nextcloud instance.

## Documentation and support

[User guide](apps/folderdrop/README.md) · [German user guide](apps/folderdrop/README.de.md) · [Administration](docs/ADMIN.md) · [Security and privacy](SECURITY.md) · [Report a bug](https://github.com/coreee7x/folderdrop/issues)

Install the signed **FolderDrop app archive**, not the repository ZIP. This repository contains the app plus an optional Docker development environment. The Nextcloud server does not need Node.js or a separate FolderDrop service.

<details>
<summary><strong>Development and validation</strong></summary>

Node.js 22+ and Docker Compose are required for development.

```sh
npm ci --prefix tools/folderdrop-ui
npm run build --prefix tools/folderdrop-ui
npm test --prefix tools/folderdrop-ui
node scripts/test-php.mjs
node scripts/check-release.mjs
node scripts/ci-app.mjs
node scripts/package-app.mjs --unsigned
```

CI checks Nextcloud 34.0.6 and 35.0.3. Set `FOLDERDROP_NEXTCLOUD_VERSION=34.0.6` for the older local test image; the default is 35.0.3. Integration tests use fresh isolated projects with synthetic data. Existing development volumes and photos are not reset.

[Contributing](CONTRIBUTING.md) · [Validation evidence](docs/VALIDATION.md) · [Publishing releases](docs/RELEASING.md) · [Local Docker setup](docs/LOCAL_TEST_SETUP.md) · [Hetzner notes](HETZNER.md)

</details>

## License

[AGPL-3.0-or-later](LICENSE). Bundled libraries retain their [license notices](apps/folderdrop/THIRD_PARTY_NOTICES.md). Code and documentation were developed with Codex assistance. The maintainer remains responsible for personal review and public submissions.
