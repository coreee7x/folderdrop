# Hochladen mit Ordnerauswahl: ausgeführte Prüfungen

Stand: 01.12.2026, 21:15 Uhr (Europe/Berlin). App **0.2.0**, lokal auf **Nextcloud 35.0.3 / PHP 8.5.13** installiert.

## Automatisierte Abnahme

`node scripts/verify-app.mjs`: **23 von 23 Prüfungen bestanden**. Ausschließlich neu angelegte synthetische Testordner und Dateien verwendet. Ergebnisse: `local/app-test-results.json`.

1. Native Freigabe umstellen: derselbe Link, nur CREATE, keine Zusatzlinks: **bestanden**.
2. Normales /s/ Linkziel zeigt die Ordnerauswahl: **bestanden**.
3. Ordnernamen sichtbar, Dateien und versteckte Ordner fehlen: **bestanden**.
4. Ordner mit Umlauten und Sonderzeichen: **bestanden**.
5. Pfadwechsel und Dateiziele werden abgewehrt: **bestanden**.
6. Upload in gewählten Unterordner, Inhalt beim Eigentümer korrekt: **bestanden**.
7. Upload auch in den Startordner: **bestanden**.
8. DAV GET, HEAD, PROPFIND und DELETE geben keine Dateien frei: **bestanden**.
9. Native Download-Route gesperrt: **bestanden**.
10. Native öffentliche Vorschauroute gesperrt: **bestanden**.
11. Namenskollision überschreibt keine vorhandene Datei: **bestanden**.
12. Native Rechteerhöhung bei aktivem Modus wird vor Speichern abgewiesen: **bestanden**.
13. Fremde Nutzer und anonyme Gäste können den Modus nicht verwalten: **bestanden**.
14. Neue Ordner erscheinen ohne neue Freigabe: **bestanden**.
15. Ausschalten lässt CREATE bestehen und entfernt Ordneransicht: **bestanden**.
16. Direktes Anlegen über Attribute erzwingt CREATE: **bestanden**.
17. Normale Freigaben ohne Modus behalten ihre Standardrechte: **bestanden**.
18. Moduswechsel erhält vorhandenes Passwort und Ablaufdatum: **bestanden**.
19. Abgelaufene Freigabe sperrt Ordner-API und Upload: **bestanden**.
20. Native Passwortabfrage schützt auch die Ordner-API und DAV: **bestanden**.
21. Passwortwechsel entzieht einer bestehenden Sitzung den Zugriff: **bestanden**.
22. Alte Portaloberfläche und Verwaltungs-API entfernt: **bestanden**.
23. Löschen der nativen Freigabe sperrt Ordneransicht und Upload: **bestanden**.

Die Ablaufprüfung setzt ausschließlich das Ablaufdatum einer eindeutig identifizierten synthetischen Testfreigabe in die Vergangenheit; die Serveruhr wurde nicht verändert. Nextcloud fügt normalen lesbaren öffentlichen Links ggf. das SHARE-Bit für Federation hinzu; der Standardrechte-Test berücksichtigt dies. Der aktivierte Ordnerauswahl-Modus besitzt exakt CREATE = 4.

Wiederholte negative DAV-/Token-Tests lösten während der Entwicklung Nextclouds temporären Brute-Force-Schutz für die lokale Docker-Gateway-IP aus. Vor der abschließenden erfolgreichen Abnahme wurde nur dieser testbedingte Zähler mit dem nativen OCC-Befehl zurückgesetzt. Schutzmechanismen und Ratenlimits blieben aktiviert.

## Tatsächliche Browserprüfung

- In „Dateien“ einen neuen leeren synthetischen Ordner angelegt und dessen normalen Teilen-Dialog geöffnet.
- In den benutzerdefinierten Freigabeeinstellungen die neue Checkbox **Hochladen mit Ordnerauswahl** sichtbar geprüft, eingeschaltet und mit **Freigabe aktualisieren** gespeichert.
- Erneutes Öffnen zeigte den gespeicherten Haken, Erstellen aktiviert und Lesen/Bearbeiten/Löschen deaktiviert. Native API bestätigte exakt Rechtewert 4 und dasselbe Share-Attribut.
- Öffentlichen normalen `/s/…`-Link geöffnet; Unterordner waren sichtbar, eine vorhandene synthetische Datei wurde nicht angezeigt.
- Über die Dateiauswahl der neuen Oberfläche eine synthetische Textdatei in den geöffneten Unterordner hochgeladen. Die Oberfläche meldete „hochgeladen ✓“; der Eigentümer konnte anschließend exakt dieselben Bytes abrufen.
- Browser-Testfreigabe widerrufen und synthetischen Testordner über WebDAV gelöscht. Abschlusskontrolle: **0 verbleibende Testfreigaben**. Maschinenlesbar: `local/app-browser-result.json`.

## Rückbau und Paket

- Upgrade von 0.1.1 auf 0.2.0 mit regulärer Migration erfolgreich. Die alte Portal-Tabelle ist entfernt. Vor der Migration waren 0 alte Portale vorhanden; der Widerruf tatsächlich befüllter Altdatensätze wurde daher nicht praktisch durchgespielt.
- Separate Navigation, Portaloberfläche, Verwaltungs-API und alte Controller entfernt. Alte Oberfläche/API liefern HTTP 404. Andere native Freigaben und vorhandene Fotos wurden nicht gelöscht.
- Sämtliche PHP-Dateien der App syntaktisch geprüft, Browser-Build erfolgreich. `npm install` meldet nach Korrektur der transitiven Build-Abhängigkeit 0 bekannte Schwachstellen. WebDAV-/Minimatch-Code wird laut Build-Metadaten nicht in die Browserdatei gebündelt.
- `dist/folderdrop-0.2.0.tar.gz` erstellt und Inhaltsliste geprüft: ausschließlich App-Code, lesbare Sharing-Quelle, CSS, Metadaten, README und AGPL-Lizenz. Keine Zugangsdaten, Datenbankdumps, Testdateien oder `node_modules`. Das alte 0.1.1-Paket wurde aus `dist` entfernt.
- SHA-256: `C210022429AAFEAFE0A64AD8853CF2F8BD4782433773FEBD24C8737C89BAC0A2`.

## Grenzen und Hetzner

Lokaler Prototyp für eigene Ordner und öffentliche Links unter Nextcloud 35. Keine Zusage für Team Folders oder andere Hauptversionen. Uploads verwenden einzelne PUT-Anfragen; kein Chunking/Wiederaufnehmen. Der Save-Callback zur Umstellung folgt auf das native Speichern: erst nach erfolgreicher Umstellung weitergeben; Fehler werden gemeldet. Eine App-Deaktivierung wurde in dieser Abnahme nicht ausgeführt.

Die konkrete private Installation auf Hetzner Storage Share bleibt unbestätigt. Native Integration allein ändert daran nichts; die Instanz muss außerdem Nextcloud 35 unterstützen. Aktualisierte Einordnung und vorbereitete Supportanfrage: [HETZNER.md](HETZNER.md). Es erfolgte keine Veröffentlichung, Supportanfrage oder Hetzner-Installation.
