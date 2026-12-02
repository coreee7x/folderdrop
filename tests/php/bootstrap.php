<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

require_once '/usr/src/nextcloud/3rdparty/autoload.php';
require_once '/usr/src/nextcloud/lib/composer/autoload.php';
// Only the kernel's service-container boundary is replaced; OCP classes are real.
class OC {
    public static \Psr\Container\ContainerInterface $server;
}
spl_autoload_register(static function (string $class): void {
    $prefix = 'OCA\\FolderDrop\\';
    if (str_starts_with($class, $prefix)) {
        require '/app/lib/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
    }
});
require_once __DIR__ . '/FolderDropTestCase.php';
