# FolderDrop für Nextcloud

**Die Nextcloud-Dateianfrage mit Ordnerauswahl. Fotos und Dateien sammeln, ohne vorhandene Dateien freizugeben.**

[**Im Nextcloud App Store installieren →**](https://apps.nextcloud.com/apps/folderdrop) · [Signierte Releases](https://github.com/coreee7x/folderdrop/releases/latest) · [English overview](README.md)

FolderDrop ergänzt den normalen Teilen-Dialog um **Hochladen mit Ordnerauswahl**. Teile einen öffentlichen Link. Gäste wählen einen vorhandenen Unterordner und laden direkt dort hoch, ohne eigenes Nextcloud-Konto. Vorhandene Dateien, Vorschauen und Downloads bleiben unzugänglich.

![Gäste wählen in FolderDrop einen vorhandenen Ordner für ihre Uploads](docs/images/folderdrop-folder-picker-de.jpg)

## Weniger nachträglich sortieren

Sammle Lagerfotos nach Tagen, Vereinsunterlagen nach Gruppen oder Projektbeiträge im passenden Zielordner. Gäste wählen das Ziel selbst. Neue Unterordner erscheinen automatisch; der öffentliche Link bleibt derselbe.

## Eine Checkbox genügt

1. Installiere **FolderDrop** über die **Apps** deiner Nextcloud.
2. Öffne bei deinem Ordner die **Teilen**-Seitenleiste und wähle **Freigabelink anpassen**.
3. Aktiviere unter **Erweiterte Einstellungen** die Option **Hochladen mit Ordnerauswahl** und speichere mit **Freigabe aktualisieren**.
4. Warte auf die erfolgreiche Speicherung und verteile den normalen Link.

![FolderDrop als native Option im deutschen Nextcloud-Teilen-Dialog](docs/images/folderdrop-native-sharing-de.jpg)

FolderDrop wählt sofort **Nur hochladen**, blendet die benutzerdefinierten Einzelrechte aus und sperrt widersprüchliche Freigabearten. Beim Ausschalten werden die normalen Optionen wieder verfügbar, ohne automatisch Leserechte zu vergeben. Passwort und Ablaufdatum bleiben bedienbar.

## Gäste wissen, wohin sie hochladen

Pfadnavigation und Zielanzeige machen den gewählten Upload-Ordner sichtbar. Mehrere Dateien können mit Fortschritt und eigener Rückmeldung übertragen werden. Bei gleichem Dateinamen bleibt die vorhandene Datei erhalten.

![Ausgewählter Unterordner mit Pfadnavigation und Upload-Ziel](docs/images/folderdrop-upload-destination-de.jpg)

## Voraussetzungen und Grenzen

Nextcloud **34–35**, PHP **ab 8.3**, öffentliche Links eigener Ordner oder über normale **Benutzer- und Gruppenfreigaben** erhaltener Ordner. Dafür werden Lese-, Erstellen- und Weitergaberechte benötigt. Gäste sehen die Ordnernamen innerhalb der Freigabe. Vorhandene Dateien, Vorschauen und Downloads bleiben verborgen. Team Folders sind nicht unterstützt. Es gibt keine Upload-Chunks, Wiederaufnahme oder Übertragung ganzer lokaler Ordner.

Uploads bleiben auf deiner Nextcloud. Es gibt keinen externen Upload-Dienst und keine Telemetrie. Passwortregeln, Quoten und Größenlimits bestimmt deine Nextcloud.

[Deutsche Anleitung](apps/folderdrop/README.de.md) · [Alle Screenshots](docs/SCREENSHOTS.md) · [Administration, Englisch](docs/ADMIN.md) · [Probleme melden](https://github.com/coreee7x/folderdrop/issues)

Installiere das signierte App-Paket, nicht die ZIP-Datei des gesamten Repositorys. Das Repository enthält zusätzlich eine optionale Docker-Testumgebung.

[AGPL-3.0-or-later](LICENSE). Code und Dokumentation entstanden mit Codex-Unterstützung; die persönliche Prüfung und Veröffentlichung liegen beim Maintainer.
