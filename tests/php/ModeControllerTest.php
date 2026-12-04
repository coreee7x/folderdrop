<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Tests;

use OCA\FolderDrop\Controller\ModeController;
use OCP\AppFramework\OCS\OCSBadRequestException;
use OCP\AppFramework\OCS\OCSForbiddenException;
use OCP\AppFramework\OCS\OCSNotFoundException;
use OCP\IUserSession;
use OCP\Share\Exceptions\ShareNotFound;
use OCP\Share\IManager;
use OCP\Share\IShare;

final class ModeControllerTest extends FolderDropTestCase {
    private function controller(IShare $share, ?string $user = 'alice', string $language = 'en'): ModeController {
        $manager = $this->createStub(IManager::class);
        $manager->method('getShareById')->willReturn($share);
        $manager->method('updateShare')->willReturnArgument(0);
        $session = $this->createStub(IUserSession::class);
        $session->method('getUser')->willReturn($user === null ? null : $this->user($user));
        return new ModeController('folderdrop', $this->request(), $manager, $session, $this->l10n($language));
    }

    public function testOnlyCreatorCanManageTheMode(): void {
        $this->expectException(OCSForbiddenException::class);
        $this->controller($this->share(), 'bob')->update('42', false);
    }

    public function testMissingSessionCannotManageTheMode(): void {
        $this->expectException(OCSForbiddenException::class);
        $this->controller($this->share(), null)->update('42', false);
    }

    public function testUnsupportedFolderIsRejectedInGerman(): void {
        $this->expectException(OCSBadRequestException::class);
        $this->expectExceptionMessage('Die Ordnerauswahl benötigt einen öffentlichen Ordnerlink sowie Lese-, Upload- und Weitergaberechte.');
        $this->controller($this->share(node: $this->folder(owner: 'bob')), language: 'de')->update('42', true);
    }

    public function testEnableAndDisableResponsesReflectPersistedPermissions(): void {
        $share = $this->share(enabled: false, permissions: 15);
        $controller = $this->controller($share);
        self::assertSame(['enabled' => true, 'permissions' => 4], $controller->update('42', true)->getData());
        self::assertSame(['enabled' => false, 'permissions' => 4], $controller->update('42', false)->getData());
    }

    public function testMissingShareIsMappedToNotFound(): void {
        $manager = $this->createStub(IManager::class);
        $manager->method('getShareById')->willThrowException(new ShareNotFound());
        $controller = new ModeController('folderdrop', $this->request(), $manager, $this->createStub(IUserSession::class), $this->l10n());
        $this->expectException(OCSNotFoundException::class);
        $controller->update('42', true);
    }

    public function testRecipientCanEnableTheirOwnLinkToAnAuthorizedReceivedFolder(): void {
        $this->mountForCreator($this->folder(owner: 'bob'));
        $share = $this->share(node: $this->folder(owner: 'bob'), enabled: false);
        self::assertSame(['enabled' => true, 'permissions' => 4], $this->controller($share)->update('42', true)->getData());
    }
}
