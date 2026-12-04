<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Service;

use OCP\Constants;
use OCP\Files\Folder;
use OCP\Files\IRootFolder;
use OCP\Server;
use OCP\Share\IShare;

class ShareMode {
    public static function enabled(IShare $share): bool {
        return $share->getAttributes()?->getAttribute('folderdrop', 'enabled') === true;
    }
    public static function supported(IShare $share): bool {
        return self::sourceFolder($share) !== null;
    }
    /** Resolve reshares in the link creator's filesystem, including current group rights. */
    public static function sourceFolder(IShare $share): ?Folder {
        try {
            if ($share->getShareType() !== IShare::TYPE_LINK) { return null; }
            $node = $share->getNode();
            if (!$node instanceof Folder) { return null; }
            $owner = $node->getOwner()?->getUID();
            if ($owner === null) { return null; }
            if ($owner !== $share->getSharedBy()) {
                // getNode() on a persisted share uses its original owner's view.
                // Never use that view to bypass a recipient's revoked or reduced rights.
                $id = $node->getId();
                $userFolder = Server::get(IRootFolder::class)->getUserFolder($share->getSharedBy());
                if ($id === null || !$userFolder instanceof Folder) { return null; }
                $node = $userFolder->getFirstNodeById($id);
                if (!$node instanceof Folder || $node->getOwner()?->getUID() !== $owner) { return null; }
            }
            return $node->isReadable() && $node->isCreatable() && $node->isShareable() ? $node : null;
        } catch (\Exception) {
            return null;
        }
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
