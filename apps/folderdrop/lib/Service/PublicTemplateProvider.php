<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Service;

use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Http\Template\PublicTemplateResponse;
use OCP\IURLGenerator;
use OCP\IL10N;
use OCP\Share\IPublicShareTemplateProvider;
use OCP\Share\IPublicShareTemplateProviderWithPriority;
use OCP\Share\IShare;
use OCP\Util;

class PublicTemplateProvider implements IPublicShareTemplateProvider, IPublicShareTemplateProviderWithPriority {
    public function __construct(private IURLGenerator $urls, private IL10N $l) {}
    public function getPriority(): int { return -100; }
    public function shouldRespond(IShare $share): bool { return ShareMode::active($share); }
    public function renderPage(IShare $share, string $token, string $path): TemplateResponse {
        Util::addScript('folderdrop', 'public');
        Util::addStyle('folderdrop', 'style');
        $response = new PublicTemplateResponse('folderdrop', 'public', [
            'title' => $share->getLabel() ?: $share->getNode()->getName(), 'note' => $share->getNote(),
            'api' => $this->urls->linkToRoute('folderdrop.public.folders', ['token' => $token]),
            'dav' => $this->urls->getAbsoluteURL('/public.php/dav/files/' . rawurlencode($token)),
        ], 200, ['Cache-Control' => 'no-store', 'Referrer-Policy' => 'no-referrer', 'X-Robots-Tag' => 'noindex, nofollow']);
        $response->setHeaderTitle($this->l->t('Upload with folder selection'));
        return $response;
    }
}
