# Security policy

## Supported versions

Version 0.2.5 targets Nextcloud 34–35 and PHP 8.3 or later, with test coverage for Nextcloud 34.0.6 and 35.0.3. A declared version range is not a promise of compatibility with an untested server release. See CHANGELOG.md for app changes.

## Reporting a vulnerability

Please use GitHub's **Report a vulnerability** option on https://github.com/coreee7x/folderdrop/security/advisories/new if private vulnerability reporting is enabled. If it is unavailable, create an issue asking only for a private contact channel; do not include the vulnerability, exploitation steps, tokens or private data in that issue.

For vulnerabilities in Nextcloud itself, follow https://nextcloud.com/security/ rather than opening a public issue here.

## Data handling

FolderDrop uses native share attributes and creates no separate public tokens or persistent database table in version 0.2.x. It returns folder names and relative paths to guests authorized by the share. Existing file names, file contents and file counts are not returned by the folder-list endpoint. Uploads go to Nextcloud Public DAV on the same instance. There is no telemetry, analytics endpoint or external upload service.

Folder names are visible to anyone possessing an unprotected link, or to holders of a protected link who have authenticated with its password. Hiding dot-prefixed folders in the picker is not an additional DAV access rule. Share a narrower root folder when only part of the tree should be offered.

For public links created by user/group-share recipients, folder discovery uses the link creator's current received mount rather than the original owner's filesystem. The creator must retain READ, CREATE and SHARE rights. Access and child-folder rights are checked again on each listing; an absent mount, reduced permissions or removed group membership denies folder selection. Native Nextcloud continues to authorize all uploads. Only the public link's creator can change its FolderDrop mode.

A native link retains CREATE-only permissions when the app is disabled or removed. Normal links are not deleted on uninstall. Upgrade from 0.1.x revokes only the extra child links recorded as created by the old portal implementation; it never deletes uploaded files.

Deploy behind HTTPS and keep Nextcloud and the app updated. Store signing private keys outside Git and never attach `.env`, keys or backups to issues.
