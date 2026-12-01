$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Invoke-DockerChecked {
    param([string[]]$DockerArguments)
    & docker @DockerArguments
    if ($LASTEXITCODE -ne 0) { throw 'Docker-Schritt der Sicherung fehlgeschlagen.' }
}
$destination = Join-Path $PWD ('backups/' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $destination -ErrorAction Stop | Out-Null
$maintenance = $false
try {
    Invoke-DockerChecked -DockerArguments @('compose','exec','-T','-u','www-data','app','php','occ','maintenance:mode','--on')
    $maintenance = $true
    Invoke-DockerChecked -DockerArguments @('compose','stop','cron','app')
    Invoke-DockerChecked -DockerArguments @('compose','exec','-T','db','sh','-c','MYSQL_PWD="$MARIADB_PASSWORD" mariadb-dump -u "$MARIADB_USER" --single-transaction --default-character-set=utf8mb4 --routines --triggers "$MARIADB_DATABASE" > /tmp/fotocloud-backup.sql')
    Invoke-DockerChecked -DockerArguments @('compose','cp','db:/tmp/fotocloud-backup.sql',(Join-Path $destination 'database.sql'))
    Invoke-DockerChecked -DockerArguments @('compose','run','--rm','--no-deps','-T','--volume',"${destination}:/backup",'--entrypoint','tar','app','-czf','/backup/nextcloud.tar.gz','-C','/var/www/html','.')
    Copy-Item -LiteralPath 'compose.yaml','Dockerfile','.env' -Destination $destination
    Get-ChildItem -LiteralPath $destination -File | Get-FileHash -Algorithm SHA256 |
        Select-Object @{Name='File';Expression={Split-Path $_.Path -Leaf}},Hash |
        ConvertTo-Json | Set-Content -LiteralPath (Join-Path $destination 'checksums.json') -Encoding utf8
    Write-Output "Sicherung erstellt: $destination"
} finally {
    if ($maintenance) {
        # start statt up: app ist im gesicherten Wartungsmodus absichtlich unhealthy.
        & docker compose start app
        if ($LASTEXITCODE -eq 0) {
            & docker compose exec -T -u www-data app php occ maintenance:mode --off
            if ($LASTEXITCODE -ne 0) { Write-Warning 'Wartungsmodus bitte manuell deaktivieren.' }
        }
        & docker compose start cron
    }
}
