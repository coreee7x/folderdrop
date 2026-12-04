<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Tests;

use OCA\FolderDrop\Service\ShareMode;
use OCP\Files\File;
use PHPUnit\Framework\Attributes\DataProvider;

final class ShareModeTest extends FolderDropTestCase {
    public function testMissingAttributesAreCreatedWhenEnabling(): void {
        $attributes = $this->createMock(\OCP\Share\IAttributes::class);
        $attributes->expects(self::once())->method('setAttribute')->with('folderdrop', 'enabled', true)->willReturnSelf();
        $share = $this->createMock(\OCP\Share\IShare::class);
        $share->method('getAttributes')->willReturn(null);
        $share->method('newAttributes')->willReturn($attributes);
        $share->expects(self::once())->method('setAttributes')->with($attributes);
        $share->expects(self::once())->method('setPermissions')->with(4);
        self::assertFalse(ShareMode::enabled($share));
        ShareMode::set($share, true);
    }
    public static function flags(): array {
        return [[true, true], [false, false], ['true', false], [1, false], [null, false]];
    }

    #[DataProvider('flags')]
    public function testFlagRequiresAnActualBoolean(mixed $flag, bool $expected): void {
        self::assertSame($expected, ShareMode::enabled($this->share(enabled: $flag)));
    }

    public static function permissions(): array { return [[4, true], [1, false], [5, false], [15, false], [31, false], [0, false]]; }

    #[DataProvider('permissions')]
    public function testActiveRequiresExactlyCreate(int $permissions, bool $expected): void {
        self::assertSame($expected, ShareMode::active($this->share(permissions: $permissions)));
    }

    public function testUnsupportedSharesFailClosed(): void {
        foreach ([$this->share(type: 0), $this->share(node: $this->createStub(File::class)),
            $this->share(node: $this->folder(owner: 'bob')), $this->share(node: $this->folder(readable: false)),
            $this->share(node: $this->folder(creatable: false)), $this->share(node: $this->folder(shareable: false))] as $share) {
            self::assertFalse(ShareMode::supported($share));
            self::assertFalse(ShareMode::active($share));
        }
    }

    public function testEnablingReplacesPermissionsAndDisablingDoesNotGrantRead(): void {
        $share = $this->share(enabled: false, permissions: 31);
        ShareMode::set($share, true);
        self::assertTrue(ShareMode::active($share));
        self::assertSame(4, $share->getPermissions());
        ShareMode::set($share, false);
        self::assertFalse(ShareMode::enabled($share));
        self::assertSame(4, $share->getPermissions());
    }

    public function testReshareUsesTheCreatorsAuthorizedMount(): void {
        $owned = $this->folder(owner: 'bob');
        $received = $this->folder(owner: 'bob');
        $this->mountForCreator($received);
        $share = $this->share(node: $owned);
        self::assertSame($received, ShareMode::sourceFolder($share));
        self::assertTrue(ShareMode::active($share));
    }

    public static function deniedMountRights(): array {
        return [[false, true, true], [true, false, true], [true, true, false]];
    }

    #[DataProvider('deniedMountRights')]
    public function testReshareCannotBorrowTheOwnersBroaderRights(bool $read, bool $create, bool $reshare): void {
        $this->mountForCreator($this->folder(owner: 'bob', readable: $read, creatable: $create, shareable: $reshare));
        self::assertFalse(ShareMode::active($this->share(node: $this->folder(owner: 'bob'))));
    }

    public function testRevokedOrForeignMountIsRejected(): void {
        $this->mountForCreator($this->folder(owner: 'charlie'));
        self::assertFalse(ShareMode::supported($this->share(node: $this->folder(owner: 'bob'))));
    }
}
