# Changelog

## 0.2.5 — 2026-12-04

- Allow public FolderDrop links on folders received through regular user or group shares when the link creator can read, create files and reshare.
- Resolve received folders in the link creator's current filesystem, including subfolder rights, instead of borrowing the original owner's access. Recheck access for each folder listing.
- Keep public links CREATE-only, preserve native password and expiration handling, and deny folder selection after group membership, upload or resharing rights are removed.
- Clarify the English/German permission error and document the required recipient rights.

## 0.2.4 — 2026-12-03

- Refresh English and German App Store descriptions with clearer use cases, setup steps and compatibility/privacy details.
- Add real screenshots of native sharing, guest folder selection and upload destinations to the Store metadata.
- Redesign the GitHub overview with a vector banner, feature gallery, installation links and a German landing page.
- Keep the 0.2.3 PHP, JavaScript, CSS, permissions and dependencies unchanged; this is a metadata and documentation release.

## 0.2.3 — 2026-12-03 (prepared update)

- Match native sharing options using Nextcloud's checkbox component, with a compact English/German tooltip and accessible description.
- Immediately select native upload-only permissions when folder selection is enabled. Hide custom permission controls and gray out conflicting permission presets until it is disabled.
- Restore normal permission controls when the option is disabled or the editor closes, without adding read access.
- Include the component stylesheet, locked Vue dependencies, corresponding source and bundled license notices.

## 0.2.2 — 2026-12-02

- Support Nextcloud 34 and 35, with integration coverage for 34.0.6 and 35.0.3.
- Use the public password-hash API available on both versions while retaining native password-bound session validation.
- Run CI and release validation against both server versions and check signed archives with both native integrity checkers.

## 0.2.1 — 2026-12-02 (prepared package)

- Prepare the first public release: English store metadata, SPDX license, maintainer and documentation links.
- Use English source strings, documentation and tool messages, with German Nextcloud translations, Store metadata and a German user guide.
- Guard native share updates through public request/share APIs and preserve component state when the sharing editor changes links.
- Add PHP unit tests, frontend language/state/upload tests, populated legacy-upgrade fixtures and app lifecycle checks.
- Fix native signing through `php://stdin` and reject self-signed or untrusted certificates in offline release tests.
- Add reproducible builds, package validation, continuous integration and signing/submission tools.
- Document public sharing behavior, password policies, privacy, upgrade behavior and supported Nextcloud versions.

## 0.2.0 — 2026-12-01 (local prototype)

- Integrate folder selection into the native public folder-sharing dialog.
- Use one native CREATE-only link, native password authentication and Public DAV uploads.
- Remove the separate portal management interface and retire its recorded child links during upgrade.

## 0.1.1 — 2026-12-01 (local prototype)

- Store temporary portal metadata in a dedicated database table.

## 0.1.0 — 2026-12-01 (local prototype)

- Initial separate upload portal experiment. Superseded by the native sharing integration.
