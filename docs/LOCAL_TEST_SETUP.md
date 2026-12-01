# Pfadfinder-FotoCloud – lokales Testprojekt

Nextcloud mit Memories, MariaDB, Redis und Cron in Docker Desktop. Nur `127.0.0.1` wird veröffentlicht. Daten liegen in zwei benannten Docker-Volumes, nicht im Windows-Projektordner. Es werden ausschließlich selbst erzeugte, einfarbige JPEG-Testbilder verwendet; keine Kinderfotos und keine GPS-Daten.

Die eigene Nextcloud-App **Hochladen mit Ordnerauswahl 0.2.0** erweitert jetzt den normalen Teilen-Dialog: öffentliche Ordnerlinks können eine Ordnerauswahl mit ausschließlich Upload-Recht erhalten. Die separate Portalverwaltung wurde entfernt. Öffnen: [Nextcloud-Dateien](http://localhost:8080/index.php/apps/files/) → Ordner teilen → Benutzerdefinierte Berechtigungen → Erweiterte Einstellungen → **Hochladen mit Ordnerauswahl**. [App-Anleitung](../apps/folderdrop/README.md), [Prüfprotokoll](../APP-TESTERGEBNISSE.md), [Hetzner-Prüfung](../HETZNER.md).

## Start und Anmeldung

Voraussetzungen: Docker Desktop mit Linux-Containern, Docker Compose und PowerShell. Für die optionalen Demo-/Abnahmeskripte zusätzlich Node.js ab 22 (keine npm-Pakete). Auf diesem Rechner: Windows 11 Pro / AMD64, Docker 29.9.3, Compose 5.7.0. Docker standen bei Einrichtung ca. 15,2 GiB RAM zur Verfügung, Laufwerk C: ca. 21,5 GiB freier Platz. Docker benötigt für diesen Test grob 4 GiB RAM und 10–20 GB freien Speicher; dies sind Richtwerte.

Im Projektordner:

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/start.ps1
node scripts/setup-demo.mjs
```

`ExecutionPolicy Bypass` gilt nur für den gestarteten Prozess; es wird keine systemweite Richtlinie verändert. Das Startskript erzeugt `.env` einmalig, wählt bei der Ersterzeugung einen freien Port ab 8080, baut das Image und wartet auf die Bereitschaft der Dienste. Anschließend installiert/aktiviert es Memories und Photos und stellt Hintergrundjobs auf Cron. Bestehende `.env` und Konten bleiben bei erneutem Aufruf erhalten. Bei einem späteren Portkonflikt `HTTP_PORT` in `.env` ändern und erneut starten.

Aktuelle URL: **http://localhost:8080**. Der tatsächliche Port steht in `.env` unter `HTTP_PORT`.

| Konto | Zweck | Passwortschlüssel in `.env` |
| --- | --- | --- |
| `admin` | Einrichtung, nicht für tägliche Fotoarbeit | `NC_ADMIN_PASSWORD` |
| `archiv` | Eigentümer des Fotoarchivs | `ARCHIV_PASSWORD` |
| `test-leitung1` | persönlicher Zugang, Gruppe `foto-team` | `LEITUNG1_PASSWORD` |
| `test-leitung2` | persönlicher Zugang, Gruppe `foto-team` | `LEITUNG2_PASSWORD` |
| `test-unberechtigt` | Negativtest ohne Archivfreigabe | `UNBERECHTIGT_PASSWORD` |

Die Datei `.env` lokal im Editor öffnen. Passwörter werden nicht im Bericht oder in Skriptausgaben angezeigt. `.env`, lokale Links und Backups sind in Git und im Docker-Build-Kontext ausgeschlossen. Änderungen der initialen Passwörter in `.env` ändern keine bereits angelegten Nextcloud-/Datenbankkonten. Bei solchen Änderungen Konten ausdrücklich über Nextcloud verwalten. Der Projektordner liegt unter OneDrive; `.gitignore` verhindert keine OneDrive-Synchronisierung der `.env` oder von Backups. Für vertrauliche Daten einen nicht synchronisierten lokalen Ordner verwenden.

Die Kerninstallation lässt sich auch direkt starten:

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/init-env.ps1
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 900
```

Dieser Compose-Befehl startet die Infrastruktur. Memories, Cron-Konfiguration und Demo werden durch die oben genannten Einrichtungsskripte ergänzt. Keine vollständige Ausgabe von `docker compose config` verwenden: sie enthält die aufgelösten Passwörter.

## Versionen und Aufbau

Stand: 01.12.2026. Image-Tags wurden über Registry-Manifeste auf Verfügbarkeit und Linux/AMD64-Unterstützung geprüft.

| Komponente | Auswahl |
| --- | --- |
| Nextcloud | `nextcloud:35.0.3-apache` |
| PHP | 8.5.13 aus dem Nextcloud-Image |
| MariaDB | `mariadb:11.4` (stabile LTS-Reihe), tatsächlich 11.4.14 |
| Redis | `redis:7-alpine` (stabile 7er-Reihe), tatsächlich 7.4.12 |
| Memories | 11.1.4, durch den App Store installiert |
| FFmpeg / FFprobe | 7.1.5 aus Debian 13 |
| ExifTool | 13.25 |

MariaDB/Redis sind auf eine stabile Reihe festgelegt; diese Tags erhalten Patchupdates. Nextcloud ist auf eine Patchversion festgelegt. Für bytegenaue Wiederholbarkeit nach bewusster Aktualisierung Registry-Digests festhalten. Keine unkontrollierten Hauptversionssprünge: Nextcloud wird jeweils nur um eine Hauptversion aktualisiert; vorher Backup erstellen und App-Kompatibilität erneut prüfen.

`app` baut das lokale Image; `cron` verwendet genau dieses Image ohne separaten Build. Cron startet erst nach dem erfolgreichen Nextcloud-Healthcheck. MariaDB und Redis veröffentlichen keine Host-Ports. Der Cron-Healthcheck prüft den laufenden Hauptprozess und die Installation; den tatsächlichen Joblauf zusätzlich über `lastcron` prüfen. Protokolle von App/Cron sind begrenzt. Es gibt keine GPU-, KI-, Gesichtserkennungs- oder Ortsdaten-Einrichtung. Videotranscoding ist ausdrücklich deaktiviert.

## Demo und Rechte

```text
Pfadfinder-Fotoarchiv/
├── 2026/
│   ├── 2026-05-23_Pfingstlager/Test-Pfingsten.jpg
│   ├── 2026-08-01_Sommerlager/Test-Sommer.jpg
│   └── Gruppenstunden/Test-Gruppe.jpg
└── 2027/
    ├── Winterlager/
    └── Gruppenstunden/
```

Eigentümer ist `archiv`. Die Gruppe `foto-team` erhält Lesen, Anlegen, Ändern und Löschen (Rechtewert 15), aber keine Weiterfreigabe. Nur die beiden Leitungskonten gehören dieser Gruppe an. Team Folders wird für diesen Test nicht benötigt. Neue Uploads werden durch Memories automatisch indexiert; es gibt keinen zusätzlichen periodischen Indexjob.

Ein **File Drop mit ausschließlich Anlegen-Recht (4)** liegt auf dem Sommerlagerordner und läuft nach sieben Tagen ab. Der Link steht lokal in `local/demo-links.json`. Es gibt keinen Versand und keine Internetfreigabe. Ohne Passwort ist der Link selbst das Zugangsgeheimnis. Ein localhost-Link funktioniert ausschließlich auf diesem Rechner. In der Datei-App als `archiv` den Ordner → Teilen öffnen, um den Upload-Link zu ändern oder zu deaktivieren. Bei einer neuen Freigabe ausdrücklich „Dateiablage / Nur Hochladen“ wählen, nicht eine normale bearbeitbare Freigabe.

### Ordnerauswahl beim anonymen Upload

In Nextcloud 35.0.3 bietet ein öffentlicher File Drop keine Navigation durch vorhandene Unterordner. Der Server sperrt auch `PROPFIND` (Ordnerauflistung) mit HTTP 405. Leserecht am normalen Freigabelink würde zusätzlich Dateien sichtbar/lesbar machen. „Download verbergen“ ist kein Ersatz für diese Zugriffsbeschränkung.

Für „Ordner auswählen, aber keine Fotos sehen“ ist die App **Hochladen mit Ordnerauswahl** in `apps/folderdrop` implementiert und lokal installiert. Sie ergänzt eine Checkbox in den erweiterten Einstellungen normaler Linkfreigaben und verwendet denselben `/s/…`-Link. Gäste navigieren durch Unterordner und laden in das gewählte Ziel hoch, ohne Dateien zu sehen. Passwort, Ablaufdatum und Widerruf laufen über Nextcloud. Beim Aktivieren werden ausschließlich Erstellen-Rechte (4) gesetzt; neue Ordner erscheinen automatisch. Es entstehen keine zusätzlichen Ziel-Links und keine separate Portalverwaltung. Vor dem Weitergeben erfolgreich speichern. Details und Grenzen in der App-Anleitung.

Quellen: [öffentliche Freigabemodi](https://docs.nextcloud.com/server/stable/user_manual/en/files/sharing.html), [File-Drop-Serverimplementierung](https://github.com/nextcloud/server/blob/v35.0.3/apps/dav/lib/Files/Sharing/FilesDropPlugin.php), [Ordneruploads im Nextcloud-Projekt](https://github.com/nextcloud/server/issues/15921).

## Prüfen

```powershell
docker compose ps
docker compose exec -T -u www-data app php occ status
docker compose exec -T -u www-data app php occ app:list
docker compose exec -T app ffmpeg -version
docker compose exec -T app ffprobe -version
docker compose exec -T -u www-data app php occ config:app:get core backgroundjobs_mode
docker compose exec -T -u www-data app php occ config:app:get core lastcron
docker compose logs --tail 30 cron
node scripts/verify.mjs
```

Die automatische Abnahme prüft Archivzugriff, Schreiben, Download, Umbenennen/Verschieben und Löschen eigener temporärer Dateien mit beiden Leitungskonten; verweigerten Zugriff des unberechtigten Kontos; Memories-Zeitleiste, EXIF-Daten und Vorschauen für beide Leitungskonten; privates Album mit Bild; JPEG-Neucodierung als Kopie mit bytegleichem Original; anonymen Upload per öffentlichem WebDAV und dessen automatische Indexierung; Verbot von Auflisten, Lesen und Löschen; Erhalt des Originals beim gleichnamigen Upload; und Sperre nach Deaktivieren des Testlinks. Sie erstellt dazu einen eigenen `Abnahme-...`-Ordner, lässt dessen Testbilder zur Sichtkontrolle stehen und deaktiviert dessen Link. Der dauerhafte Demo-Link bleibt bestehen. Ergebnis: `local/verification.json`.

Sichtkontrolle im Browser (nur als bestanden werten, wenn tatsächlich ausgeführt):

1. Als `test-leitung1` anmelden, „Dateien“ öffnen und `Pfadfinder-Fotoarchiv` prüfen. Danach über das App-Menü „Memories“ öffnen. Das Demoskript setzt den freigegebenen Archivordner bereits als Fotoordner. Falls ein Einrichtungsdialog erscheint, diesen Ordner auswählen. Datiert sind die Beispielbilder auf 23.05., 01.08. und 20.11.2026.
2. Vorschauen und chronologische Zeitleiste prüfen; ein Bild öffnen, Aufnahmedatum und Download kontrollieren. Mit `test-leitung2` wiederholen. Memories → Ordner bei Bedarf auch für dieses Konto konfigurieren.
3. Als `archiv` „Fotos“ bzw. Memories → Alben öffnen. Das Demoskript legt `Vereins-Testalbum` mit einem Bild an. Ohne separate Albumfreigabe bleibt dieses Album für andere Konten unsichtbar, auch wenn sie die zugrunde liegenden Archivdateien lesen können. Bei Bedarf ein eigenes Album im Leitungskonto anlegen und die gewünschte Sichtbarkeit prüfen.
4. Den Link aus `local/demo-links.json` im privaten Fenster öffnen. Upload-Oberfläche ohne vorhandene Dateiliste prüfen und ein harmloses Bild hochladen. Danach im Leitungskonto kontrollieren, dass es in Memories erscheint.
5. In „Dateien“ ein Testbild umbenennen und in einen anderen Testordner verschieben. Bearbeitungsfunktion des Bildbetrachters prüfen, falls angeboten. Memories ist primär Galerie/Metadatenverwaltung, kein vollständiger Bildeditor. Vor einem Bearbeitungstest eine Kopie anlegen; Originalerhalt durch Download/Dateiversionen prüfen, nicht voraussetzen. Die automatischen Tests belegen keine verlustfreie Bildbearbeitung.
6. Als `admin` → Verwaltungseinstellungen → Memories die Anforderungen prüfen. Keine Ortsdaten-Datenbank oder Gesichtserkennung aktivieren. Vorhandene Bilder bei Bedarf einmalig interaktiv indexieren:

```powershell
docker compose exec -u www-data app php occ memories:index
```

Die aktive Nextcloud-Cron-Ausführung erfolgt alle fünf Minuten. Ein steigender Unix-Zeitwert `core lastcron` nach einem natürlichen Intervall bestätigt den Lauf. Ein gestarteter Container allein belegt ihn nicht.

Die ausgeführten Tests einschließlich Backup und Restore stehen in [TESTERGEBNISSE.md](../TESTERGEBNISSE.md). Der geprüfte Restore-Stack `pfadfinder-fotocloud-restore` ist gestoppt; seine separaten Volumes wurden für Nachprüfungen erhalten.

Persistenztest (ohne Löschen von Volumes):

```powershell
docker compose down
docker compose up -d --wait --wait-timeout 900
docker compose exec -T -u www-data app php occ status
```

Optional vor dem Stoppen `node scripts/persistence.mjs before` und nach dem Start `node scripts/persistence.mjs after` ausführen. Das vergleicht Bildhash, Konten, Gruppenmitgliedschaft sowie Freigaben/Rechte und schreibt `local/persistence-result.json`.

Anschließend anmelden und Archiv, Benutzer, Freigaben und ein Testbild erneut prüfen. `TESTERGEBNISSE.md` unterscheidet tatsächlich geprüfte Punkte von offenen Sichtprüfungen.

## Stoppen und erneut starten

```powershell
docker compose stop
docker compose start
```

Alternativ `docker compose down` und später `docker compose up -d`: benannte Volumes bleiben erhalten. Docker Desktop muss laufen.

## Konsistentes Backup

Docker-Volumes sind keine Backups. Für diesen lokalen Test erzeugt das folgende Skript eine konsistente Sicherung: Wartungsmodus einschalten, App und Cron stoppen, laufende MariaDB logisch sichern, komplettes Nextcloud-Volume einschließlich Daten, Konfiguration und Apps archivieren, Compose/Dockerfile/`.env` mitnehmen und den Betrieb wieder aufnehmen.

```powershell
pwsh -NoProfile -ExecutionPolicy Bypass -File scripts/backup.ps1
```

Ergebnis: `backups/<Zeitstempel>/database.sql`, `nextcloud.tar.gz`, Konfigurationsdateien und SHA-256-Prüfsummen. Kein SQL-Piping über Windows PowerShell, da dabei Zeichenkodierung/Binärdaten beschädigt werden können. Eine abgebrochene Sicherung ist nicht gültig; alle Dateien und Prüfsummen kontrollieren. Das lokale Backup enthält **Klartextpasswörter und Nutzdaten**. Für späteren Betrieb auf unabhängigen verschlüsselten Speicher kopieren, getrennte Backup-Zugangsdaten verwenden, täglich sichern, z. B. 30 Tage aufbewahren und die Wiederherstellung regelmäßig in einer getrennten Umgebung testen.

## Wiederherstellung

In einem **neuen, leeren Projektordner** mit eigenen Volumes testen. Niemals einen Restore ungeprüft über bestehende Daten ausführen. Dieselbe Nextcloud-/MariaDB-Version wie im Backup verwenden; Prüfsummen kontrollieren. Die folgenden Befehle setzen eine PowerShell im neuen Projektordner voraus:

1. Projektdateien und gesicherte `.env` übernehmen. Sicherungspfad absolut setzen, z. B. `$backup = 'C:\Pfad\zum\Backup'`. Einen freien `HTTP_PORT`, etwa 8081, in der kopierten `.env` setzen.
2. Compose-Projektname für **jeden** Restore-Befehl abweichend angeben. Dadurch werden eigene Volumes erzeugt:

```powershell
docker compose -p pfadfinder-fotocloud-restore build app
docker compose -p pfadfinder-fotocloud-restore up -d --wait db redis
docker compose -p pfadfinder-fotocloud-restore run --rm --no-deps -T --volume "${backup}:/backup:ro" --entrypoint tar app -xzf /backup/nextcloud.tar.gz -C /var/www/html
docker compose -p pfadfinder-fotocloud-restore cp "$backup/database.sql" db:/tmp/restore.sql
docker compose -p pfadfinder-fotocloud-restore exec -T db sh -c 'MYSQL_PWD="$MARIADB_PASSWORD" mariadb -u "$MARIADB_USER" "$MARIADB_DATABASE" < /tmp/restore.sql'
docker compose -p pfadfinder-fotocloud-restore up -d app
docker compose -p pfadfinder-fotocloud-restore exec -T -u www-data app php occ maintenance:mode --off
docker compose -p pfadfinder-fotocloud-restore exec -T -u www-data app php occ maintenance:data-fingerprint
docker compose -p pfadfinder-fotocloud-restore exec -T -u www-data app php occ config:system:set overwrite.cli.url --value=http://localhost:8081
docker compose -p pfadfinder-fotocloud-restore up -d --wait --wait-timeout 900
```

Der gesicherte Wartungsmodus wird vor dem abschließenden Healthcheck ausgeschaltet. Auf dem Restore-Port anmelden, Nutzer, Rechte, Bilder, Memories, Upload-Link und Cron prüfen. Links nach Restore neu prüfen/gegebenenfalls neu erzeugen. Einen Restore erst nach erfolgreicher Funktionsprüfung als gelungen protokollieren.

## Vollständig löschen – nur nach ausdrücklicher Zustimmung

Das Projekt führt keine Volume-Löschung aus. Vollständiges Löschen würde mit `docker compose down --volumes` beide Projekt-Volumes und damit Fotos, Konten, Apps und Datenbank unwiederbringlich entfernen. Diesen Befehl nur nach ausdrücklicher Zustimmung und geprüftem Backup separat ausführen. Projektdateien und externe Sicherungen würden dabei erhalten bleiben. Kein allgemeines `docker system prune --volumes` verwenden.

## Späterer Betrieb oder Umzug

Dies ist ein lokaler Funktionstest. Für echte Vereinsfotos müssen Rechtsgrundlage/Einwilligungen, Rollen, Löschfristen, HTTPS, 2FA, Updates und Verträge mit Hosting-/Backup-Anbietern geklärt werden. Gesichts-, KI- und Standortfunktionen sind hier nicht eingerichtet. Produktive Upload-Links brauchen außerdem Quoten, zeitliche Grenzen und Missbrauchsschutz.

Vor Managed Nextcloud App-Verfügbarkeit, kompatible Memories-Version, FFmpeg/FFprobe, Backup-Umfang, Restore-Möglichkeiten, Serverstandort, AVV und aktuelle Gesamtkosten bestätigen. Es wurde kein Hosting gekauft, kein VPS angesprochen und nichts öffentlich bereitgestellt. Ein Managed-Angebot muss den Docker-Stack nicht übernehmen können: gegebenenfalls nur Fotos/Ordner per WebDAV übertragen, Konten und Freigaben neu anlegen und EXIF-Daten/Ordnerstruktur stichprobenartig prüfen.

## Offizielle Quellen und Abweichungen vom Entwurf

- [Memories Installation](https://memories.gallery/install/) und [Konfiguration](https://memories.gallery/config/): Nextcloud ab 34, PHP ab 8.3, Datenbank, verteilter Cache, FFmpeg/FFprobe; neue Uploads werden automatisch indexiert.
- [Memories App Store](https://apps.nextcloud.com/apps/memories): tatsächliche Kompatibilität durch erfolgreiche Installation ohne `--force` geprüft.
- [Nextcloud Docker](https://github.com/nextcloud/docker) und [veröffentlichte Versionen](https://raw.githubusercontent.com/nextcloud/docker/master/versions.json).
- [Nextcloud Systemanforderungen](https://docs.nextcloud.com/server/stable/admin_manual/installation/system_requirements.html): MariaDB 11.4 ist unterstützt.
- [File Drop](https://docs.nextcloud.com/server/stable/user_manual/de/files/file_drop.html), [Freigabe-API/Rechte](https://docs.nextcloud.com/server/stable/developer_manual/client_apis/OCS/ocs-share-api.html), [Compose-Startreihenfolge](https://docs.docker.com/compose/how-tos/startup-order/).

Gegenüber dem Entwurf: aktuelle stabile Nextcloud-Patchversion 35.0.3; ExifTool zusätzlich installiert; Cron wartet auf die abgeschlossene Installation; derselbe App-Build wird wiederverwendet; lokale Setup-/Abnahmeskripte und ein konsistentes Backupskript ergänzt. Die App-Store-Webseite war vom Recherchewerkzeug nicht abrufbar; die installierte App und ihre tatsächlichen Abhängigkeiten wurden direkt im laufenden Container geprüft.
