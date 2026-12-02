# Assessment: folder selection on Hetzner Storage Share

Documentation snapshot: **2026-12-01**. Only public documentation was reviewed; no Hetzner account was used, contract accepted or support ticket sent.

Compatibility update **2026-12-02**: the user reports Nextcloud **34.0.6** with **PHP 8.5.13** on their Hetzner instance. FolderDrop **0.2.2** now declares Nextcloud 34–35 and passes isolated local tests on 34.0.6 and 35.0.3, both using PHP 8.5.13. This verifies the reported server/runtime combination, not installation on Hetzner's managed service.

## Result

**Storage Share explicitly supports apps from the Nextcloud App Store. FolderDrop 0.2.2 is now [published there](https://apps.nextcloud.com/apps/folderdrop) for Nextcloud 34 and 35.** Installation on the user's actual Hetzner instance remains to be verified through its Apps menu.

| Question | Finding |
| --- | --- |
| Additional Nextcloud apps allowed? | Yes, through the Apps menu; Hetzner does not provide technical support for additional apps |
| Documented normal installation route | Nextcloud App Store |
| Upload app code through SSH/SFTP? | No SSH login and no SFTP/FTPS on Storage Share; WebDAV uploads user files, not PHP code into `custom_apps` |
| Arbitrary administration commands? | Only Hetzner's provided OCC selection; support can assess other commands |
| Support installation of private packages? | Not answered by the reviewed official documentation; obtain explicit confirmation |
| FolderDrop available in the Store? | Yes; 0.2.2 is listed in the stable channel for Nextcloud 34 and 35, verified on 2026-12-02 |
| Actual Hetzner instance compatible? | The reported Nextcloud 34.0.6 / PHP 8.5.13 combination is covered by FolderDrop 0.2.2; installation on the managed service remains unverified |

## Possible routes

1. **App Store installation:** search for FolderDrop in the instance's Apps menu, install and enable it, then verify the supported sharing/password/upload flows on that instance. The public listing and package are verified; the provider installation is still pending.
2. **Private installation by Hetzner:** obtain explicit confirmation of package/signature requirements, reviews, costs and update handling. An archive or administrator account does not establish this capability.
3. **Self-managed Nextcloud on Hetzner Cloud:** own apps can be installed under your own administration. You must operate, update and back up the server. This is a different product; no server was purchased or configured here.

FolderDrop itself needs no extra system packages, shell commands, Docker services or external server. Check separate Memories requirements, such as FFmpeg, with the provider.

## Prepared support inquiry

> We would like to run a conventional custom PHP app for Nextcloud on Storage Share. It adds “Upload with folder selection” to advanced public-folder sharing settings. The same native link retains CREATE-only permissions; a custom template shows subfolders and uploads through Nextcloud Public DAV. Native passwords, expiration and revocation remain effective. No additional persistent table, system packages, shell access, external service or cron daemon is required. FolderDrop 0.2.2 declares Nextcloud 34–35 and PHP 8.3+ and has been tested locally on Nextcloud 34.0.6 and 35.0.3.
>
> Can you review and install such a private app that is not yet published in the App Store? What package/signature requirements, reviews, costs and update rules apply? Would it survive automatic Nextcloud updates, and which server/PHP versions would our instance use? If private installation is unavailable, can it be installed after normal App Store publication when compatible with the instance?

This is a draft, not a sent message.

## Sources

- [Additional apps](https://docs.hetzner.com/storage/storage-share/faq/additional-apps/) — Apps menu and support limits.
- [Storage Box versus Storage Share](https://docs.hetzner.com/storage/storage-box/faq/storage-box-vs-storage-share/) — Store apps and product differences.
- [Storage comparison](https://docs.hetzner.com/storage/general/which-storage-is-right-for-me/) — no SSH login for Storage Share.
- [Uploading, editing and sharing](https://docs.hetzner.com/storage/storage-share/faq/upload-edit-share-files/) — no SFTP/FTPS.
- [OCC commands](https://docs.hetzner.com/storage/storage-share/configuration/occ-commands/) — provided command selection and support assessment.
- [Nextcloud publishing rules](https://docs.nextcloud.com/server/stable/developer_manual/app_publishing_maintenance/publishing.html) and [release process](https://docs.nextcloud.com/server/stable/developer_manual/app_publishing_maintenance/release_process.html).
