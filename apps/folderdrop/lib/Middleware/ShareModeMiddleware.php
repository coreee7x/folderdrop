<?php
declare(strict_types=1);
// SPDX-License-Identifier: AGPL-3.0-or-later
namespace OCA\FolderDrop\Middleware;

use OCA\FolderDrop\Service\ShareMode;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Middleware;
use OCP\AppFramework\OCS\OCSBadRequestException;
use OCP\Constants;
use OCP\IRequest;
use OCP\IUserSession;
use OCP\Share\IManager;
use OCP\Share\Exceptions\ShareNotFound;

/** NC35 has no before-update share event. Reject unsafe native OCS updates before persistence. */
class ShareModeMiddleware extends Middleware {
    public function __construct(private IRequest $request, private IManager $shares, private IUserSession $users) {}
    public function beforeController(Controller $controller, string $methodName) {
        if ($controller::class !== 'OCA\\Files_Sharing\\Controller\\ShareAPIController' || $methodName !== 'updateShare') {
            return;
        }
        try {
            $share = $this->shares->getShareById('ocinternal:' . (string)$this->request->getParam('id'));
        } catch (ShareNotFound) { return; }
        if ($share->getSharedBy() !== $this->users->getUser()?->getUID()) { return; }
        $enabled = ShareMode::enabled($share);
        $raw = $this->request->getParam('attributes');
        if (is_string($raw)) {
            $attributes = json_decode($raw, true);
            if (!is_array($attributes)) { return; }
            $enabled = false;
            foreach ($attributes as $attribute) {
                if (($attribute['scope'] ?? '') === 'folderdrop' && ($attribute['key'] ?? '') === 'enabled') {
                    $enabled = ($attribute['value'] ?? null) === true;
                }
            }
        }
        if (!$enabled) { return; }
        $permissions = $this->request->getParam('permissions', $share->getPermissions());
        if ((int)$permissions !== Constants::PERMISSION_CREATE || $this->request->getParam('publicUpload') !== null
            || !ShareMode::supported($share)) {
            throw new OCSBadRequestException('Für andere Rechte zuerst „Hochladen mit Ordnerauswahl“ ausschalten.');
        }
    }
}
