FolderDrop 0.2.5 fixes folder selection on public links created by recipients of regular user or group shares.

- Recipients can enable FolderDrop when they have permission to read, create files and reshare the received folder. Editing and deletion rights are not required.
- Received folders and their subfolders are resolved with the link creator's current permissions. Removed group membership or reduced upload/resharing rights denies folder selection.
- Public links stay upload-only. Native passwords, expiration and revocation continue to apply.
- The permission error and user documentation are updated in English and German.

Validated on Nextcloud 34.0.6 and 35.0.3: 33 HTTP integration checks and 63 PHP tests per version, 22 frontend/translation tests and six packaging/signing regression checks. Native sharing and an anonymous selected-folder upload were also checked in a browser on Nextcloud 35.0.3.

Install the signed `folderdrop-0.2.5.tar.gz` app archive, not the repository ZIP. Compatibility: Nextcloud 34–35, PHP 8.3+. See [validation evidence](https://github.com/coreee7x/folderdrop/blob/main/docs/VALIDATION.md).

Developed with Codex assistance.
