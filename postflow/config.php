<?php
/*
 * ── Postflow – Konfiguration ──────────────────────────────────────────
 * Trage hier deine Zugangsdaten ein. Diese Datei wird nie an den Browser ausgeliefert.
 */
return [

    // Passwort für die Anmeldung bei Postflow (Pflicht! Mindestens 10 Zeichen).
    'password' => '',

    // ── Zwei-Faktor-Anmeldung per E-Mail ──
    // Ist hier eine Adresse eingetragen, wird nach dem Passwort ein 6-stelliger Code dorthin geschickt.
    // Leer lassen = Anmeldung nur mit Passwort (nicht empfohlen).
    'twofa_email' => '',

    // E-Mail-Versand. Empfohlen: SMTP-Zugangsdaten deines E-Mail-Postfachs (stehen beim Hoster
    // in der E-Mail-Verwaltung). Ohne SMTP wird PHPs mail() genutzt – das landet häufiger im Spam.
    'smtp_host'     => '',        // z. B. 'smtp.strato.de', 'smtp.ionos.de', 'w0123456.kasserver.com'
    'smtp_port'     => 587,       // 587 (STARTTLS) oder 465 (SSL)
    'smtp_user'     => '',        // meist deine volle E-Mail-Adresse
    'smtp_password' => '',
    'mail_from'     => '',        // Absender, z. B. 'postflow@meine-domain.de' (leer = smtp_user)

    // Adresse, unter der Postflow erreichbar ist, z. B. 'https://meine-domain.de/postflow'.
    // Leer lassen = wird automatisch erkannt.
    'base_url' => '',

    // YouTube – Google Cloud Console → Anmeldedaten → OAuth-Client-ID (Webanwendung)
    'google_client_id'     => '',
    'google_client_secret' => '',

    // Instagram – developers.facebook.com → App → Instagram → API mit Instagram-Login
    'instagram_app_id'     => '',
    'instagram_app_secret' => '',

    // TikTok – developers.tiktok.com → App mit Login Kit + Content Posting API
    'tiktok_client_key'    => '',
    'tiktok_client_secret' => '',

    // Discord (optional) – Bot-Token, damit Nachrichten im Kanal im Kommentar-Posteingang erscheinen.
    // Zum Posten reicht eine Webhook-URL, die du direkt in Postflow einfügst.
    'discord_bot_token'    => '',
];
