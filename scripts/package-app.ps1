# SPDX-FileCopyrightText: 2026 Finn Beck
# SPDX-License-Identifier: AGPL-3.0-or-later
param([switch]$Unsigned, [string]$PrivateKey, [string]$Certificate)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
$arguments = @('scripts/package-app.mjs')
if ($Unsigned -or (-not $PrivateKey -and -not $Certificate)) { $arguments += '--unsigned' }
else { $arguments += @('--key', $PrivateKey, '--certificate', $Certificate) }
& node @arguments
if ($LASTEXITCODE -ne 0) { throw 'Could not create the app package.' }
