<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\DB\Types;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

class Version0001Date20261201000000 extends SimpleMigrationStep {
    public function changeSchema(IOutput $output, Closure $schemaClosure, array $options): ?ISchemaWrapper {
        $schema = $schemaClosure();
        if ($schema->hasTable('folderdrop_portals')) {
            return null;
        }
        $table = $schema->createTable('folderdrop_portals');
        $table->addColumn('token_hash', Types::STRING, ['notnull' => true, 'length' => 64]);
        $table->addColumn('owner_uid', Types::STRING, ['notnull' => true, 'length' => 255]);
        $table->addColumn('payload', Types::TEXT, ['notnull' => true, 'length' => 4194304]);
        $table->setPrimaryKey(['token_hash']);
        $table->addIndex(['owner_uid'], 'fd_owner_idx');
        return $schema;
    }
}
