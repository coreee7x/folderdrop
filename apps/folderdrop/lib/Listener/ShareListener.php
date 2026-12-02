<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Listener;

use OCA\Files\Event\LoadAdditionalScriptsEvent;
use OCA\FolderDrop\Service\ShareMode;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use OCP\Share\Events\BeforeShareCreatedEvent;
use OCP\Util;
use OCP\IL10N;

/** @implements IEventListener<Event> */
class ShareListener implements IEventListener {
    public function __construct(private IL10N $l) {}
    public function handle(Event $event): void {
        if ($event instanceof LoadAdditionalScriptsEvent) {
            Util::addInitScript('folderdrop', 'sharing');
            Util::addStyle('folderdrop', 'sharing');
        }
        if ($event instanceof BeforeShareCreatedEvent && ShareMode::enabled($event->getShare())) {
            if (!ShareMode::supported($event->getShare())) {
                $event->setError($this->l->t('Folder selection is only available for your own folders and public links.'));
                $event->stopPropagation();
                return;
            }
            ShareMode::set($event->getShare(), true);
        }
    }
}
