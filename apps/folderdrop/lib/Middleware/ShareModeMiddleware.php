<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Middleware;

use OCA\FolderDrop\Service\ShareMode;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Middleware;
use OCP\AppFramework\OCS\OCSBadRequestException;
use OCP\Constants;
use OCP\IRequest;
use OCP\IL10N;
use OCP\IUserSession;
use OCP\Share\IManager;
use OCP\Share\Exceptions\ShareNotFound;

/** Guard the documented public OCS share-update endpoint before persistence. */
class ShareModeMiddleware extends Middleware {
    public function __construct(private IRequest $request, private IManager $shares, private IUserSession $users, private IL10N $l) {}
    public function beforeController(Controller $controller, string $methodName) {
        $path = $this->request->getPathInfo();
        if ($this->request->getMethod() !== 'PUT' || !is_string($path)
            || !preg_match('~^/(?:ocs/v[12]\\.php/)?apps/files_sharing/api/v1/shares/(\\d+)/?$~', $path, $match)) {
            return;
        }
        try {
            $share = $this->shares->getShareById('ocinternal:' . $match[1]);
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
            throw new OCSBadRequestException($this->l->t('Turn off folder selection before selecting other permissions.'));
        }
    }
}
