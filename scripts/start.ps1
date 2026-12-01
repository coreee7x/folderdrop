$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
& (Join-Path $PSScriptRoot 'init-env.ps1')
docker compose config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Compose-Konfiguration ungueltig.' }
docker compose up -d --build --wait --wait-timeout 900
if ($LASTEXITCODE -ne 0) { throw 'Stack konnte nicht gestartet werden. Docker Desktop und Containerstatus pruefen.' }
docker compose exec -T -u www-data app php occ app:install memories
if ($LASTEXITCODE -ne 0) {
    docker compose exec -T -u www-data app php occ app:enable memories
    if ($LASTEXITCODE -ne 0) { throw 'Memories konnte nicht installiert/aktiviert werden.' }
}
docker compose exec -T -u www-data app php occ app:enable photos
if ($LASTEXITCODE -ne 0) { throw 'Photos konnte nicht aktiviert werden.' }
docker compose exec -T -u www-data app php occ background:cron
if ($LASTEXITCODE -ne 0) { throw 'Cron-Konfiguration fehlgeschlagen.' }
docker compose exec -T -u www-data app php occ config:system:set memories.vod.disable --type=boolean --value=true
if ($LASTEXITCODE -ne 0) { throw 'Memories-Konfiguration fehlgeschlagen.' }
& (Join-Path $PSScriptRoot 'install-app.ps1')
Write-Output 'Stack, Memories und native Ordnerauswahl bereit. Optional: node scripts/setup-demo.mjs'
