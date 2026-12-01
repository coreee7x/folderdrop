# Tatsächlich ausgeführte Prüfungen

Stand: 01.12.2026, 20:07 Uhr (Europe/Berlin). Test ausschließlich auf diesem Rechner mit synthetischen JPEGs. Hauptprojekt: `pfadfinder-fotocloud`, URL: http://localhost:8080.

Aktueller App-Stand: **Hochladen mit Ordnerauswahl 0.2.0** ist im nativen Teilen-Dialog installiert. Die vorherige Portalvariante wurde ersetzt; aktuelle App- und Browserprüfungen stehen in [APP-TESTERGEBNISSE.md](APP-TESTERGEBNISSE.md). Die nachfolgenden ursprünglichen Stack-Prüfungen bleiben als früherer Prüfstand dokumentiert.

## Installation und Funktionen

- Nextcloud 35.0.3 / PHP 8.5.13, Memories 11.1.4 ohne erzwungene Kompatibilität installiert. Die installierte App verlangt Nextcloud 34–35 und PHP ab 8.3.
- Tatsächliche Datenbank: MariaDB 11.4.14. Tatsächlicher Cache: Redis 7.4.12. FFmpeg/FFprobe 7.1.5 und ExifTool 13.25 im gemeinsamen App-/Cron-Image geprüft.
- App, MariaDB, Redis und Cron melden `healthy`. Einziger veröffentlichter Host-Port des Hauptprojekts: `127.0.0.1:8080`.
- Cron läuft automatisch: `core lastcron` stieg ohne weiteren manuellen Aufruf von `1796151601` auf `1796151901` (01.12.2026, 20:00:01 auf 20:05:01 Uhr). Ein manueller Cron-Durchlauf war zuvor ebenfalls erfolgreich.
- Archiv-Eigentümer `archiv`, zwei persönliche Leitungskonten in `foto-team` sowie `test-unberechtigt` angelegt. Zugangsdaten ausschließlich in `.env`.
- 15 automatische Abnahmefälle bestanden; Details in `local/verification.json`.

| Prüfung | Beobachtung |
| --- | --- |
| Rechte beider Leitungskonten | Archiv lesen, Datei anlegen/herunterladen, umbenennen/verschieben und eigene Testdatei löschen erfolgreich |
| Unberechtigtes Konto | Archiv nicht zugänglich |
| Memories für beide Leitungskonten | Geteilte Fotos in chronologischer Tagesfolge, korrekte EXIF-Aufnahmedaten und Bildvorschauen per API verfügbar |
| Album | `Vereins-Testalbum` mit einem Bild angelegt; andere Konten sehen das Album ohne separate Albumfreigabe nicht |
| Bildbearbeitung | Memories/VIPS codiert ein synthetisches JPEG mit Qualität 20 als Kopie neu; Original bleibt bytegleich erhalten |
| Anonymer Upload | Öffentliches WebDAV ohne Benutzerkonto speichert Bild im Zielordner |
| Neue Bilder in Memories | Eindeutig benannter anonymer Testupload erscheint automatisch für das Leitungskonto; kein manueller Indexlauf nötig |
| Vorhandene Bilder schützen | Auflisten, Lesen/Download und Löschen mit File-Drop-Token liefern HTTP 405 |
| Gleicher Dateiname | Upload erfolgreich, separate Datei mit Namenszusatz angelegt; Original bytegleich erhalten |
| Link deaktivieren | Weiterer Upload gesperrt; keine neue Datei im Zielordner |
| Browser ohne Anmeldung | Anmeldeseite und öffentliche Dateiablage sichtbar geprüft; Uploadoberfläche zeigt keine bestehende Dateiliste |

## Persistenz, Backup und Wiederherstellung

