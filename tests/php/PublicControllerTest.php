<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Tests;

use OCA\FolderDrop\Controller\PublicController;
use OCP\Files\File;
use OCP\ISession;
use OCP\Share\IManager;
use OCP\Share\IShare;
use OCP\Share\Exceptions\ShareNotFound;
use PHPUnit\Framework\Attributes\DataProvider;

final class PublicControllerTest extends FolderDropTestCase {
    private function controller(IShare $share, string $language = 'en', array $tokens = []): PublicController {
        $manager = $this->createStub(IManager::class);
        $manager->method('getShareByToken')->willReturn($share);
        $session = $this->createStub(ISession::class);
        $session->method('get')->willReturn(json_encode($tokens));
        $controller = new PublicController('folderdrop', $this->request(), $session, $manager, $this->l10n($language));
        $controller->setToken('synthetic-token');
        $controller->isValidToken();
        return $controller;
    }

    public function testListingOmitsFilesForeignHiddenAndUnwritableFolders(): void {
        $root = $this->folder();
        $root->method('getDirectoryListing')->willReturn([$this->folder('Camp10'), $this->folder('.hidden'),
            $this->createStub(File::class), $this->folder('foreign', 'bob'), $this->folder('unreadable', readable: false),
            $this->folder('readonly', creatable: false), $this->folder('Camp2')]);
        $response = $this->controller($this->share($root))->folders('synthetic-token');
        self::assertSame(['path' => '', 'folders' => [['name' => 'Camp2', 'path' => 'Camp2'], ['name' => 'Camp10', 'path' => 'Camp10']]], $response->getData());
        self::assertSame('no-store', $response->getHeaders()['Cache-Control']);
        self::assertSame('no-referrer', $response->getHeaders()['Referrer-Policy']);
    }

    public static function invalidPaths(): array {
        return [['.'], ['..'], ['../outside'], ['/folder'], ['folder//child'], ['folder/..'], ['folder\\child'], ["\0"], ['.hidden']];
    }

    #[DataProvider('invalidPaths')]
    public function testTraversalAndAmbiguousPathsAreRejected(string $path): void {
        $root = $this->folder();
        $root->method('get')->willReturn($this->folder());
        self::assertSame(404, $this->controller($this->share($root))->folders('synthetic-token', $path)->getStatus());
    }

    public function testUnicodePathAndChildPathArePreserved(): void {
        $root = $this->folder();
        $child = $this->folder('Café & Friends');
        $root->method('get')->willReturn($child);
        $child->method('getDirectoryListing')->willReturn([$this->folder('Summer')]);
        self::assertSame(['path' => 'Café & Friends', 'folders' => [['name' => 'Summer', 'path' => 'Café & Friends/Summer']]],
            $this->controller($this->share($root))->folders('synthetic-token', 'Café & Friends')->getData());
    }

    public function testAFileCannotBeUsedAsADestination(): void {
        $root = $this->folder();
        $root->method('get')->willReturn($this->createStub(File::class));
        $response = $this->controller($this->share($root), 'de')->folders('synthetic-token', 'private.jpg');
        self::assertSame(404, $response->getStatus());
        self::assertSame(['message' => 'Ordner nicht verfügbar.'], $response->getData());
    }

    public function testAForeignSubfolderCannotBeOpened(): void {
        $root = $this->folder();
        $root->method('get')->willReturn($this->folder(owner: 'bob'));
        self::assertSame(404, $this->controller($this->share($root))->folders('synthetic-token', 'foreign')->getStatus());
    }

    public function testReshareListsOnlyTheRecipientsAccessibleChildren(): void {
        $owned = $this->folder(owner: 'bob');
        $owned->method('getDirectoryListing')->willThrowException(new \LogicException('Owner view must not be listed'));
        $received = $this->folder(owner: 'bob');
        $received->method('getDirectoryListing')->willReturn([$this->folder('Camp', 'bob'),
            $this->folder('readonly', 'bob', creatable: false), $this->folder('foreign', 'charlie')]);
        $this->mountForCreator($received);
        self::assertSame(['path' => '', 'folders' => [['name' => 'Camp', 'path' => 'Camp']]],
            $this->controller($this->share($owned))->folders('synthetic-token')->getData());
    }

    public function testInvalidAndInactiveTokensFailClosed(): void {
        self::assertFalse($this->controller($this->share(enabled: false))->isValidToken());
        $manager = $this->createStub(IManager::class);
        $manager->method('getShareByToken')->willThrowException(new ShareNotFound());
        $controller = new PublicController('folderdrop', $this->request(), $this->createStub(ISession::class), $manager, $this->l10n());
        $controller->setToken('missing');
        self::assertFalse($controller->isValidToken());
    }

    public function testRevokedRecipientAccessIsRecheckedBeforeListing(): void {
        $owned = $this->folder(owner: 'bob');
        $received = $this->folder(owner: 'bob');
        $userFolder = $this->createStub(\OCP\Files\Folder::class);
        $available = true;
        $userFolder->method('getFirstNodeById')->willReturnCallback(static function () use (&$available, $received) {
            return $available ? $received : null;
        });
        $this->rootFolder->method('getUserFolder')->willReturn($userFolder);
        $controller = $this->controller($this->share($owned));
        $available = false;
        self::assertSame(404, $controller->folders('synthetic-token')->getStatus());
    }

    public function testNativeAuthenticationRequiresTheCurrentPasswordHash(): void {
        $share = $this->share();
        $share->method('getPassword')->willReturn('current-hash');
        self::assertFalse($this->controller($share)->isAuthenticated());
        self::assertFalse($this->controller($share, tokens: ['synthetic-token' => 'old-hash'])->isAuthenticated());
        self::assertTrue($this->controller($share, tokens: ['synthetic-token' => 'current-hash'])->isAuthenticated());
    }

    public static function absentPasswords(): array { return [[null], ['']]; }

    #[DataProvider('absentPasswords')]
    public function testSharesWithoutPasswordDoNotRequireASession(?string $hash): void {
        $share = $this->share();
        $share->method('getPassword')->willReturn($hash);
        self::assertTrue($this->controller($share)->isAuthenticated());
    }
}
