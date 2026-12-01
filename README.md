# FolderDrop

**Ordner auswählen und Dateien hochladen, ohne vorhandene Dateien zu sehen.**

FolderDrop ergänzt den normalen Teilen-Dialog von Nextcloud um **Hochladen mit Ordnerauswahl**. Der öffentliche Link bleibt derselbe. Gäste öffnen vorhandene Unterordner und laden direkt in das gewählte Ziel hoch. Die Freigabe behält ausschließlich Erstellen-Recht; vorhandene Dateien, Vorschauen und Downloads bleiben verborgen.

## Funktionen

- Erweiterung der nativen Freigabeeinstellungen, ohne Nextcloud-Core-Patch.
- Ordnernavigation mit Pfadnavigation und Mehrfach-Dateiauswahl.
- Native Passwörter, Ablaufdatum und Link-Widerruf.
- Upload über Nextcloud Public DAV, Fortschritt und getrennte Rückmeldungen pro Datei.
- Keine Telemetrie, keine externe Upload-Plattform, keine zusätzliche Datenbanktabelle.

## Voraussetzungen und Status

Vorbereitete Version **0.2.1**, Nextcloud **35**, PHP **8.3+**. Die Sharing-Oberfläche ist derzeit deutsch. Die Veröffentlichung und das von Nextcloud ausgestellte Signierungszertifikat stehen noch aus; dies ist keine bereits im App Store verfügbare Version.

Eigene Ordner und öffentliche Links werden unterstützt. Für Team Folders und weitergeteilte fremde Ordner gibt es keine Unterstützung. Uploads erfolgen ohne Chunking oder Wiederaufnahme. Vor dem Verteilen eines Links die erfolgreiche Speicherung abwarten.

## Verwendung

**Dateien → eigenen Ordner teilen → öffentlichen Link bearbeiten → Benutzerdefinierte Berechtigungen → Erweiterte Einstellungen → Hochladen mit Ordnerauswahl → Freigabe aktualisieren.**

Passwort und Ablaufdatum im selben nativen Dialog setzen. Die Passwortregeln stammen von der jeweiligen Nextcloud; in der lokalen Testinstanz gelten mindestens 10 Zeichen. Ein Ausschalten der Option allein fügt kein Leserecht hinzu.

[Bedienung](apps/folderdrop/README.md) · [Administration und Installation](docs/ADMIN.md) · [Sicherheit und Datenschutz](SECURITY.md)

## Entwicklung und Prüfung

```sh
npm ci --prefix tools/folderdrop-ui
npm run build --prefix tools/folderdrop-ui
node scripts/check-release.mjs
node scripts/ci-app.mjs
node scripts/package-app.mjs --unsigned
```

Node.js 22+ und Docker Compose sind für Entwicklung und Tests erforderlich. Der Nextcloud-Server benötigt keinen Node.js-Prozess. Der Integrationstest erstellt eine getrennte frische Instanz mit synthetischen Testdateien; das Entwicklungsarchiv wird nicht verwendet. Danach werden Testcontainer gestoppt; Volumes bleiben für Nachprüfungen erhalten.

[Mitwirken](CONTRIBUTING.md) · [Ausgeführte Release-Prüfungen](docs/VALIDATION.md) · [Release und App Store](docs/RELEASING.md)

## Lokale FotoCloud-Testumgebung

Dieses Repository enthält zusätzlich den bisherigen Docker-Testaufbau mit MariaDB, Redis, Cron und Memories. Dessen ursprüngliche Anleitung und Prüfberichte bleiben verfügbar: [lokaler Testaufbau](docs/LOCAL_TEST_SETUP.md), [Stack-Prüfungen](TESTERGEBNISSE.md), [frühere App-Prüfungen](APP-TESTERGEBNISSE.md). Zugangsdaten, Testdateien, Backups, Archive und private Signierschlüssel sind von Git ausgeschlossen.

Für Hetzner Storage Share muss die Installation über den App Store möglich sein und die Instanzversion passen; eine private Installation ist bislang nicht bestätigt. [Hetzner-Prüfung](HETZNER.md)

## Lizenz und Kontakt

[AGPL-3.0-or-later](LICENSE). Gebündelte Bibliotheken behalten ihre [Lizenzhinweise](apps/folderdrop/THIRD_PARTY_NOTICES.md). Fehler und Fragen: https://github.com/coreee7x/folderdrop/issues. Der Code und die Dokumentation wurden mit Codex-Unterstützung entwickelt; die öffentliche Einreichung und persönliche Prüfung liegen beim Maintainer.
