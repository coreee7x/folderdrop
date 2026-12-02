# Release validation — FolderDrop 0.2.2

Validated on **2026-12-02** for Nextcloud **34–35**, specifically **34.0.6** (the user's reported Hetzner version) and **35.0.3**. The official images ran PHP **8.5.13**, which the user also confirmed for their Hetzner instance. The app still requires PHP 8.3+. Local compatibility with the reported server/runtime combination and public GitHub/Store publication are verified. Installation on Hetzner's managed service remains unverified.

## Compatibility change

Nextcloud 34 lacks `IShare::isPasswordProtected()`, which the previous build called. The public controller now uses `getPassword()`, available on both versions, with the same null/empty-password semantics used by Nextcloud 35. Native `PublicShareController` continues to validate the current password hash against the authenticated session. There is no custom guest-authentication mechanism.

The runtime uses the existing public sharing hooks in Nextcloud 34. The schema unit test now handles the server's different table adapter without changing runtime migration behavior. A shared, allowlisted test-version selector controls isolated images; tests cannot downgrade the development instance. Both versions run in the GitHub CI matrix and signed-release workflow. Integration startup asserts the actual installed version, and reports are stored separately per version.

The release is incremented to **0.2.2** because its compatibility metadata and signed bytes differ from the previously prepared 35-only 0.2.1 archive. The issued certificate and private key remain the same.

## Checks executed

| Check | Nextcloud 34.0.6 | Nextcloud 35.0.3 |
| --- | --- | --- |
| PHP unit tests against actual framework interfaces | **55 passed; 106 assertions** | **55 passed; 106 assertions** |
| Fresh-install HTTP/integration checks | **27 passed** | **27 passed** |
| Archive and synthetic certificate regression tests | **6 passed** | **6 passed** |
| Native integrity check of the signed 0.2.2 archive | **Passed** | **Passed** |

The **16 frontend tests** also passed, including English/German localization, safe rendering of folder/file names, upload paths and collisions, stale responses and reused editor state. The locked frontend dependency tree is unchanged from the [0.2.1 review](VALIDATION_0.2.1.md).

Integration projects `folderdrop-ci-1796211114265` (34.0.6) and `folderdrop-ci-1796211114694` (35.0.3) used fresh volumes and synthetic fixtures. Checks covered CREATE-only permissions, same native link, English/German pages and errors, folder filtering, Unicode/traversal, correct upload contents, denied DAV/download/preview access, collisions, ownership/authorization, native password changes and session revocation, expiry/deletion, populated legacy upgrades and app disable/re-enable fallback. The first 34 run exposed the missing password API; only the corrected fresh runs are counted above.

The 34.0.6 synthetic review instance was retained; its URLs, version and local environment reference are in ignored `local/review-context.json`. The 35.0.3 containers/network were stopped. Development data was not used, and no Docker volumes were deleted.

Agent-operated browser verification on 34.0.6 observed the English picker, navigation into `2026/SummerCamp` with the existing file hidden, and the native password gate followed by the German picker. In the native sharing editor, the checked extension persisted after saving. Turning it off and saving produced the native File drop page; turning it on and saving restored folder selection at the same URL. No browser file-chooser upload was repeated; actual upload bytes are verified by HTTP integration tests.

## Signed package

Artifact: `dist/folderdrop-0.2.2.tar.gz`. SHA-256: `03ebc3aad8bf24a7272cad5b8f759ed43e721f63d1abdd29b7faf1a4643a5f16`.

Nextcloud issued the certificate in [commit 2f1b21e](https://github.com/nextcloud/app-certificate-requests/commit/2f1b21e20adcae760f7be4e8dc22f974e6dffb7b), following merged [request #1528](https://github.com/nextcloud/app-certificate-requests/pull/1528). Signing runs offline with the private key on stdin. The staged archive must pass native integrity checking on **both** supported test versions. Runtime allowlisting excludes private keys, credentials, fixtures, tests, build dependencies and development source.

The contributor completed publication on **2026-12-02**. The [GitHub release](https://github.com/coreee7x/folderdrop/releases/tag/v0.2.2) is public and the [Store listing](https://apps.nextcloud.com/apps/folderdrop) shows stable version 0.2.2 for Nextcloud 34 and 35. Both Store release links point to the signed GitHub asset. An independent public HTTP download returned 155,317 bytes with SHA-256 `03ebc3aad8bf24a7272cad5b8f759ed43e721f63d1abdd29b7faf1a4643a5f16`, exactly matching the tested local artifact. The published package and signatures were not rebuilt or changed during this documentation update.

## Human review and publication

The contributor previously reported personally testing 0.2.1 on Nextcloud 35. That report does not certify the new 34 compatibility change. Personally review the password change, source, dependencies and licensing, then test the supported flows on 34.0.6 as described in [HUMAN_REVIEW.md](HUMAN_REVIEW.md). Agent-operated tests do not replace the human obligations in the [Nextcloud AI Contribution Policy](https://github.com/nextcloud/.github/blob/master/AI_POLICY.md).

Public GitHub and Store publication are complete. Verify installation and supported flows on the actual Hetzner instance next. The [Hetzner assessment](../HETZNER.md) distinguishes provider installation from the completed local compatibility and publication checks. See [RELEASING.md](RELEASING.md) for future release handling.

## References

- [Nextcloud 34.0.6 public share controller](https://github.com/nextcloud/server/blob/v34.0.6/lib/public/AppFramework/PublicShareController.php)
- [Nextcloud 34.0.6 native sharing editor](https://github.com/nextcloud/server/blob/v34.0.6/apps/files_sharing/src/views/SharingDetailsTab.vue)
- [Nextcloud app publishing requirements](https://docs.nextcloud.com/server/latest/developer_manual/app_publishing_maintenance/publishing.html)
- [Earlier source, dependency, license and AI-policy review](VALIDATION_0.2.1.md)
