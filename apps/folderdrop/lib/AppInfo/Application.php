<?php
declare(strict_types=1);
// SPDX-License-Identifier: AGPL-3.0-or-later
namespace OCA\FolderDrop\AppInfo;

use OCP\AppFramework\App;
use OCP\AppFramework\Bootstrap\IBootstrap;
use OCP\AppFramework\Bootstrap\IBootContext;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use OCA\Files\Event\LoadAdditionalScriptsEvent;
use OCA\FolderDrop\Listener\ShareListener;
use OCA\FolderDrop\Middleware\ShareModeMiddleware;
use OCA\FolderDrop\Service\PublicTemplateProvider;
use OCP\Share\Events\BeforeShareCreatedEvent;

class Application extends App implements IBootstrap {
    public const APP_ID = 'folderdrop';
    public function __construct(array $urlParams = []) {
        parent::__construct(self::APP_ID, $urlParams);
    }
    public function register(IRegistrationContext $context): void {
        $context->registerEventListener(LoadAdditionalScriptsEvent::class, ShareListener::class);
        $context->registerEventListener(BeforeShareCreatedEvent::class, ShareListener::class);
        $context->registerPublicShareTemplateProvider(PublicTemplateProvider::class);
        $context->registerMiddleware(ShareModeMiddleware::class, true);
    }
    public function boot(IBootContext $context): void {}
}
