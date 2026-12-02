# Folder selection: executed checks

Historical validation on **2026-12-01 at 21:15 Europe/Berlin**, app **0.2.0**, Nextcloud **35.0.3 / PHP 8.5.13**. This report has been translated into English; it records the earlier prototype and does not claim that later frontend changes received the same browser test.

## Automated acceptance tests

`node scripts/verify-app.mjs`: **23/23 passed**, using newly created synthetic folders and files only. Results: `local/app-test-results.json`.

1. Same native link, exactly CREATE and no additional shares.
2. Folder selection at the normal `/s/` URL.
3. Folder-only listing without existing files or hidden folders.
4. Umlauts and special characters.
5. Rejected traversal and file destinations.
6. Correct upload contents in the selected subfolder.
7. Root-folder uploads.
8. Denied DAV GET, HEAD, PROPFIND and DELETE.
9. Blocked native downloads.
10. Blocked native public previews.
11. Existing files preserved on name collisions.
12. Unsafe native permission updates rejected before persistence.
13. Mode management denied to other users and anonymous guests.
14. New folders visible without a new share.
15. Disabling preserves CREATE and removes the picker.
16. Direct attribute-based creation enforces CREATE.
17. Standard shares retain their normal permissions.
18. Mode changes preserve existing passwords and expiry.
19. Expired shares block folder listing and uploads.
20. Native password authentication protects folder listing and DAV.
21. Password changes revoke existing sessions.
22. Legacy portal UI, API and table removed.
23. Native share deletion revokes folder listing and uploads.

The expiry check changed only a positively identified synthetic share's expiration date, not the server clock. Standard readable public links may include Nextcloud's federation SHARE bit; the test accounts for this. Active folder-selection links have exactly CREATE = 4.

During development, repeated negative DAV/token tests triggered temporary brute-force throttling for the local Docker gateway IP. Only that test-generated counter was reset through native OCC before the final successful run. Protection and rate limits remained enabled.

## Browser verification actually performed

- Created a new empty synthetic folder in Files and opened its native sharing dialog.
- Verified, enabled and saved the folder-selection checkbox under the advanced public-link settings.
- Reopened the editor and confirmed the saved flag, CREATE enabled and READ/UPDATE/DELETE disabled. The native API confirmed permissions = 4 and the same share attribute.
- Opened the normal public link: subfolders were visible and an existing synthetic file was omitted.
- Selected a synthetic text file in the picker and uploaded it into the open subfolder. The interface reported success; the owner retrieved exactly the same bytes.
- Revoked the browser test share and deleted the synthetic folder through WebDAV. Final check: **zero remaining test shares**. Evidence: `local/app-browser-result.json`.

## Upgrade and package

- Normal upgrade from 0.1.1 to 0.2.0 completed and removed the legacy portal table. There were **zero populated legacy portals** before migration, so revocation of populated legacy records was not tested.
- The 0.2.0 archive contained app code, readable sharing source, CSS, metadata, README and AGPL license, with no credentials, dumps, fixtures or `node_modules`. The old 0.1.1 archive was removed.
- Historical SHA-256: `C210022429AAFEAFE0A64AD8853CF2F8BD4782433773FEBD24C8737C89BAC0A2`.

## Limits

Own folders and public links on Nextcloud 35 only. Team Folders and other major versions were not verified. Uploads use individual PUT requests without chunking or resume. The extension's save callback runs after the native save; wait for success before distributing a link. App deactivation was not exercised in this acceptance run.

Private installation on Hetzner Storage Share remains unconfirmed. See [HETZNER.md](HETZNER.md). No hosting purchase, provider installation or support message was performed for this validation.
