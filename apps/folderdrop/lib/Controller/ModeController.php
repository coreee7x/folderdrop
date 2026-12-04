<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Controller;

use OCA\FolderDrop\Service\ShareMode;
use OCP\AppFramework\OCSController;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\DataResponse;
use OCP\AppFramework\OCS\OCSForbiddenException;
use OCP\AppFramework\OCS\OCSBadRequestException;
use OCP\AppFramework\OCS\OCSNotFoundException;
use OCP\IRequest;
use OCP\IL10N;
use OCP\IUserSession;
use OCP\Share\IManager;
use OCP\Share\Exceptions\ShareNotFound;

class ModeController extends OCSController {
    public function __construct(string $appName, IRequest $request, private IManager $shares, private IUserSession $users, private IL10N $l) {
        parent::__construct($appName, $request);
    }
    #[NoAdminRequired]
    public function update(string $id, bool $enabled): DataResponse {
        try { $share = $this->shares->getShareById('ocinternal:' . $id); }
        catch (ShareNotFound) { throw new OCSNotFoundException($this->l->t('Share unavailable.')); }
        if ($share->getSharedBy() !== $this->users->getUser()?->getUID()) {
            throw new OCSForbiddenException($this->l->t('Only the person who created this link can change it.'));
        }
        if ($enabled && !ShareMode::supported($share)) {
            throw new OCSBadRequestException($this->l->t('Folder selection requires a public folder link and permission to read, upload and reshare.'));
        }
        ShareMode::set($share, $enabled);
        $share = $this->shares->updateShare($share);
        return new DataResponse(['enabled' => ShareMode::enabled($share), 'permissions' => $share->getPermissions()]);
    }
}
