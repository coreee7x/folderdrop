# Administration

FolderDrop 0.2.5 supports Nextcloud 34–35 and PHP 8.3+. Install a signed release by extracting its single `folderdrop` directory into Nextcloud's `custom_apps` directory, assigning the normal Nextcloud service user as owner, then running the native `occ app:enable folderdrop` and `occ upgrade` commands. Restart the PHP workers if OPcache does not revalidate changed files. Managed providers may require installation through the App Store instead; this document does not grant filesystem access on Hetzner Storage Share.

The server requires no extra database, Node.js runtime, cron process or external web service for this app. Standard Nextcloud filesystem, sharing, PHP/webserver upload and quota limits apply.

## Public links

Only the public link's creator can manage its mode. Own folders and folders received through regular user/group shares are supported when the creator has READ, CREATE and SHARE permissions (21). UPDATE and DELETE are not required. Enabling sets the public link to exactly CREATE (4). Reshares are resolved in the creator's current filesystem, including inherited rights; loss of access, upload or resharing rights denies folder selection. The picker offers writable descendant folders with the same original owner. Passwords, expiration dates and revocation use native Nextcloud authentication and share management. The local test instance enforces at least 10 characters and rejects common passwords; a different server can enforce a different password policy. Follow the instance's actual error message or generated-password option.

The **Upload with folder selection** checkbox is under **Advanced settings** in the native public-link editor. English is the source language; German translations follow Nextcloud's account/browser language. See the [German guide](../apps/folderdrop/README.de.md). Wait for successful saving before distributing the link. Turning the mode off leaves CREATE in place unless the owner explicitly selects different native permissions. Turning the app off falls back to native upload-only sharing.

## Upgrade and removal

0.1.x was a local prototype using separate portal links. Its migration revokes only recorded app-created child shares whose owner and node IDs still match, then drops the old portal table. Keep a complete instance backup before any app upgrade. A first installation has no legacy links to migrate. Uploaded files and unrelated native shares remain intact.

The app stores its mode as a native share attribute. Disabling/removing it does not delete ordinary links or grant reading access. If the feature is no longer needed, turn it off on the relevant links through Files before uninstalling.

When changing app availability through OCC on the official Docker image, restart the PHP/Apache workers afterwards. CLI and web requests have separate APCu caches; the isolated lifecycle test verifies the effective state after the worker restart. Downgrading to the retired 0.1.x portal implementation is unsupported; restore a matching complete backup instead of deploying older code over the migrated database.

## Known limits

Nextcloud 34 and 35 are declared, with test targets 34.0.6 and 35.0.3. Public middleware guards the documented OCS share-update endpoint through `IRequest` and `IManager`; no private controller is referenced. This integration must be tested again for a new major release. Team Folders are not supported. Uploads are non-resumable individual PUT requests; no chunking or local directory upload. Large folder lists are not paginated.

The app makes no automatic network requests to third parties. Public folder names and relative paths are intentional shared information. See SECURITY.md for privacy details.
