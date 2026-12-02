FolderDrop 0.2.2 adds folder selection to upload-only public folder links on Nextcloud 34 and 35, including the 34.0.6 target used for Hetzner compatibility. Guests can browse folder names and upload into the selected folder while existing files, previews and downloads remain inaccessible. Native password protection, expiry and link deletion remain effective.

Requires Nextcloud 34–35 and PHP 8.3+. English source, German interface translations and a German user guide are included. Team Folders and reshares of another user's folders are not supported. Uploads use individual Public DAV PUT requests without chunking/resume.

Before distributing a link, wait for successful saving. Follow the instance's password policy. This is the first public release prepared from a local prototype; read the user and administrator documentation before deployment.
