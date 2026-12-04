# FolderDrop — Hochladen mit Ordnerauswahl

[English documentation](README.md)

FolderDrop ergänzt den normalen Teilen-Dialog von Nextcloud. Gäste können einen vorhandenen Unterordner auswählen und Dateien hochladen. Vorhandene Dateien, Vorschauen und Downloads bleiben verborgen. FolderDrop unterstützt Nextcloud 34–35 und PHP ab 8.3; geprüft werden insbesondere Nextcloud 34.0.6 und 35.0.3.

## Bedienung

1. Öffne die **Teilen**-Seitenleiste des Ordners in **Dateien**. Verwende einen eigenen Ordner oder einen über eine normale Benutzer-/Gruppenfreigabe erhaltenen Ordner mit Lese-, Erstellen- und Weitergaberechten.
2. Erstelle einen öffentlichen Link oder wähle bei einem vorhandenen Link **Freigabelink anpassen**.
3. Aktiviere unter **Erweiterte Einstellungen** die Option **Hochladen mit Ordnerauswahl** und klicke auf **Freigabe aktualisieren**.
4. Warte auf die erfolgreiche Speicherung und verteile anschließend den normalen Link. Passwort und Ablaufdatum kannst du im selben Nextcloud-Dialog setzen.

Die Option setzt genau das Recht **Erstellen (4)**. Gäste sehen nur Ordnernamen innerhalb der Freigabe und laden in den geöffneten Ordner hoch. Der Startordner ist ebenfalls ein Upload-Ziel. Neue Unterordner erscheinen automatisch. Es entstehen keine zusätzlichen öffentlichen Links.

Ab Version **0.2.3** verwendet die Option Nextclouds native Checkbox. Beim Anhaken wird sofort **Nur hochladen** gewählt. Die benutzerdefinierten Einzelrechte werden ausgeblendet und widersprüchliche Freigabearten ausgegraut. **Erstellen** bleibt für Uploads notwendig. Passwort und Ablaufdatum bleiben bedienbar. Beim Ausschalten werden die normalen Berechtigungsoptionen wieder verfügbar. Der Erklärungstext ist als Tooltip und barrierefreie Beschreibung hinterlegt.

Schalte die Option aus, bevor du andere native Berechtigungen auswählst. Das Ausschalten allein lässt den Link auf „Nur hochladen“ stehen. Das Löschen des normalen Links widerruft auch die Ordnerauswahl. Ohne aktivierte App bleibt die native Dateiablage mit Erstellen-Recht erhalten.

## Sprache

Englisch ist die Quellsprache. Die App verwendet Nextclouds Sprachwahl. Bei deutscher Kontosprache beziehungsweise deutscher Browsersprache für anonyme Gäste erscheinen die deutschen Übersetzungen. Für nicht übersetzte Sprachen dienen die englischen Texte als Rückfall.

## Datenschutz und Grenzen

- Öffentliche Links eigener Ordner und über normale Benutzer-/Gruppenfreigaben erhaltener Ordner werden unterstützt. Dafür werden Lese-, Erstellen- und Weitergaberechte benötigt. Der öffentliche Link selbst bleibt auf **Erstellen** beschränkt. Entzogene oder reduzierte Empfängerrechte sperren die Ordnerauswahl. Team Folders sind nicht unterstützt.
- Gäste sehen die angebotenen Ordnernamen. Teile einen engeren Startordner, wenn nur ein Teil des Archivs sichtbar sein soll.
- Punkt-Ordner werden in der Auswahl verborgen. Das ist keine zusätzliche WebDAV-Zugriffsregel.
- Native Passwörter, Ablaufdatum, Widerruf, Quoten und Upload-Grenzen gelten weiterhin. Die Passwortregeln legt die jeweilige Nextcloud fest.
- Mehrere Dateien werden einzeln mit Fortschritt und eigener Rückmeldung übertragen. Es gibt keine Upload-Chunks, Wiederaufnahme oder Übertragung ganzer lokaler Ordner.
- Es gibt keine Telemetrie und keinen externen Upload-Dienst.

FolderDrop ist im [Nextcloud App Store](https://apps.nextcloud.com/apps/folderdrop) für Nextcloud 34 und 35 verfügbar. Installations- und Entwickleranleitung: [English README](README.md). Kontakt: https://github.com/coreee7x/folderdrop/issues. Vertrauliche Sicherheitsmeldungen: [SECURITY.md](SECURITY.md).
