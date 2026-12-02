# SPDX-FileCopyrightText: 2026 Finn Beck
# SPDX-License-Identifier: AGPL-3.0-or-later
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
if (Test-Path -LiteralPath '.env') {
    Write-Output '.env already exists and will be preserved.'
    exit 0
}
$port = 8080
while ($true) {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
    try { $listener.Start(); break } catch { $port++; if ($port -gt 8180) { throw 'No available test port found.' } }
    finally { $listener.Stop() }
}
$content = Get-Content -LiteralPath '.env.example' -Raw
$content = $content.Replace('HTTP_PORT=8080', "HTTP_PORT=$port")
foreach ($key in @('NC_ADMIN_PASSWORD','DB_PASSWORD','DB_ROOT_PASSWORD','REDIS_PASSWORD','ARCHIV_PASSWORD','LEITUNG1_PASSWORD','LEITUNG2_PASSWORD','UNBERECHTIGT_PASSWORD')) {
    $bytes = New-Object byte[] 24
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $password = -join ($bytes | ForEach-Object { $_.ToString('x2') })
    $content = $content.Replace("$key=", "$key=$password")
}
[System.IO.File]::WriteAllText((Join-Path $PWD '.env'), $content, [System.Text.UTF8Encoding]::new($false))
Write-Output "Created local .env with random passwords. URL: http://localhost:$port"
