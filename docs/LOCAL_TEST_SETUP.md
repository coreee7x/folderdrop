# Scout photo cloud — local test setup

This Docker Desktop stack contains Nextcloud, Memories, MariaDB, Redis and cron. Only loopback is published. Application data lives in two named Docker volumes, outside the Windows checkout. The original setup and acceptance tests used generated single-color JPEGs without personal or GPS data. The development instance may subsequently contain user files; use the isolated CI stack for fresh synthetic tests.

FolderDrop extends the normal public-folder sharing dialog with **Upload with folder selection**. The separate portal interface has been removed. See the [app guide](../apps/folderdrop/README.md), [historical app results](../APP_TEST_RESULTS.md) and [Hetzner assessment](../HETZNER.md).

## Start and sign in

Requirements: Docker Desktop with Linux containers, Docker Compose and PowerShell. Optional demo/acceptance scripts need Node.js 22+ without extra npm packages. The original host used Windows 11 Pro / AMD64, Docker 29.9.3 and Compose 5.7.0. Allow roughly 4 GiB RAM and 10–20 GB free disk space for this local stack.

From the repository root:

```powershell
pwsh -NoProfile -File scripts/start.ps1
node scripts/setup-demo.mjs
```

The start script creates `.env` once, selects a free port starting at 8080, builds the image and waits for healthy services. It installs/enables Memories and Photos and configures cron. Existing `.env` values and accounts are preserved. For a later port conflict, change `HTTP_PORT` and start again.

The default URL is **http://localhost:8080**; the actual port is `HTTP_PORT` in `.env`.

| Account | Purpose | Password variable |
| --- | --- | --- |
| `admin` | Administration rather than daily photo work | `NC_ADMIN_PASSWORD` |
| `archiv` | Photo archive owner | `ARCHIV_PASSWORD` |
| `test-leitung1` | Personal team account in `foto-team` | `LEITUNG1_PASSWORD` |
| `test-leitung2` | Personal team account in `foto-team` | `LEITUNG2_PASSWORD` |
| `test-unberechtigt` | Unauthorized negative-test account | `UNBERECHTIGT_PASSWORD` |

Open `.env` locally in an editor. Passwords are not printed in reports or script output. Credentials, local links and backups are excluded from Git and Docker build context. Changing initial passwords in `.env` does not update existing Nextcloud/database accounts; manage those accounts explicitly. Git exclusions do not prevent OneDrive synchronization. Use private storage for credentials, keys and backups.

The existing account IDs, environment-variable names and demo folder names are stable identifiers retained from the original setup. English messages and documentation do not rename stored user data.

To start only the infrastructure:

```powershell
pwsh -NoProfile -File scripts/init-env.ps1
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 900
```

Memories, cron configuration and demo data are added by the setup scripts. Avoid printing the full resolved Compose configuration: it contains passwords.

## Recorded versions and architecture

Original snapshot: **2026-12-01**. Registry manifests were checked for availability and Linux/AMD64 support.

| Component | Recorded version |
| --- | --- |
| Nextcloud | `nextcloud:35.0.3-apache` |
| PHP | 8.5.13 from the Nextcloud image |
| MariaDB | `mariadb:11.4`, installed 11.4.14 |
| Redis | `redis:7-alpine`, installed 7.4.12 |
| Memories | 11.1.4, installed through the App Store |
| FFmpeg / FFprobe | 7.1.5 from Debian 13 |
| ExifTool | 13.25 |

MariaDB and Redis use stable-series tags that receive patch updates; Nextcloud is pinned to a patch tag. Record digests when exact reproducibility is needed. Back up before upgrades and verify app compatibility. Nextcloud upgrades proceed one major version at a time.

The app service builds the local image; cron reuses it and starts after Nextcloud becomes healthy. Database/cache services publish no host ports. The cron health check confirms the process and installation; actual execution is checked through `lastcron`. Logs are bounded. Face recognition, AI, location databases and video transcoding are not configured.

## Demo and permissions

The original demo names remain unchanged:

```text
Pfadfinder-Fotoarchiv/
├── 2026/
│   ├── 2026-05-23_Pfingstlager/Test-Pfingsten.jpg
│   ├── 2026-08-01_Sommerlager/Test-Sommer.jpg
│   └── Gruppenstunden/Test-Gruppe.jpg
└── 2027/
    ├── Winterlager/
    └── Gruppenstunden/
```

The owner is `archiv`. The two team accounts belong to `foto-team`, which receives READ/CREATE/UPDATE/DELETE (15) without resharing. Team Folders is unnecessary for this test. Memories automatically indexes new uploads.

A **CREATE-only file drop (4)** targets the summer-camp folder and expires after seven days. The local URL is in `local/demo-links.json`; nothing is sent or exposed publicly. An unprotected link itself is the access secret. A localhost URL works only on this computer. Manage the link from Files as the archive owner.

Native public file drops do not navigate existing subfolders: PROPFIND is denied. Adding READ would expose files. Hiding downloads is not an access-control substitute. FolderDrop provides a folder-only JSON endpoint and native Public DAV uploads through the same share. Passwords, expiry and revocation remain native. Wait for successful saving before distributing a link.

## Validation

For the isolated FolderDrop tests, which do not use development volumes:

```sh
node scripts/ci-app.mjs
```

For the original configured demo stack:

```powershell
docker compose ps
docker compose exec -T -u www-data app php occ status
docker compose exec -T -u www-data app php occ app:list
docker compose exec -T app ffmpeg -version
docker compose exec -T app ffprobe -version
docker compose exec -T -u www-data app php occ config:app:get core backgroundjobs_mode
docker compose exec -T -u www-data app php occ config:app:get core lastcron
docker compose logs --tail 30 cron
node scripts/verify.mjs
```

