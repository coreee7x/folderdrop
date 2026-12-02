# Executed local-stack checks

Historical validation on **2026-12-01 at 20:07 Europe/Berlin**, using synthetic JPEGs on this computer. Main Compose project: `pfadfinder-fotocloud`, URL: http://localhost:8080.

The native folder-selection prototype 0.2.0 replaced the earlier portal implementation. App-specific browser and API checks are recorded in [APP_TEST_RESULTS.md](APP_TEST_RESULTS.md). The following results describe the original stack.

## Installation and features

- Nextcloud 35.0.3 / PHP 8.5.13; Memories 11.1.4 installed without forcing compatibility. The installed Memories version requires Nextcloud 34–35 and PHP 8.3+.
- MariaDB 11.4.14, Redis 7.4.12, FFmpeg/FFprobe 7.1.5 and ExifTool 13.25 verified in the shared app/cron image.
- App, MariaDB, Redis and cron reported healthy. The only published host port was `127.0.0.1:8080`.
- Automatic cron execution confirmed: `core lastcron` increased from `1796151601` to `1796151901` without another manual invocation (20:00:01 to 20:05:01 Europe/Berlin). An earlier manual cron run also succeeded.
- Archive owner `archiv`, two personal team accounts in `foto-team`, and the unauthorized test account were created. Credentials remain in `.env`.
- **15 automated acceptance cases passed**, recorded in `local/verification.json`.

| Check | Observation |
| --- | --- |
| Both team accounts | Read archive; create/download, rename/move and delete their temporary test file |
| Unauthorized account | Archive access denied |
| Memories for both team accounts | Chronological days, correct EXIF capture dates and image previews through the API |
| Album | One image in `Vereins-Testalbum`; no visibility for other accounts without an album share |
| Image editing | Synthetic JPEG re-encoded at quality 20 as a copy; original bytes preserved |
| Anonymous upload | Public WebDAV stored the image in the destination folder |
| Automatic indexing | Uniquely named anonymous upload appeared in Memories for a team member without manual indexing |
| Existing-file protection | File-drop listing, reading/downloading and deletion returned HTTP 405 |
| Name collision | A separate suffixed file was created; original bytes preserved |
| Link revocation | Further upload denied; no destination file created |
| Signed-out browser | Login and native file-drop pages inspected; upload page omitted existing files |

## Persistence, backup and restore

- Ran `docker compose down` followed by `up` without deleting volumes. Image hashes through three accounts, users, group membership and shares/permissions matched. Evidence: `local/persistence-result.json`.
- Ran `scripts/backup.ps1`: maintenance mode, stopped app/cron, MariaDB dump and complete Nextcloud archive, followed by service recovery.
- Backup: `backups/20261201-194955/`, approximately 670 MB compressed Nextcloud volume plus 2 MB SQL, configuration and `.env`. SHA-256 checks passed before restore.
- Restored into separate new volumes for `pfadfinder-fotocloud-restore` at `127.0.0.1:8081`. Imported the database, extracted the archive, disabled maintenance mode and refreshed the data fingerprint. All four services became healthy; Nextcloud required no database upgrade.
- Retrieved and hashed the restored image through three accounts. Users, membership and shares/permissions matched the main stack. Evidence: `local/restore-result.json`.
- Stopped the restore stack; its containers and volumes were retained. No volumes were deleted. The main stack remained on port 8080. Approximately 10.3 GiB was free on C: after build, backup and restore.

## Folder selection without file visibility

Native public file drops deny READ and PROPFIND. No native setting was found that exposes only existing folder names while hiding all files. Hiding the download button does not remove file visibility.

Folder selection is now provided by the native-sharing extension, using the same public link and Public DAV. The separate portal management interface and its extra links were removed.

## Outstanding browser checks and limits

- Authenticated Memories UI, mobile layouts, manual album sharing and graphical editing tools remain unverified in a browser. Timeline, previews, dates, albums and JPEG-copy editing were tested through API/WebDAV.
- Original preservation was demonstrated only with explicit `copy=true`. Replacement, cropping, rotation and file-version recovery were not tested.
- Anonymous DAV uploads logged Photos metadata/header messages; upload, authorized byte-identical download and Memories indexing still passed. Group creation logged a Circles loopback notice with synchronous processing. Nextcloud source was not modified.
- Face recognition, AI, location data and video transcoding were neither enabled nor tested. The photo archive was not exposed to the Internet.
- The backup predates the last additional acceptance fixtures. It is a tested snapshot, not continuous backup; all backup files contain local test credentials and must remain private.
