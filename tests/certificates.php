<?php
/**
 * SPDX-FileCopyrightText: 2026 Finn Beck
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
declare(strict_types=1);

function identity(string $name): array {
    $key = openssl_pkey_new(['private_key_type' => OPENSSL_KEYTYPE_RSA, 'private_key_bits' => 2048]);
    $csr = openssl_csr_new(['commonName' => $name], $key, ['digest_alg' => 'sha256']);
    if ($key === false || $csr === false) { throw new RuntimeException('Could not generate synthetic signing fixtures.'); }
    openssl_pkey_export($key, $pem);
    return [$key, $csr, $pem];
}
[$caKey, $caCsr] = identity('FolderDrop synthetic test CA');
$ca = openssl_csr_sign($caCsr, null, $caKey, 1, ['digest_alg' => 'sha256', 'x509_extensions' => 'v3_ca']);
[$key, $csr, $private] = identity('folderdrop');
$issued = openssl_csr_sign($csr, $ca, $caKey, 1, ['digest_alg' => 'sha256']);
$self = openssl_csr_sign($csr, null, $key, 1, ['digest_alg' => 'sha256']);
if ($issued === false || $self === false) { throw new RuntimeException('Could not sign synthetic certificates.'); }
openssl_x509_export($issued, $certificate);
openssl_x509_export($self, $selfSigned);
echo json_encode(['private' => $private, 'certificate' => $certificate, 'selfSigned' => $selfSigned], JSON_THROW_ON_ERROR);