The original stack tests cover both team accounts' archive access and temporary-file operations, unauthorized denial, Memories dates/previews, private album visibility, JPEG-copy editing, anonymous DAV upload/indexing, file-drop restrictions, collisions and revocation. They create their own acceptance folder, retain test images for inspection and revoke the temporary link. Results: `local/verification.json`.

Personal browser checks must be performed and recorded separately:

1. Sign in as each team account; inspect Files and Memories, chronological previews, capture dates and downloads. The demo sets the archive as the photo folder.
2. As the archive owner, inspect `Vereins-Testalbum`. It remains private without a separate album share even when others can read the underlying files.
3. Open the public upload link in a private window. Confirm that existing files are hidden, upload a harmless fixture and verify it in the team account.
4. Test rename/move and any graphical editing tools using copies. Verify original preservation rather than assuming it. API checks do not prove lossless graphical editing.
5. Inspect Memories administration requirements. Do not enable location or face-recognition services as part of this test. Index existing fixtures interactively if needed:

```powershell
docker compose exec -u www-data app php occ memories:index
```

Cron runs every five minutes. A naturally increasing Unix timestamp in `core lastcron` confirms execution; a running container alone does not.

## Stop, restart and persistence

```powershell
docker compose stop
docker compose start
```

Alternatively, `docker compose down` followed by `docker compose up -d --wait --wait-timeout 900` preserves named volumes. Docker Desktop must be running.

Optionally run `node scripts/persistence.mjs before` before stopping and `node scripts/persistence.mjs after` after restart. It compares image hashes, accounts, membership and shares/permissions without printing passwords. Results: `local/persistence-result.json`.

Historical backup/restore evidence is in [TEST_RESULTS.md](../TEST_RESULTS.md). The separate `pfadfinder-fotocloud-restore` stack was stopped and its volumes retained.

## Consistent backup

Volumes are not backups. The backup script enables maintenance mode, stops app/cron, dumps MariaDB, archives the complete Nextcloud volume plus configuration and resumes services:

```powershell
pwsh -NoProfile -File scripts/backup.ps1
```

Output: `backups/<timestamp>/database.sql`, `nextcloud.tar.gz`, configuration and SHA-256 checksums. The SQL dump stays within Linux rather than passing through Windows PowerShell text pipelines. An interrupted backup is invalid; verify all files and hashes. Backups include plaintext credentials and user data. Keep independent encrypted copies and regularly test recovery.

## Restore into a separate environment

Use a **new empty project directory** and separate volumes. Verify checksums and use the same Nextcloud/MariaDB versions as the backup. From PowerShell in that directory:

1. Copy the project and backed-up `.env`. Set an absolute backup path, for example `$backup = 'C:\\Backups\\PhotoCloud'`, and choose another `HTTP_PORT`, such as 8081.
2. Use the distinct project name on **every** restore command:

```powershell
docker compose -p pfadfinder-fotocloud-restore build app
docker compose -p pfadfinder-fotocloud-restore up -d --wait db redis
docker compose -p pfadfinder-fotocloud-restore run --rm --no-deps -T --volume "${backup}:/backup:ro" --entrypoint tar app -xzf /backup/nextcloud.tar.gz -C /var/www/html
docker compose -p pfadfinder-fotocloud-restore cp "$backup/database.sql" db:/tmp/restore.sql
docker compose -p pfadfinder-fotocloud-restore exec -T db sh -c 'MYSQL_PWD="$MARIADB_PASSWORD" mariadb -u "$MARIADB_USER" "$MARIADB_DATABASE" < /tmp/restore.sql'
docker compose -p pfadfinder-fotocloud-restore up -d app
docker compose -p pfadfinder-fotocloud-restore exec -T -u www-data app php occ maintenance:mode --off
docker compose -p pfadfinder-fotocloud-restore exec -T -u www-data app php occ maintenance:data-fingerprint
docker compose -p pfadfinder-fotocloud-restore exec -T -u www-data app php occ config:system:set overwrite.cli.url --value=http://localhost:8081
docker compose -p pfadfinder-fotocloud-restore up -d --wait --wait-timeout 900
```

Disable the restored maintenance state before the final health check. Sign in on the restore port and verify users, permissions, images, Memories, upload links and cron. Check or regenerate links as appropriate. Record recovery as successful only after functional verification.

## Data removal

These scripts do not delete volumes. A separate `docker compose down --volumes` would permanently remove the project's photos, accounts, apps and database; it requires explicit approval and a verified backup. No general volume prune is used.

## Later deployment or migration

This is a local functional test. Before using real organizational photos, decide consent/legal basis, roles, retention, HTTPS, 2FA, maintenance and provider/backup agreements. Productive upload links also need quotas, expiration and abuse protection.

For managed hosting, confirm app compatibility, Memories/FFmpeg availability, backup and recovery scope, location, agreements and total costs. No hosting was purchased or configured. A managed provider need not import this Docker stack: transfer files through WebDAV and recreate accounts/shares where needed, checking EXIF and folder structure.

## Primary references

- [Memories installation](https://memories.gallery/install/) and [configuration](https://memories.gallery/config/).
- [Memories App Store](https://apps.nextcloud.com/apps/memories).
- [Official Nextcloud Docker repository](https://github.com/nextcloud/docker).
- [Nextcloud system requirements](https://docs.nextcloud.com/server/stable/admin_manual/installation/system_requirements.html).
- [File drops](https://docs.nextcloud.com/server/stable/user_manual/en/files/file_drop.html), [OCS sharing API](https://docs.nextcloud.com/server/stable/developer_manual/client_apis/OCS/ocs-share-api.html), [Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/).
