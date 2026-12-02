# SPDX-FileCopyrightText: 2026 Finn Beck
# SPDX-License-Identifier: AGPL-3.0-or-later
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
docker compose cp './apps/folderdrop' app:/var/www/html/custom_apps/
if ($LASTEXITCODE -ne 0) { throw 'Could not copy the app files.' }
# Remove only obsolete files from our previous portal implementation.
docker compose exec -T -u root app php -r 'foreach (["lib/Controller/PageController.php", "lib/Controller/PortalController.php", "lib/Service/PortalService.php", "templates/main.php", "js/main.js", "appinfo/uninstall.php", "js/sharing.css"] as $file) { $path = "/var/www/html/custom_apps/folderdrop/" . $file; if (is_file($path) && !unlink($path)) { exit(1); } }'
if ($LASTEXITCODE -ne 0) { throw 'Could not remove the obsolete portal files.' }
docker compose exec -T -u root app chown -R www-data:www-data /var/www/html/custom_apps/folderdrop
if ($LASTEXITCODE -ne 0) { throw 'Could not set app file permissions.' }
docker compose exec -T -u www-data app php occ app:enable folderdrop
if ($LASTEXITCODE -ne 0) { throw 'Could not enable the app.' }
docker compose exec -T -u www-data app php occ upgrade
if ($LASTEXITCODE -ne 0) { throw 'App database migration failed.' }
# Apache OPcache may retain previous PHP code after copying a new app version.
docker compose restart app
if ($LASTEXITCODE -ne 0) { throw 'Could not restart the app container.' }
docker compose up -d --wait --wait-timeout 180 app
if ($LASTEXITCODE -ne 0) { throw 'Nextcloud is not ready after app installation.' }
$portLine = Get-Content -LiteralPath '.env' | Where-Object { $_ -match '^HTTP_PORT=\d+$' } | Select-Object -First 1
$port = if ($portLine) { $portLine.Split('=', 2)[1] } else { '8080' }
Write-Output "Folder selection installed. Share one of your folders in Files: http://localhost:$port/index.php/apps/files/"
