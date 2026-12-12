# ✦ Postflow – alle Social-Media-Kanäle an einem Ort

Postflow ist dein persönlicher Social-Media-Hub, der lokal auf deinem Rechner läuft:

- **Ein Video, alle Kanäle**: Video ins Fenster ziehen, Beschreibung schreiben und mit einem Klick auf **TikTok, Instagram Reels, YouTube Shorts und Discord** veröffentlichen.
- **Mehrere Accounts pro Plattform**: Oben rechts wechselst du mit einem Klick den aktiven Account (z. B. zwischen zwei TikTok- oder Instagram-Profilen). Im Composer kannst du auch an mehrere Accounts gleichzeitig posten.
- **Live-Vorschau** im Handy-Rahmen, so wie das Video auf TikTok, Instagram, YouTube oder Discord aussehen wird.
- **Eigener Text pro Plattform** (optional), Zeichenzähler, Hashtag-Vorschläge und ein automatischer **Check** (Format 9:16, Länge, Dateigröße, Hashtag-Limits).
- **Kommentar-Posteingang**: Kommentare von YouTube, Instagram und Discord gesammelt an einer Stelle: filtern, durchsuchen, direkt antworten und als erledigt markieren.
- **Dunkles und helles Design**, funktioniert auch auf dem Handy.
- **Demo-Modus**: Ohne API-Schlüssel sofort ausprobieren. Demo-Accounts simulieren Veröffentlichung und Kommentare.

## Schnellstart

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.

```bash
npm install
npm start
```

Dann **http://localhost:3000** öffnen. Unter **Accounts → Demo-Account** kannst du sofort alles ausprobieren.

## Echte Accounts verbinden

1. `.env.example` zu `.env` kopieren.
2. Für jede Plattform eine Entwickler-App anlegen und die Schlüssel in die `.env` eintragen. Eine Schritt-für-Schritt-Anleitung samt Redirect-URI zum Kopieren findest du im Tool unter **Einrichtung**.
3. Server neu starten, dann unter **Accounts** auf **Account verbinden** klicken.

| Plattform | Was du brauchst | Veröffentlichen | Kommentare |
|---|---|---|---|
| **YouTube Shorts** | Google-Cloud-Projekt mit YouTube Data API v3 und OAuth-Client | ✅ | ✅ lesen und antworten |
| **Instagram Reels** | Meta-App mit „Instagram API mit Instagram-Login“, Creator- oder Business-Account | ✅ | ✅ lesen und antworten |
| **TikTok** | TikTok-Developer-App mit Login Kit und Content Posting API | ✅ direkt oder als Entwurf | ❌ von TikTok nicht freigegeben |
| **Discord** | Webhook-URL des Kanals (kein Entwickler-Account nötig) | ✅ | ✅ mit optionalem Bot-Token |

### HTTPS für Instagram & TikTok

Meta und TikTok akzeptieren nur HTTPS-Adressen als Redirect. Am einfachsten geht das mit einem kostenlosen Tunnel:

```bash
cloudflared tunnel --url http://localhost:3000
```

Die angezeigte `https://…trycloudflare.com`-Adresse in der `.env` als `BASE_URL` eintragen und die Redirect-URIs entsprechend in den Developer-Konsolen hinterlegen. (Feste Adresse: benannter Cloudflare-Tunnel oder ngrok mit eigener Domain.)

### Gut zu wissen

- **Mehrere Accounts**: Einfach mehrmals auf „Account verbinden“ klicken. Postflow erzwingt bei Google, Instagram und TikTok jedes Mal die Kontoauswahl bzw. eine neue Anmeldung.
- **TikTok-Prüfung**: Solange deine TikTok-App nicht von TikTok geprüft („audited“) ist, erscheinen Direkt-Posts nur privat („Nur ich“). Mit dem Modus **Als Entwurf** landet das Video in deiner TikTok-Inbox und du veröffentlichst es mit Sound und Effekten in der App.
- **YouTube**: Videos im Hochformat bis 3 Minuten werden automatisch zu Shorts. `#Shorts` wird an den Titel angehängt. Ungeprüfte Google-Projekte veröffentlichen zunächst nur privat.
- **Instagram**: Reels müssen 3 Sekunden bis 15 Minuten lang sein. Erlaubt sind maximal 30 Hashtags.
- **Discord**: Webhooks erlauben ohne Server-Boost Dateien bis 10 MB.

## Datenschutz & Sicherheit

- Alles läuft lokal. Zugangstokens liegen in `data/db.json`, hochgeladene Videos in `uploads/`. Beide Ordner stehen in `.gitignore`.
- Der Server lauscht standardmäßig nur auf `127.0.0.1`. Teile ihn nicht ungeschützt im Netz: Er hat keine eigene Anmeldung.

## Aufbau

```
server/
  index.js            Express-Server: Accounts, OAuth, Upload, Veröffentlichen, Kommentare
  platforms/          Eine Datei pro Plattform (youtube, instagram, tiktok, discord, demo)
public/
  index.html          Oberfläche (Single-Page-App, ohne Build-Schritt)
  styles.css          Design-System (Dark/Light)
  app.js              Composer, Posteingang, Accounts, Einrichtung
```

Neue Plattformen (z. B. Facebook, X, LinkedIn, Threads) lassen sich als weitere Datei in `server/platforms/` mit denselben Funktionen (`authUrl`, `handleCallback`, `publish`, `fetchComments`, `reply`) ergänzen.

## Screenshots

![Composer](docs/postflow-composer.png)
![Kommentare](docs/postflow-kommentare.png)
![Accounts](docs/postflow-accounts.png)
