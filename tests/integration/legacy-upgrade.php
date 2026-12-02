<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

if (getenv('FOLDERDROP_ISOLATED_TEST') !== '1') {
    throw new RuntimeException('Legacy fixtures may run only in the isolated CI container.');
}
require '/var/www/html/lib/base.php';

use OCA\FolderDrop\Migration\Version0001Date20261201000000;
use OCA\FolderDrop\Migration\Version0002Date20261202000000;
use OCP\Files\IRootFolder;
use OCP\IDBConnection;
use OCP\Migration\IOutput;
use OCP\Server;
use OCP\Share\Exceptions\ShareNotFound;
use OCP\Share\IManager;
use OCP\Share\IShare;

function verify(bool $condition, string $message): void {
    if (!$condition) { throw new RuntimeException($message); }
}

$db = Server::get(IDBConnection::class);
verify(!$db->tableExists('folderdrop_portals'), 'A pre-existing legacy table must not be changed by this fixture.');
$manager = Server::get(IManager::class);
$root = Server::get(IRootFolder::class);
$output = new class implements IOutput {
    public function debug(string $message): void {}
    public function info($message) {}
    public function warning($message) {}
    public function startProgress($max = 0) {}
    public function advance($step = 1, $description = '') {}
    public function finishProgress() {}
};
$shares = [];
$folders = [];
$createdTable = false;
try {
    $name = 'FolderDrop-Legacy-' . bin2hex(random_bytes(6));
    $folders[] = $folder = $root->getUserFolder('archiv')->newFolder($name);
    $folders[] = $foreignFolder = $root->getUserFolder('test-unberechtigt')->newFolder($name);
    $file = $folder->newFile('private.txt', 'SYNTHETIC LEGACY UPGRADE CONTENT');
    $before = hash('sha256', $file->getContent());
    $create = static function ($node, string $owner, string $label) use ($manager, &$shares): IShare {
        $share = $manager->newShare();
        $share->setNode($node);
        $share->setShareType(IShare::TYPE_LINK);
        $share->setSharedBy($owner);
        $share->setPermissions(4);
        $share->setLabel($label);
        $shares[] = $share = $manager->createShare($share);
        return $share;
    };
    $valid = $create($folder, 'archiv', 'Recorded synthetic legacy link');
    $foreign = $create($foreignFolder, 'test-unberechtigt', 'Different synthetic owner');
    $changed = $create($folder, 'archiv', 'Different recorded node ID');
    $unrecorded = $create($folder, 'archiv', 'Unrecorded link must survive');
    $missing = $create($folder, 'archiv', 'Previously revoked link');
    $manager->deleteShare($missing);

    // Test setup uses the server's schema adapter, as the native migration runner does.
    $connection = Server::get(\OC\DB\Connection::class);
    $schema = new \OC\DB\SchemaWrapper($connection, $db->createSchema());
    (new Version0001Date20261201000000())->changeSchema($output, static fn() => $schema, []);
    $db->migrateToSchema($schema->getWrappedSchema());
    $createdTable = true;
    $nodes = [
        ['id' => $folder->getId(), 'shareId' => null],
        ['id' => $folder->getId(), 'shareId' => $valid->getFullId()],
        ['id' => $foreignFolder->getId(), 'shareId' => $foreign->getFullId()],
        ['id' => 0, 'shareId' => $changed->getFullId()],
        ['id' => $folder->getId(), 'shareId' => $missing->getFullId()],
    ];
    $query = $db->getQueryBuilder();
    $query->insert('folderdrop_portals')->values([
        'token_hash' => $query->createNamedParameter(hash('sha256', $name)),
        'owner_uid' => $query->createNamedParameter('archiv'),
        'payload' => $query->createNamedParameter(json_encode(['owner' => 'archiv', 'nodes' => $nodes], JSON_THROW_ON_ERROR)),
    ])->executeStatement();
    $migration = new Version0002Date20261202000000($db, $manager);
    $migration->preSchemaChange($output, static fn() => $schema, []);
    try { $manager->getShareById($valid->getFullId()); throw new RuntimeException('Recorded matching legacy link survived.'); }
    catch (ShareNotFound) {}
    foreach ([$foreign, $changed, $unrecorded] as $preserved) {
        verify($manager->getShareById($preserved->getFullId())->getId() === $preserved->getId(), 'An unrelated share was revoked.');
    }
    verify(hash('sha256', $file->getContent()) === $before, 'Migration changed the synthetic file.');
    $retired = new \OC\DB\SchemaWrapper($connection, $db->createSchema());
    $migration->changeSchema($output, static fn() => $retired, []);
    $db->migrateToSchema($retired->getWrappedSchema());
    $retired->performDropTableCalls();
    verify(!$db->tableExists('folderdrop_portals'), 'Retired table remains.');
    $createdTable = false;
    echo json_encode(['recordedLinkRevoked' => true, 'unrelatedLinksPreserved' => true, 'fileBytesPreserved' => true, 'legacyTableRemoved' => true], JSON_THROW_ON_ERROR) . PHP_EOL;
} finally {
    foreach ($shares as $share) {
        try { $manager->deleteShare($manager->getShareById($share->getFullId())); }
        catch (ShareNotFound) {}
    }
    if ($createdTable && $db->tableExists('folderdrop_portals')) { $db->dropTable('folderdrop_portals'); }
    foreach ($folders as $folder) {
        verify(str_starts_with($folder->getName(), 'FolderDrop-Legacy-'), 'Unexpected cleanup target.');
        $folder->delete();
    }
}
