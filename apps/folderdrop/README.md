# FolderDrop – Hochladen mit Ordnerauswahl

Für die Veröffentlichung vorbereitete Version **0.2.1**, auf einer frischen Nextcloud 35.0.3 geprüft. Veröffentlichung und offizielles Signierungszertifikat stehen noch aus. Ergänzt den normalen Teilen-Dialog für öffentliche Ordnerlinks. Die frühere separate Foto-Eingang-Verwaltung ist entfernt.

## Bedienung

1. In **Dateien** als Eigentümer einen Ordner öffnen bzw. dessen **Teilen**-Seitenleiste aufrufen.
2. Einen öffentlichen Link erstellen oder einen vorhandenen Link bearbeiten. Im Berechtigungsmenü **Benutzerdefinierte Berechtigungen** öffnen.
3. Unter **Erweiterte Einstellungen** den Haken **Hochladen mit Ordnerauswahl** setzen und **Freigabe aktualisieren** klicken.
4. Erst nach erfolgreichem Speichern den normalen Link `/s/…` weitergeben. Bei Bedarf vorher das native Passwort und Ablaufdatum setzen.

Die Option setzt die Freigabe auf ausschließlich **Erstellen (4)**. Gäste sehen die Ordnerstruktur innerhalb dieser Freigabe, öffnen Unterordner und laden direkt in den jeweils geöffneten Ordner hoch. Vorhandene Dateien, Vorschauen, Downloads und Dateizahlen werden nicht angezeigt. Auch der Startordner ist ein Upload-Ziel. Neue Unterordner erscheinen automatisch.

Der Haken steht unmittelbar bei den erweiterten Freigabeeinstellungen, vor „Benutzerdefinierte Berechtigungen“. Die vier eingebauten Standardrechte bleiben Nextcloud-eigene Rechte. Das ist eine Erweiterung über die Sharing-Schnittstelle, ohne Änderung am Nextcloud-Core.

Zum Wechsel auf normale Lese-/Bearbeitungsrechte den Haken zuerst ausschalten. Ausschalten allein lässt „Nur hochladen“ bestehen; es vergibt keine Leserechte. Entfernen des normalen Links widerruft auch die Ordnerauswahl. Wird die App deaktiviert, bleibt der Link eine normale native Dateiablage.

## Installation und Aktualisierung im Testprojekt

```powershell
pwsh -File scripts/install-app.ps1
node scripts/verify-app.mjs
pwsh -File scripts/package-app.ps1
```

Das erste Kommando wird vom Projektverzeichnis aus ausgeführt. Es kopiert die App in den Docker-Container, entfernt gezielt alte Portaldateien, führt reguläre Nextcloud-Migrationen aus und startet Apache wegen dessen OPcache neu. Die Browserdatei ist bereits gebaut; Node/npm werden auf dem Nextcloud-Server nicht benötigt.

Frontend neu bauen, falls dessen Quelltext geändert wird:

```powershell
npm ci --prefix tools/folderdrop-ui
npm run build --prefix tools/folderdrop-ui
```

Buildquelle: `tools/folderdrop-ui/sharing.js`. Der Build legt zusätzlich die lesbare Quelle in `apps/folderdrop/src/sharing.js` ab. `package-lock.json` hält die Build-Abhängigkeiten fest. Das Laufzeitpaket enthält weder `node_modules` noch Zugangsdaten.

## Technischer Aufbau