- `docker compose down` und erneutes `up` ohne Volume-Löschung ausgeführt. Bildhash mit drei Konten, Nutzerliste, Gruppenmitglieder sowie Freigaben/Rechte unverändert. Ergebnis: `local/persistence-result.json`.
- `scripts/backup.ps1` ausgeführt: Wartungsmodus, konsistenter Stopp von App/Cron, MariaDB-Dump und vollständiges Nextcloud-Archiv. Danach Wartungsmodus deaktiviert und Hauptstack wieder gestartet.
- Sicherung: `backups/20261201-194955/`, ca. 670 MB komprimiertes Nextcloud-Volume plus ca. 2 MB SQL-Dump, Konfiguration und `.env`. SHA-256-Prüfsummen vor dem Restore erfolgreich geprüft.
- Restore in **neuen, getrennten** Volumes des Projekts `pfadfinder-fotocloud-restore` auf `127.0.0.1:8081` durchgeführt. Datenbank importiert, Nextcloud-Archiv entpackt, Wartungsmodus ausgeschaltet und Datenfingerabdruck erneuert. Alle vier Restore-Dienste wurden healthy; Nextcloud meldete installiert, kein Datenbankupgrade nötig.
- Wiederhergestellte Bilddatei über drei Konten heruntergeladen und gehasht; Benutzer, Gruppenmitgliedschaft sowie Freigaben/Rechte stimmen mit dem Hauptprojekt überein. Ergebnis: `local/restore-result.json`.
- Der Restore-Stack wurde anschließend gestoppt. Seine Container und Volumes bleiben für Nachprüfungen erhalten; keine Volumes gelöscht. Das Hauptprojekt bleibt auf Port 8080 aktiv. Nach Build, Backup und Restore waren auf C: noch ca. 10,3 GiB frei.

## Ordnerauswahl ohne Fotosicht

Zusätzlich recherchiert und am installierten Nextcloud-Code geprüft: Öffentliche File Drops besitzen kein Leserecht und sperren auch `PROPFIND` zur Ordnerauflistung. Eine native Einstellung „Unterordner sehen/auswählen, aber Dateien vollständig verbergen“ wurde für normale öffentliche Links nicht gefunden. „Download verbergen“ entfernt die Fotosicht nicht.

Die zusätzliche Auswahl ist inzwischen als Erweiterung des nativen Teilen-Dialogs umgesetzt. Derselbe öffentliche Link zeigt Unterordner und lädt über natives Public DAV ins gewählte Ziel hoch. Die separate Foto-Eingang-Verwaltung und ihre Zusatzlinks sind entfernt. Aktuelle Ergebnisse stehen im verlinkten App-Bericht.

## Offene Sichtprüfungen und Einschränkungen

- Die angemeldete Memories-Oberfläche, Darstellung auf Mobilgeräten, manuelle Albumfreigabe sowie grafische Bearbeitungswerkzeuge müssen im Browser noch geprüft werden. Zeitleiste, Vorschauen, Datierung, Album und JPEG-Kopiebearbeitung wurden serverseitig über API/WebDAV geprüft.
- Der Originalerhalt wurde ausschließlich für explizites Speichern als Kopie (`copy=true`) belegt. Ein Überschreiben des Originals, Zuschneiden/Rotieren oder eine Wiederherstellung über Dateiversionen wurde nicht geprüft.
- Anonyme WebDAV-Uploads erzeugten Nextcloud-Protokolleinträge zu Photos-Metadaten (`MetadataUpdate`) und zusätzlichen Headern. Upload, bytegleicher berechtigter Download und automatische Memories-Indexierung waren dennoch erfolgreich. Außerdem wurde beim Anlegen von Gruppen ein Circles-Loopback-Hinweis mit synchroner Verarbeitung protokolliert. Keine Änderungen am Nextcloud-Quellcode vorgenommen.
- Keine Gesichts-/KI-/Ortsdateneinrichtung und kein Videotranscoding; diese Funktionen wurden nicht getestet. Kein Internetzugriff auf die Fotoablage eingerichtet.
- Das Backup entstand vor den letzten zusätzlichen Abnahmebildern; es ist ein geprüfter Sicherungsstand, keine fortlaufende Sicherung. Alle Sicherungen enthalten lokale Testzugangsdaten und sind entsprechend vertraulich zu behandeln.
