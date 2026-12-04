<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Controller;

use OCA\FolderDrop\Service\ShareMode;
use OCP\AppFramework\PublicShareController;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\AnonRateLimit;
use OCP\AppFramework\Http\DataResponse;
use OCP\Files\Folder;
use OCP\IRequest;
use OCP\IL10N;
use OCP\ISession;
use OCP\Share\IManager;
use OCP\Share\IShare;

class PublicController extends PublicShareController {
    private ?IShare $share = null;
    public function __construct(string $appName, IRequest $request, ISession $session, private IManager $shares, private IL10N $l) {
        parent::__construct($appName, $request, $session);
    }
    public function isValidToken(): bool {
        try {
            $this->share = $this->shares->getShareByToken($this->getToken());
            return ShareMode::active($this->share);
        } catch (\Exception) { return false; }
    }
    protected function getPasswordHash(): ?string { return $this->share?->getPassword(); }
    protected function isPasswordProtected(): bool {
        $hash = $this->getPasswordHash();
        return $this->share === null || ($hash !== null && $hash !== '');
    }
    #[PublicPage]
    #[NoCSRFRequired]
    #[AnonRateLimit(limit: 120, period: 60)]
    public function folders(string $token, string $path = ''): DataResponse {
        $headers = ['Cache-Control' => 'no-store', 'Referrer-Policy' => 'no-referrer', 'X-Robots-Tag' => 'noindex, nofollow'];
        try {
            $folder = ShareMode::sourceFolder($this->share);
            if ($folder === null) { throw new \RuntimeException(); }
            foreach ($path === '' ? [] : explode('/', $path) as $segment) {
                if ($segment === '' || str_starts_with($segment, '.') || str_contains($segment, '\\') || str_contains($segment, "\0")) {
                    throw new \RuntimeException();
                }
                $folder = $folder->get($segment);
                if (!$this->allowed($folder)) { throw new \RuntimeException(); }
            }
            $folders = [];
            foreach ($folder->getDirectoryListing() as $child) {
                if ($this->allowed($child) && !str_starts_with($child->getName(), '.')) {
                    $folders[] = ['name' => $child->getName(), 'path' => ltrim($path . '/' . $child->getName(), '/')];
                }
            }
            usort($folders, static fn(array $a, array $b) => strnatcasecmp($a['name'], $b['name']));
            return new DataResponse(['path' => $path, 'folders' => $folders], 200, $headers);
        } catch (\Exception) {
            return new DataResponse(['message' => $this->l->t('Folder unavailable.')], 404, $headers);
        }
    }
    private function allowed(mixed $node): bool {
        return $node instanceof Folder && $node->getOwner()?->getUID() === $this->share->getNode()->getOwner()?->getUID()
            && $node->isReadable() && $node->isCreatable();
    }
}
