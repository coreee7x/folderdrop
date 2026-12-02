# SPDX-FileCopyrightText: 2026 Finn Beck
# SPDX-License-Identifier: AGPL-3.0-or-later
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
& (Join-Path $PSScriptRoot 'init-env.ps1')
docker compose config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Invalid Compose configuration.' }
docker compose up -d --build --wait --wait-timeout 900
if ($LASTEXITCODE -ne 0) { throw 'Could not start the stack. Check Docker Desktop and the container status.' }
docker compose exec -T -u www-data app php occ app:install memories
if ($LASTEXITCODE -ne 0) {
    docker compose exec -T -u www-data app php occ app:enable memories
    if ($LASTEXITCODE -ne 0) { throw 'Could not install or enable Memories.' }
}
docker compose exec -T -u www-data app php occ app:enable photos
if ($LASTEXITCODE -ne 0) { throw 'Could not enable Photos.' }
docker compose exec -T -u www-data app php occ background:cron
if ($LASTEXITCODE -ne 0) { throw 'Cron configuration failed.' }
docker compose exec -T -u www-data app php occ config:system:set memories.vod.disable --type=boolean --value=true
if ($LASTEXITCODE -ne 0) { throw 'Memories configuration failed.' }
& (Join-Path $PSScriptRoot 'install-app.ps1')
Write-Output 'Stack, Memories and native folder selection are ready. Optional: node scripts/setup-demo.mjs'
