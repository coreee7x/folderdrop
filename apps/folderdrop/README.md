# FolderDrop — Upload with folder selection

[Deutsche Anleitung](README.de.md)

FolderDrop supports Nextcloud 34 and 35 and is available in the [Nextcloud App Store](https://apps.nextcloud.com/apps/folderdrop). Validation used fresh Nextcloud 34.0.6 and 35.0.3 instances. FolderDrop extends the normal public-folder sharing dialog. The earlier separate upload-portal interface has been removed.

## Usage

1. Open the folder's **Sharing** sidebar in **Files**. Use your own folder or one received through a regular user/group share with permission to read, create files and reshare.
2. Create a public link or choose **Customize link** from an existing link's actions.
3. Under **Advanced settings**, enable **Upload with folder selection** and select **Update share**.
4. Wait for successful saving before distributing the normal `/s/…` link. Set a native password and expiration date first if needed.

The option sets exactly **CREATE (4)**. Guests see the folder structure within the share, open subfolders and upload into the current folder. Existing files, previews, downloads and file counts are not displayed. The root folder is also an upload destination. New subfolders appear automatically.

In version **0.2.3**, the checkbox uses Nextcloud's native component and appears with the advanced sharing settings, before **Custom permissions**. Enabling it immediately selects **Upload only**, hides the custom permission checkbox and individual rights, and grays out conflicting permission presets. **CREATE** remains necessary for uploads. Password and expiration controls remain available. A tooltip and accessible description explain the mode.

The app uses the sharing extension interface without patching core. For Nextcloud 34–35, a small DOM adapter selects the native radio input by its permission value and locks the relevant controls; it does not access private Vue instances. The server independently enforces CREATE-only permissions.

Turn the checkbox off before selecting normal read/edit permissions. Turning it off leaves the link upload-only. Deleting the native link also revokes folder selection. Disabling the app leaves a normal native file drop.

## Installation and updates in the test project

Run these commands from the repository root:

```powershell
pwsh -File scripts/install-app.ps1
node scripts/verify-app.mjs
pwsh -File scripts/package-app.ps1
```

Installation copies the app into the development container, removes specific obsolete portal files, runs normal Nextcloud migrations and restarts Apache to clear OPcache. The frontend is already built; the Nextcloud server does not require Node.js or npm. For isolated validation, use `node scripts/ci-app.mjs` instead of installing into the development instance.

Rebuild after changing frontend source:

```sh
npm ci --prefix tools/folderdrop-ui
npm run build --prefix tools/folderdrop-ui
```

The build source is `tools/folderdrop-ui/sharing.js`. A readable mirror is generated at `apps/folderdrop/src/sharing.js`. `package-lock.json` locks build dependencies. The runtime package contains neither `node_modules` nor credentials.

## Architecture

- `@nextcloud/sharing/ui` registers a web component in the native editor's advanced settings. Its save callback calls an authenticated OCS route, which updates the existing share through `IManager`. No additional public links are created.
- The native `folderdrop/enabled=true` share attribute identifies the mode. `BeforeShareCreatedEvent` enforces CREATE when a link is created with this attribute. Global middleware guards PUT requests to the documented OCS share-update endpoint before persistence, using public request/share interfaces. It does not import or identify a private sharing controller.
- An `IPublicShareTemplateProvider` renders folder selection at the normal `/s/{token}` URL after Nextcloud's native password gate. The JSON endpoint extends `PublicShareController` and checks the same password-bound session. Password changes, expiry and revocation also protect the folder endpoint.
- JSON returns only names and relative paths of immediate subfolders. Reshares are resolved in the link creator's current filesystem, so revoked or reduced recipient permissions deny folder selection. Empty, dot-prefixed and backslash-containing path segments are rejected. Hidden folders and folders with a different original owner are not offered. Files are never returned as destinations.
- Uploads use PUT through **Nextcloud Public DAV**. The app never writes guest uploads directly to storage. Nextcloud checks permissions, quota, paths and collisions. `If-None-Match: *` prevents replacement of an existing file.

The extension's callback runs after the native save. Wait for successful completion before distributing a link. Errors are displayed; the previous native sharing settings may still apply after a failed first activation. Middleware protects already-enabled links against accidental READ permissions.

## Upgrading from 0.1.x

The upgrade migration removes the old portal table and revokes only the recorded app-created child shares whose owner and node IDs still match. Errors abort the migration. Photos and unrelated native shares are not deleted. Old `/apps/folderdrop/p/…` URLs and the portal management API stop working. Configure existing folders through the normal sharing dialog afterwards.

The current app needs no persistent table. Uninstalling leaves ordinary CREATE-only shares intact and does not delete user-created links.

## Limits

- Public links and Nextcloud **34–35**. Own folders and folders received through regular user/group shares are supported. Received folders require READ, CREATE and SHARE rights; the public link itself stays CREATE-only. The mode is set on the public link, not on the internal user/group share. Team Folders are unsupported.
- Offered subfolder names are visible within the shared root. Share a narrower root when needed. Hiding dot-prefixed folders in the picker does not add a DAV access restriction.
- Multiple-file selection with individual PUT requests, progress and results. No chunking, resume or local directory upload. Webserver/PHP upload limits apply.
- English source with German translations selected through Nextcloud's language settings. Other Nextcloud major versions and installation on Hetzner remain unverified.

Historical browser validation is recorded in `APP_TEST_RESULTS.md` in the source repository. License: AGPL-3.0-or-later; bundled libraries retain their original license notices.

Passwords follow the instance's policy. The local test instance requires at least 10 characters and rejects common or compromised passwords. Contact: https://github.com/coreee7x/folderdrop/issues. Release process: https://github.com/coreee7x/folderdrop/blob/main/docs/RELEASING.md.
