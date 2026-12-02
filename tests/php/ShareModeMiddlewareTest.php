<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Tests;

use OCA\FolderDrop\Middleware\ShareModeMiddleware;
use OCP\AppFramework\Controller;
use OCP\AppFramework\OCS\OCSBadRequestException;
use OCP\IUserSession;
use OCP\Share\IManager;
use OCP\Share\IShare;
use PHPUnit\Framework\Attributes\DataProvider;

final class ShareModeMiddlewareTest extends FolderDropTestCase {
    private function guard(array $params = [], string $path = '/apps/files_sharing/api/v1/shares/42', string $method = 'PUT', ?IShare $share = null): void {
        $request = $this->request($params, $path, $method);
        $manager = $this->createStub(IManager::class);
        $manager->method('getShareById')->willReturn($share ?? $this->share());
        $session = $this->createStub(IUserSession::class);
        $session->method('getUser')->willReturn($this->user());
        $guard = new ShareModeMiddleware($request, $manager, $session, $this->l10n());
        $guard->beforeController(new class('folderdrop', $request) extends Controller {}, 'anyPublicControllerMethod');
    }

    public static function publicPaths(): array {
        return [['/apps/files_sharing/api/v1/shares/42'], ['/ocs/v1.php/apps/files_sharing/api/v1/shares/42'], ['/ocs/v2.php/apps/files_sharing/api/v1/shares/42/']];
    }

    #[DataProvider('publicPaths')]
    public function testEverySupportedPublicEndpointRejectsReadEscalation(string $path): void {
        $this->expectException(OCSBadRequestException::class);
        $this->guard(['permissions' => 5], $path);
    }

    public function testUnrelatedRequestsAndReadMethodsAreUnaffected(): void {
        $this->guard(['permissions' => 5], '/apps/folderdrop/api/v1/shares/42');
        $this->guard(['permissions' => 5], method: 'GET');
        $this->addToAssertionCount(2);
    }

    public function testPasswordOnlyAndCreateOnlyUpdatesAreAllowed(): void {
        $this->guard(['password' => 'a-new-native-password']);
        $this->guard(['permissions' => 4]);
        $this->addToAssertionCount(2);
    }

    public function testDisablingTheAttributeAllowsTheNormalNativePermissionUpdate(): void {
        $this->guard(['permissions' => 5, 'attributes' => json_encode([['scope' => 'folderdrop', 'key' => 'enabled', 'value' => false]])]);
        $this->addToAssertionCount(1);
    }

    public function testEnablingThroughAttributesStillRequiresCreateOnly(): void {
        $this->expectException(OCSBadRequestException::class);
        $this->guard(['permissions' => 5, 'attributes' => json_encode([['scope' => 'folderdrop', 'key' => 'enabled', 'value' => true]])], share: $this->share(enabled: false));
    }

    public function testNativePublicUploadShortcutCannotExpandPermissions(): void {
        $this->expectException(OCSBadRequestException::class);
        $this->guard(['publicUpload' => true]);
    }

    public function testNormalLinksRemainUnaffected(): void {
        $this->guard(['permissions' => 15], share: $this->share(enabled: false));
        $this->addToAssertionCount(1);
    }
}
