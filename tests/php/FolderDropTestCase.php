<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

namespace OCA\FolderDrop\Tests;

use OCP\Files\Folder;
use OCP\Files\Node;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IUser;
use OCP\Share\IAttributes;
use OCP\Share\IShare;
use PHPUnit\Framework\TestCase;

abstract class FolderDropTestCase extends TestCase {
    protected \OCP\Files\IRootFolder $rootFolder;
    protected function setUp(): void {
        parent::setUp();
        $request = $this->request();
        $session = $this->createStub(\OCP\IUserSession::class);
        $session->method('getUser')->willReturn(null);
        $this->rootFolder = $this->createStub(\OCP\Files\IRootFolder::class);
        $container = $this->createStub(\Psr\Container\ContainerInterface::class);
        $container->method('get')->willReturnCallback(fn(string $id) => match ($id) {
            IRequest::class => $request,
            \OCP\IUserSession::class => $session,
            \OCP\Files\IRootFolder::class => $this->rootFolder,
            default => throw new \LogicException('Unexpected unit-test service: ' . $id),
        });
        \OC::$server = $container;
    }
    protected function user(string $uid = 'alice'): IUser {
        $user = $this->createStub(IUser::class);
        $user->method('getUID')->willReturn($uid);
        return $user;
    }

    protected function folder(string $name = 'root', string $owner = 'alice', bool $readable = true, bool $creatable = true, bool $shareable = true): Folder {
        $folder = $this->createStub(Folder::class);
        $folder->method('getName')->willReturn($name);
        $folder->method('getId')->willReturn(42);
        $folder->method('getOwner')->willReturn($this->user($owner));
        $folder->method('isReadable')->willReturn($readable);
        $folder->method('isCreatable')->willReturn($creatable);
        $folder->method('isShareable')->willReturn($shareable);
        return $folder;
    }

    protected function mountForCreator(?Folder $folder, string $creator = 'alice'): void {
        $userFolder = $this->createStub(Folder::class);
        $userFolder->method('getFirstNodeById')->willReturnCallback(static fn(int $id) => $id === 42 ? $folder : null);
        $this->rootFolder->method('getUserFolder')->willReturnCallback(static fn(string $uid) => $uid === $creator ? $userFolder : null);
    }

    protected function share(?Node $node = null, mixed $enabled = true, int $permissions = 4, string $owner = 'alice', int $type = 3): IShare {
        $attributes = $this->createStub(IAttributes::class);
        $state = ['folderdrop/enabled' => $enabled];
        $attributes->method('setAttribute')->willReturnCallback(static function (string $scope, string $key, mixed $value) use (&$state, $attributes): IAttributes {
            $state[$scope . '/' . $key] = $value;
            return $attributes;
        });
        $attributes->method('getAttribute')->willReturnCallback(static function (string $scope, string $key) use (&$state) { return $state[$scope . '/' . $key] ?? null; });
        $share = $this->createStub(IShare::class);
        $share->method('getNode')->willReturn($node ?? $this->folder());
        $share->method('getSharedBy')->willReturn($owner);
        $share->method('getShareType')->willReturn($type);
        $share->method('getAttributes')->willReturn($attributes);
        $share->method('getPermissions')->willReturnCallback(static function () use (&$permissions): int { return $permissions; });
        $share->method('setPermissions')->willReturnCallback(static function ($value) use (&$permissions, $share) { $permissions = $value; return $share; });
        return $share;
    }

    protected function l10n(string $language = 'en'): IL10N {
        $translations = $language === 'de' ? json_decode(file_get_contents('/app/l10n/de.json'), true)['translations'] : [];
        $l = $this->createStub(IL10N::class);
        $l->method('t')->willReturnCallback(static fn(string $text, array $parameters = []): string => vsprintf($translations[$text] ?? $text, $parameters));
        return $l;
    }

    protected function request(array $params = [], string $path = '/apps/files_sharing/api/v1/shares/42', string $method = 'PUT'): IRequest {
        $request = $this->createStub(IRequest::class);
        $request->method('getParam')->willReturnCallback(static fn(string $key, mixed $default = null) => array_key_exists($key, $params) ? $params[$key] : $default);
        $request->method('getPathInfo')->willReturn($path);
        $request->method('getMethod')->willReturn($method);
        return $request;
    }
}