- `@nextcloud/sharing/ui` registriert eine eigene Web-Komponente in den erweiterten Einstellungen des nativen Editors. Ihr Save-Callback verwendet eine authentifizierte OCS-Route, die bestehende Freigaben mit `IManager` umstellt. Es werden keine weiteren öffentlichen Links erzeugt.
- Das native Share-Attribut `folderdrop/enabled=true` kennzeichnet den Modus. `BeforeShareCreatedEvent` erzwingt beim direkten Anlegen damit CREATE. Die globale App-Middleware weist unvereinbare Änderungen über den nativen Share-API-Controller vor dem Speichern zurück. Nextcloud 35 bietet kein entsprechendes Before-Update-Share-Ereignis. Dieser Controllerbezug muss bei Hauptversionsupdates erneut geprüft werden.
- Ein `IPublicShareTemplateProvider` liefert die Ordnerauswahl unter dem normalen `/s/{token}`. Nextcloud übernimmt davor die native Passwortabfrage. Das öffentliche JSON-Verzeichnis erweitert `PublicShareController` und überprüft dieselbe passwortgebundene Sitzung. Passwortänderung, Ablauf und Widerruf wirken dadurch auch auf die Ordner-API.
- JSON enthält ausschließlich Namen und relative Pfade unmittelbarer Unterordner. Pfadsegmente mit Punkt-Präfix, Leersegmenten oder Rückwärtsschrägstrichen werden abgewiesen. Versteckte Ordner und fremde Eigentümer werden nicht angeboten. Dateien werden niemals als Ziele zurückgegeben.
- Uploads laufen per PUT über **Nextcloud Public DAV**. Die App schreibt keine Uploads direkt ins Dateisystem. Nextcloud prüft Rechte, Quota, Zielpfad und Namenskollisionen. `If-None-Match: *` verhindert das Überschreiben.

Die UI-Erweiterung wird nach dem nativen Speichern ausgeführt. Vor dem Weitergeben die erfolgreiche Umstellung abwarten. Bei einem Fehler erscheint eine Meldung; die vorherige Freigabeeinstellung kann dann noch gelten. Bereits aktivierte Upload-Freigaben werden durch die Middleware vor versehentlich hinzugefügtem READ geschützt.

## Rückbau der Version 0.1.x

Die Upgrade-Migration entfernt die bisherige Portal-Tabelle und widerruft ausschließlich die darin als app-erzeugt protokollierten Zusatzfreigaben, sofern Eigentümer und Knoten-ID übereinstimmen. Fehlschläge brechen die Migration ab. Fotos und andere native Freigaben werden nicht gelöscht. Alte `/apps/folderdrop/p/…`-Links und die frühere Verwaltungs-API sind anschließend nicht mehr verfügbar. Vorhandene Ordner lassen sich danach über den normalen Teilen-Dialog neu konfigurieren.

Die neue Version benötigt keine eigene Datenbanktabelle. Bei einer Deinstallation bleiben normale Freigaben mit CREATE bestehen; die App löscht keine von Nutzern angelegten Links.

## Grenzen

- Eigene Ordner, öffentliche Linkfreigaben und Nextcloud **35**. Keine Unterstützung für interne Gruppenfreigaben, fremde weitergeteilte Ordner oder Team-Folder-Berechtigungen zugesichert.
- Alle angebotenen Unterordner innerhalb der Freigabe werden sichtbar. Für einen kleineren Bereich dessen Ordner direkt teilen. Versteckte Ordner werden in der Auswahl ausgeblendet; diese Ausblendung ist keine zusätzliche DAV-Zugriffsregel.
- Datei-Uploads einzeln mit Fortschritt, Mehrfachauswahl und getrennten Erfolgs-/Fehlermeldungen. Kein Chunking, Wiederaufnehmen oder Upload ganzer lokaler Ordner. Es gelten die Webserver-/PHP-Uploadgrenzen.
- Benutzeroberfläche deutsch; kein App-Store-Eintrag, keine Signatur und keine Zusage für andere Nextcloud-Versionen. Hetzner-Installation siehe `HETZNER.md` im Projekt.

Prüfprotokoll: `APP-TESTERGEBNISSE.md` im Projekt. Lizenz: AGPL-3.0-or-later; die gebündelten Bibliotheken behalten ihre Lizenzhinweise.

Passwortregeln kommen von der jeweiligen Nextcloud. In der lokalen Testinstanz gelten mindestens 10 Zeichen; häufige oder als kompromittiert bekannte Passwörter werden abgelehnt. Kontakt: https://github.com/coreee7x/folderdrop/issues. Release-Ablauf: https://github.com/coreee7x/folderdrop/blob/main/docs/RELEASING.md.
