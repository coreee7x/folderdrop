<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
// Standalone metadata validation; no Nextcloud installation or credentials needed.
$directory = $argv[1] ?? __DIR__ . '/../apps/folderdrop';
$schema = $argv[2] ?? __DIR__ . '/../tools/schema/info.xsd';
libxml_use_internal_errors(true);
$xml = new DOMDocument();
if (!$xml->load($directory . '/appinfo/info.xml', LIBXML_NONET) || !$xml->schemaValidate($schema)) {
    foreach (libxml_get_errors() as $error) { fwrite(STDERR, trim($error->message) . PHP_EOL); }
    exit(1);
}
echo "App metadata conforms to the Nextcloud App Store schema.\n";
