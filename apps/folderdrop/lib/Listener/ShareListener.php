<?php
declare(strict_types=1);
// SPDX-License-Identifier: AGPL-3.0-or-later
namespace OCA\FolderDrop\Listener;

use OCA\Files\Event\LoadAdditionalScriptsEvent;
use OCA\FolderDrop\Service\ShareMode;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\Share\Events\BeforeShareCreatedEvent;
use OCP\Util;

/** @implements IEventListener<Event> */
class ShareListener implements IEventListener {
    public function handle(Event $event): void {
        if ($event instanceof LoadAdditionalScriptsEvent) {
            Util::addInitScript('folderdrop', 'sharing');
        }
        if ($event instanceof BeforeShareCreatedEvent && ShareMode::enabled($event->getShare())) {
            if (!ShareMode::supported($event->getShare())) {
                $event->setError('Ordnerauswahl ist nur für eigene Ordner und öffentliche Links verfügbar.');
                $event->stopPropagation();
                return;
            }
            ShareMode::set($event->getShare(), true);
        }
    }
}
