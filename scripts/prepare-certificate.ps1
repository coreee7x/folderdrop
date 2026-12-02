# SPDX-FileCopyrightText: 2026 Finn Beck
# SPDX-License-Identifier: AGPL-3.0-or-later
$ErrorActionPreference = 'Stop'
$repositoryRoot = Split-Path $PSScriptRoot -Parent
$directory = Join-Path $repositoryRoot 'local/signing'
New-Item -ItemType Directory -Force -Path $directory | Out-Null
$keyPath = Join-Path $directory 'folderdrop.key'
$csrPath = Join-Path $directory 'folderdrop.csr'
$rsa = [Security.Cryptography.RSA]::Create(4096)
try {
    if (Test-Path -LiteralPath $keyPath) { $rsa.ImportFromPem([IO.File]::ReadAllText($keyPath)) }
    else { [IO.File]::WriteAllText($keyPath, $rsa.ExportPkcs8PrivateKeyPem(), [Text.UTF8Encoding]::new($false)) }
    if (-not (Test-Path -LiteralPath $csrPath)) {
        $request = [Security.Cryptography.X509Certificates.CertificateRequest]::new('CN=folderdrop', $rsa, [Security.Cryptography.HashAlgorithmName]::SHA256, [Security.Cryptography.RSASignaturePadding]::Pkcs1)
        [IO.File]::WriteAllText($csrPath, $request.CreateSigningRequestPem(), [Text.UTF8Encoding]::new($false))
    }
} finally { $rsa.Dispose() }
Write-Output "Public certificate request: $csrPath"
Write-Output 'Private signing key retained only in ignored local/signing. No request has been submitted.'
