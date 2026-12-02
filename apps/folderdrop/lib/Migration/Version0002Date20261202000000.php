<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\IDBConnection;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;
use OCP\Share\IManager;
use OCP\Share\Exceptions\ShareNotFound;

/** Retire 0.1.x portals and only their recorded child links. Never delete files. */
class Version0002Date20261202000000 extends SimpleMigrationStep {
    public function __construct(private IDBConnection $db, private IManager $shares) {}
    public function preSchemaChange(IOutput $output, Closure $schemaClosure, array $options): void {
        if (!$this->db->tableExists('folderdrop_portals')) { return; }
        $query = $this->db->getQueryBuilder();
        $rows = $query->select('payload')->from('folderdrop_portals')->executeQuery()->fetchAll();
        foreach ($rows as $row) {
            $portal = json_decode($row['payload'], true, flags: JSON_THROW_ON_ERROR);
            foreach ($portal['nodes'] as $node) {
                if ($node['shareId'] === null) { continue; }
                try {
                    $share = $this->shares->getShareById($node['shareId']);
                    if ($share->getSharedBy() === $portal['owner'] && $share->getNodeId() === $node['id']) {
                        $this->shares->deleteShare($share);
                    }
                } catch (ShareNotFound) {}
            }
        }
    }
    public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
        $schema = $schemaClosure();
        if (!$schema->hasTable('folderdrop_portals')) { return null; }
        $schema->dropTable('folderdrop_portals');
        return $schema;
    }
}
