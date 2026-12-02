<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);
namespace OCA\FolderDrop\Tests;

use Doctrine\DBAL\Schema\Table;
use OCA\FolderDrop\Migration\Version0001Date20261201000000;
use OCA\FolderDrop\Migration\Version0002Date20261202000000;
use OCP\DB\ISchemaWrapper;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IDBConnection;
use OCP\Migration\IOutput;
use OCP\Share\IManager;
use OCP\Share\Exceptions\ShareNotFound;

final class MigrationTest extends FolderDropTestCase {
    private function database(array $rows): IDBConnection {
        $resultType = (new \ReflectionMethod(IQueryBuilder::class, 'executeQuery'))->getReturnType()->getName();
        $result = $this->createStub($resultType);
        $result->method('fetchAll')->willReturn($rows);
        $query = $this->createStub(IQueryBuilder::class);
        $query->method('select')->willReturnSelf();
        $query->method('from')->willReturnSelf();
        $query->method('executeQuery')->willReturn($result);
        $db = $this->createStub(IDBConnection::class);
        $db->method('tableExists')->willReturn(true);
        $db->method('getQueryBuilder')->willReturn($query);
        return $db;
    }

    public function testInitialSchemaUsesTheExpectedKeysAndDoesNotRecreateExistingTables(): void {
        $schema = $this->createStub(ISchemaWrapper::class);
        $schema->method('hasTable')->willReturn(false);
        $table = new Table('folderdrop_portals');
        $schema->method('createTable')->willReturn(class_exists(\OC\DB\Schema\Table::class) ? new \OC\DB\Schema\Table($table) : $table);
        $migration = new Version0001Date20261201000000();
        self::assertSame($schema, $migration->changeSchema($this->createStub(IOutput::class), fn() => $schema, []));
        self::assertSame(['token_hash', 'owner_uid', 'payload'], array_keys($table->getColumns()));
        self::assertSame(64, $table->getColumn('token_hash')->getLength());
        self::assertSame(['token_hash'], $table->getPrimaryKey()->getColumns());
        $existing = $this->createStub(ISchemaWrapper::class);
        $existing->method('hasTable')->willReturn(true);
        self::assertNull($migration->changeSchema($this->createStub(IOutput::class), fn() => $existing, []));
    }

    public function testOnlyMatchingRecordedSharesAreRevoked(): void {
        $valid = $this->share(); $valid->method('getNodeId')->willReturn(10);
        $foreign = $this->share(owner: 'bob'); $foreign->method('getNodeId')->willReturn(20);
        $changed = $this->share(); $changed->method('getNodeId')->willReturn(999);
        $nodes = [['id' => 10, 'shareId' => 'ocinternal:1'], ['id' => 20, 'shareId' => 'ocinternal:2'],
            ['id' => 30, 'shareId' => 'ocinternal:3'], ['id' => 40, 'shareId' => 'ocinternal:4'], ['id' => 50, 'shareId' => null]];
        $db = $this->database([['payload' => json_encode(['owner' => 'alice', 'nodes' => $nodes])]]);
        $manager = $this->createMock(IManager::class);
        $manager->expects(self::exactly(4))->method('getShareById')->willReturnCallback(static fn(string $id) => match ($id) {
            'ocinternal:1' => $valid, 'ocinternal:2' => $foreign, 'ocinternal:3' => $changed,
            'ocinternal:4' => throw new ShareNotFound(), default => throw new \LogicException('Unrecorded share requested'),
        });
        $manager->expects(self::once())->method('deleteShare')->with($valid);
        (new Version0002Date20261202000000($db, $manager))->preSchemaChange($this->createStub(IOutput::class), fn() => null, []);
    }

    public function testMalformedLegacyDataAbortsRatherThanGuessingWhichSharesToDelete(): void {
        $manager = $this->createMock(IManager::class);
        $manager->expects(self::never())->method('deleteShare');
        $migration = new Version0002Date20261202000000($this->database([['payload' => '{invalid']]), $manager);
        $this->expectException(\JsonException::class);
        $migration->preSchemaChange($this->createStub(IOutput::class), fn() => null, []);
    }

    public function testMissingLegacyTableDoesNotReadOrDeleteShares(): void {
        $db = $this->createMock(IDBConnection::class);
        $db->method('tableExists')->willReturn(false);
        $db->expects(self::never())->method('getQueryBuilder');
        $manager = $this->createMock(IManager::class);
        $manager->expects(self::never())->method('deleteShare');
        (new Version0002Date20261202000000($db, $manager))->preSchemaChange($this->createStub(IOutput::class), fn() => null, []);
    }

    public function testRetirementDropsOnlyTheLegacyTable(): void {
        $schema = $this->createMock(ISchemaWrapper::class);
        $schema->method('hasTable')->willReturn(true);
        $schema->expects(self::once())->method('dropTable')->with('folderdrop_portals');
        $migration = new Version0002Date20261202000000($this->createStub(IDBConnection::class), $this->createStub(IManager::class));
        self::assertSame($schema, $migration->changeSchema($this->createStub(IOutput::class), fn() => $schema, []));
    }
}
