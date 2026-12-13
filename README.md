# ✦ Postflow: alle Social-Media-Kanäle an einem Ort

Postflow ist eine Webseite für deinen eigenen Webspace:

- **Ein Video, alle Kanäle**: Video ins Fenster ziehen, Text schreiben und mit einem Klick auf **TikTok, Instagram Reels, YouTube Shorts und Discord** veröffentlichen.
- **Mehrere Accounts pro Plattform**: Oben rechts wechselst du mit einem Klick zwischen Accounts, z. B. zwei TikTok- oder Instagram-Profilen. Du kannst auch an mehrere Accounts gleichzeitig posten.
- **Kommentar-Posteingang**: Kommentare von YouTube, Instagram und Discord an einer Stelle. Du kannst sie filtern, direkt beantworten und als erledigt markieren.
- **Live-Vorschau**, eigener Text pro Plattform und automatischer Check (9:16, Länge, Hashtags, Dateigröße).
- **Geschützt**: Anmeldung mit Passwort und **Zwei-Faktor-Code per E-Mail**.

![Anmeldung](docs/login.png)

## Installation auf deinem Webspace

**Voraussetzungen:** PHP 8.1 oder neuer, ein SSL-Zertifikat (https) und ein FTP-Zugang. Das bietet praktisch jedes Hosting-Paket (Strato, IONOS, All-Inkl, Hostinger, Netcup …).

1. **Hochladen**: Lade den kompletten Ordner **`postflow`** per FTP (z. B. mit FileZilla) auf deinen Webspace, etwa nach `/postflow`. Postflow ist dann unter `https://deine-domain.de/postflow` erreichbar.
2. **Schreibrechte**: Setze die Ordner `data` und `uploads` per FTP auf Rechte **755**. Falls Postflow meldet, dass es nicht schreiben darf, nimm **775**.
3. **Konfiguration**: Öffne `config.php` und trage mindestens ein:
   - `password`: dein Anmelde-Passwort (mindestens 10 Zeichen)
   - `twofa_email`: die E-Mail-Adresse für den Anmeldecode
   - `smtp_host`, `smtp_user`, `smtp_password`: die Zugangsdaten deines E-Mail-Postfachs (stehen in der E-Mail-Verwaltung deines Hosters). Damit kommen die Codes zuverlässig an. Ohne SMTP versucht Postflow es mit PHPs `mail()`.
4. **Öffnen und anmelden**: Unter **Einrichtung** zeigt Postflow einen Server-Check und die Anleitungen für jede Plattform.

## Plattformen verbinden

Für jede Plattform brauchst du eine (kostenlose) Entwickler-App. Deren Schlüssel kommen in die `config.php`. Die **Redirect-URIs** zum Eintragen zeigt dir Postflow unter **Einrichtung** an. Sie sehen so aus: `https://deine-domain.de/postflow/auth/youtube.php`.

| Plattform | Was du brauchst | Veröffentlichen | Kommentare |
|---|---|---|---|
| **YouTube Shorts** | Google-Cloud-Projekt mit YouTube Data API v3 und OAuth-Client | ✅ | ✅ lesen und antworten |
| **Instagram Reels** | Meta-App mit „Instagram API mit Instagram-Login“, Creator- oder Business-Account | ✅ | ✅ lesen und antworten |
| **TikTok** | TikTok-Developer-App mit Login Kit und Content Posting API | ✅ direkt oder als Entwurf | ❌ von TikTok nicht freigegeben |
| **Discord** | Nur die Webhook-URL des Kanals | ✅ | ✅ mit optionalem Bot-Token |

![Einrichtung](docs/einrichtung.png)

### Gut zu wissen

- **Mehrere Accounts**: Einfach mehrmals auf „Account verbinden“ klicken. Postflow lässt dich bei Google, Instagram und TikTok jedes Mal neu wählen bzw. dich neu anmelden.
- **TikTok-Prüfung**: Solange TikTok deine App nicht geprüft hat, erscheinen Direkt-Posts nur privat („Nur ich“). Mit **Als Entwurf** landet das Video in deiner TikTok-Inbox.
- **YouTube**: Videos im Hochformat bis 3 Minuten werden zu Shorts. Ungeprüfte Google-Projekte veröffentlichen zunächst nur privat.
- **Große Videos** werden in Stücken hochgeladen. Die Upload-Grenze deines Hosters spielt also keine Rolle. Nach erfolgreicher Veröffentlichung wird das Video vom Webspace gelöscht.
- **Lange Uploads**: Manche günstige Hoster brechen PHP-Skripte nach einigen Minuten ab. Postflow meldet das dann als Fehler, und du kannst es mit „Erneut“ nochmal versuchen. Kurze Clips sind kein Problem.

![Veröffentlichen](docs/veroeffentlichen.png)

## Sicherheit

- Ohne Anmeldung ist nichts erreichbar. Nach 8 Fehlversuchen wird die IP-Adresse 15 Minuten gesperrt.
- Der E-Mail-Code ist 10 Minuten gültig, gilt nur für die Sitzung, die ihn angefordert hat, und erlaubt maximal 5 Versuche. Eine Anmeldung bleibt auf dem Gerät 30 Tage gültig.
- Zugangstokens liegen in `data/db.php`. Diese Datei ist doppelt geschützt: per `.htaccess` und dadurch, dass sie als PHP-Datei beim direkten Aufruf nichts ausgibt (funktioniert auch auf nginx-Servern).
- Änderst du das Passwort in der `config.php`, werden alle bestehenden Anmeldungen ungültig.

## Aufbau

```
postflow/
  index.html, app.js, styles.css   Oberfläche
  api.php                          Schnittstelle (Login, Upload, Veröffentlichen, Kommentare)
  auth/<plattform>.php             Verbindung mit TikTok / Instagram / YouTube (OAuth)
  config.php                       deine Einstellungen
  lib/                             Server-Logik, eine Datei pro Plattform
  data/, uploads/                  Daten & temporäre Videos (geschützt)
```
