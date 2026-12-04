<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Tests;

use OCA\FolderDrop\AppInfo\Application;
use OCA\FolderDrop\Listener\ShareListener;
use OCA\FolderDrop\Middleware\ShareModeMiddleware;
use OCA\FolderDrop\Service\PublicTemplateProvider;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCP\IURLGenerator;
use OCP\Share\Events\BeforeShareCreatedEvent;

final class RegistrationAndListenerTest extends FolderDropTestCase {
    public function testBootstrapRegistersThePublicHooksAndGlobalMiddleware(): void {
        $context = $this->createMock(IRegistrationContext::class);
        $events = [];
        $context->expects(self::exactly(2))->method('registerEventListener')->willReturnCallback(static function ($event, $listener) use (&$events): void { $events[$event] = $listener; });
        $context->expects(self::once())->method('registerPublicShareTemplateProvider')->with(PublicTemplateProvider::class);
        $context->expects(self::once())->method('registerMiddleware')->with(ShareModeMiddleware::class, true);
        $app = (new \ReflectionClass(Application::class))->newInstanceWithoutConstructor();
        $app->register($context);
        self::assertSame(ShareListener::class, $events[BeforeShareCreatedEvent::class]);
        self::assertSame(ShareListener::class, $events['OCA\\Files\\Event\\LoadAdditionalScriptsEvent']);
    }

    public function testCreatingAnEnabledLinkForcesCreateOnly(): void {
        $share = $this->share(permissions: 31);
        $event = new BeforeShareCreatedEvent($share);
        (new ShareListener($this->l10n()))->handle($event);
        self::assertSame(4, $share->getPermissions());
        self::assertNull($event->getError());
    }

    public function testUnsupportedCreationStopsTheEventWithATranslatedError(): void {
        $event = new BeforeShareCreatedEvent($this->share(node: $this->folder(owner: 'bob')));
        (new ShareListener($this->l10n('de')))->handle($event);
        self::assertTrue($event->isPropagationStopped());
        self::assertSame('Die Ordnerauswahl benötigt einen öffentlichen Ordnerlink sowie Lese-, Upload- und Weitergaberechte.', $event->getError());
    }

    public function testOrdinaryCreationIsNotChanged(): void {
        $share = $this->share(enabled: false, permissions: 15);
        (new ShareListener($this->l10n()))->handle(new BeforeShareCreatedEvent($share));
        self::assertSame(15, $share->getPermissions());
    }

    public function testTemplateProviderOnlyClaimsActiveOwnFolderLinks(): void {
        $provider = new PublicTemplateProvider($this->createStub(IURLGenerator::class), $this->l10n());
        self::assertSame(-100, $provider->getPriority());
        self::assertTrue($provider->shouldRespond($this->share()));
        self::assertFalse($provider->shouldRespond($this->share(enabled: false)));
        self::assertFalse($provider->shouldRespond($this->share(permissions: 5)));
        self::assertFalse($provider->shouldRespond($this->share(node: $this->folder(owner: 'bob'))));
    }
}
