# Prüfung: native Ordnerauswahl auf Hetzner Storage Share

Stand: 01.12.2026. Nur öffentliche Dokumentation geprüft; kein Hetzner-Konto verwendet, kein Vertrag abgeschlossen und kein Supportticket versandt.

## Ergebnis

**Apps aus dem Nextcloud App Store sind bei Storage Share ausdrücklich möglich. Für die Installation dieser privaten, noch unveröffentlichten App ist der Weg nicht bestätigt.** Die technische Bauart passt zu einer gewöhnlichen Nextcloud-PHP-App; daraus folgt noch keine Zusage, dass Hetzner das lokale Archiv installiert.

| Frage | Befund |
| --- | --- |
| Zusätzliche Nextcloud-Apps erlaubt? | Ja, Installation/Aktivierung über das Apps-Menü. Hetzner bietet keinen technischen Support für zusätzlich aktivierte Apps. |
| Dokumentierter normaler Installationsweg | Nextcloud App Store. |
| Eigene App-Dateien per SSH/SFTP hochladen? | Storage Share bietet keinen SSH-Login; SFTP/FTPS wird nicht angeboten. WebDAV lädt Nutzdateien hoch, nicht PHP-App-Code in `custom_apps`. |
| Beliebige Administrationsbefehle möglich? | Nur die von Hetzner bereitgestellte OCC-Auswahlliste. Andere Befehle kann der Support prüfen und gegebenenfalls ausführen. Das ist keine allgemeine Freigabe für beliebigen Code. |
| Installation privater App-Pakete durch den Support? | In der geprüften offiziellen Dokumentation nicht beantwortet. Vor einer Entscheidung ausdrücklich bestätigen lassen. |
| Diese App bereits verfügbar? | Nein. Lokaler Prototyp 0.2.0, kein Store-Eintrag, keine Veröffentlichung/Signatur. |
| Tatsächliche Hetzner-Instanz kompatibel? | Noch ungeprüft. Das Paket deklariert derzeit nur Nextcloud 35 und PHP ab 8.3. |

## Welche Wege kommen infrage?

1. **Veröffentlichung im App Store:** App vervollständigen, prüfen, Kontakt-/Repository-Angaben ergänzen und den Nextcloud-Veröffentlichungsprozess durchlaufen. Dann wäre der dokumentierte Installationsweg grundsätzlich vorhanden. Die konkrete Verfügbarkeit auf der Hetzner-Instanz und deren Serverversion weiterhin prüfen. Es wurde nichts veröffentlicht.
2. **Private Installation durch Hetzner:** Vorher eine ausdrückliche Bestätigung einholen. Ein lokales `.tar.gz` oder ein Administrator-Konto allein belegen diese Möglichkeit nicht.
3. **Eigene Nextcloud auf einem Hetzner Cloud Server:** Dort ist die Installation eigener Apps grundsätzlich unter eigener Administration möglich. Betrieb, Updates und Sicherungen müssen selbst eingerichtet werden. Das ist ein anderes Produkt als Storage Share; hier wurde kein Server gebucht oder eingerichtet.

Die Ordnerauswahl-App selbst benötigt keine zusätzlichen Systempakete, Shell-Befehle, Docker-Dienste oder externen Webserver. Anforderungen der eigenständigen Memories-App (z. B. FFmpeg) sind davon getrennt beim Anbieter zu prüfen.

## Vorbereitete Anfrage an Hetzner

> Wir möchten auf Storage Share eine eigene klassische PHP-App für Nextcloud betreiben. Sie ergänzt die erweiterten Einstellungen öffentlicher Ordnerfreigaben um „Hochladen mit Ordnerauswahl“. Derselbe native Freigabelink bleibt auf reinem Upload-Recht; eine eigene Vorlage zeigt nur Unterordner und lädt über Nextcloud Public DAV hoch. Native Passwörter, Ablaufdatum und Widerruf bleiben erhalten. Die App benötigt keine zusätzliche Datenbanktabelle, Systempakete, Shell-Zugriffe, externen Dienste oder eigenen Cron-Daemon. Der Prototyp ist derzeit ausschließlich für Nextcloud 35 und PHP ab 8.3 deklariert und lokal auf Nextcloud 35.0.3 geprüft.
>
> Können Sie eine solche private, nicht im App Store veröffentlichte App nach Prüfung installieren? Falls ja: Welche Paket-/Signaturanforderungen, Prüfungen, Kosten und Update-Regeln gelten? Bleibt die App bei automatischen Nextcloud-Updates erhalten, und welche Server-/PHP-Version wäre für unsere Instanz verfügbar? Falls private Apps nicht möglich sind: Können Apps nach Veröffentlichung im regulären Nextcloud App Store installiert werden, sofern sie zur Instanzversion passen?

## Quellen

- [Hetzner: Zusätzliche Apps](https://docs.hetzner.com/de/storage/storage-share/faq/additional-apps/) – Apps-Menü, zusätzliche Apps, kein Support dafür.
- [Hetzner: Storage Box vs. Storage Share](https://docs.hetzner.com/de/storage/storage-box/faq/storage-box-vs-storage-share/) – Installation von Apps aus dem Store, Produktunterschiede.
- [Hetzner: Storage-Vergleich](https://docs.hetzner.com/de/storage/general/which-storage-is-right-for-me/) – kein SSH-Login für Storage Share.
- [Hetzner: Daten hochladen, bearbeiten, teilen](https://docs.hetzner.com/de/storage/storage-share/faq/upload-edit-share-files/) – kein SFTP/FTPS für Storage Share.
- [Hetzner: OCC-Befehle](https://docs.hetzner.com/de/storage/storage-share/configuration/occ-commands/) – geprüfte Befehlsauswahl, Supportprüfung für weitere Befehle.
- [Nextcloud: App-Store-Regeln](https://docs.nextcloud.com/server/stable/developer_manual/app_publishing_maintenance/publishing.html) und [Veröffentlichungsprozess](https://docs.nextcloud.com/server/stable/developer_manual/app_publishing_maintenance/release_process.html) – öffentliche APIs, Lizenz, Wartung und Veröffentlichung.
