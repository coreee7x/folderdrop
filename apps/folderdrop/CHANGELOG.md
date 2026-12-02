# Changelog

## 0.2.1 — Unreleased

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
