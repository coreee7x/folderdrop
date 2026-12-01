<?php
declare(strict_types=1);
// SPDX-License-Identifier: AGPL-3.0-or-later
namespace OCA\FolderDrop\Controller;

use OCA\FolderDrop\Service\ShareMode;
use OCP\AppFramework\OCSController;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\DataResponse;
use OCP\AppFramework\OCS\OCSForbiddenException;
use OCP\AppFramework\OCS\OCSBadRequestException;
use OCP\AppFramework\OCS\OCSNotFoundException;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\Share\IManager;
use OCP\Share\Exceptions\ShareNotFound;

class ModeController extends OCSController {
    public function __construct(string $appName, IRequest $request, private IManager $shares, private IUserSession $users) {
        parent::__construct($appName, $request);
    }
    #[NoAdminRequired]
    public function update(string $id, bool $enabled): DataResponse {
        try { $share = $this->shares->getShareById('ocinternal:' . $id); }
        catch (ShareNotFound) { throw new OCSNotFoundException('Freigabe nicht verfügbar.'); }
        if ($share->getSharedBy() !== $this->users->getUser()?->getUID()) {
            throw new OCSForbiddenException('Nur die Person, die diesen Link angelegt hat, darf ihn ändern.');
        }
        if ($enabled && !ShareMode::supported($share)) {
            throw new OCSBadRequestException('Ordnerauswahl ist nur für öffentliche Links eigener Ordner verfügbar.');
        }
        ShareMode::set($share, $enabled);
        $share = $this->shares->updateShare($share);
        return new DataResponse(['enabled' => ShareMode::enabled($share), 'permissions' => $share->getPermissions()]);
    }
}
