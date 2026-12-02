<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Service;

use OCP\Constants;
use OCP\Files\Folder;
use OCP\Share\IShare;

class ShareMode {
    public static function enabled(IShare $share): bool {
        return $share->getAttributes()?->getAttribute('folderdrop', 'enabled') === true;
    }
    public static function supported(IShare $share): bool {
        $node = $share->getNode();
        return $share->getShareType() === IShare::TYPE_LINK && $node instanceof Folder
            && $node->getOwner()?->getUID() === $share->getSharedBy()
            && $node->isReadable() && $node->isCreatable() && $node->isShareable();
    }
    public static function active(IShare $share): bool {
        return self::enabled($share) && $share->getPermissions() === Constants::PERMISSION_CREATE
            && self::supported($share);
    }
    public static function set(IShare $share, bool $enabled): void {
        $attributes = $share->getAttributes() ?? $share->newAttributes();
        $attributes->setAttribute('folderdrop', 'enabled', $enabled);
        $share->setAttributes($attributes);
        if ($enabled) { $share->setPermissions(Constants::PERMISSION_CREATE); }
    }
}
