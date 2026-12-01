$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
docker compose cp './apps/folderdrop' app:/var/www/html/custom_apps/
if ($LASTEXITCODE -ne 0) { throw 'App-Dateien konnten nicht kopiert werden.' }
# Remove only obsolete files from our previous portal implementation.
docker compose exec -T -u root app php -r 'foreach (["lib/Controller/PageController.php", "lib/Controller/PortalController.php", "lib/Service/PortalService.php", "templates/main.php", "js/main.js", "appinfo/uninstall.php", "js/sharing.css"] as $file) { $path = "/var/www/html/custom_apps/folderdrop/" . $file; if (is_file($path) && !unlink($path)) { exit(1); } }'
if ($LASTEXITCODE -ne 0) { throw 'Alte Portaldateien konnten nicht entfernt werden.' }
docker compose exec -T -u root app chown -R www-data:www-data /var/www/html/custom_apps/folderdrop
if ($LASTEXITCODE -ne 0) { throw 'App-Dateirechte konnten nicht gesetzt werden.' }
docker compose exec -T -u www-data app php occ app:enable folderdrop
if ($LASTEXITCODE -ne 0) { throw 'App konnte nicht aktiviert werden.' }
docker compose exec -T -u www-data app php occ upgrade
if ($LASTEXITCODE -ne 0) { throw 'App-Datenbankmigration fehlgeschlagen.' }
# Apache OPcache may retain previous PHP code after copying a new app version.
docker compose restart app
if ($LASTEXITCODE -ne 0) { throw 'App-Container konnte nicht neu gestartet werden.' }
docker compose up -d --wait --wait-timeout 180 app
if ($LASTEXITCODE -ne 0) { throw 'Nextcloud ist nach der App-Installation nicht bereit.' }
$portLine = Get-Content -LiteralPath '.env' | Where-Object { $_ -match '^HTTP_PORT=\d+$' } | Select-Object -First 1
$port = if ($portLine) { $portLine.Split('=', 2)[1] } else { '8080' }
Write-Output "Ordnerauswahl installiert. In Dateien einen eigenen Ordner teilen: http://localhost:$port/index.php/apps/files/"
