<?php
final class YouTube
{
    const API = 'https://www.googleapis.com/youtube/v3';
    const TOKEN_URL = 'https://oauth2.googleapis.com/token';

    public static function meta(): array
    {
        return [
            'id' => 'youtube',
            'name' => 'YouTube Shorts',
            'connect' => 'oauth',
            'configKeys' => ['google_client_id', 'google_client_secret'],
            'consoleUrl' => 'https://console.cloud.google.com/apis/credentials',
            'comments' => true,
            'steps' => [
                'Google Cloud Projekt anlegen und die „YouTube Data API v3“ aktivieren.',
                'OAuth-Zustimmungsbildschirm konfigurieren (Typ „Extern“) und dich selbst als Testnutzer eintragen.',
                'Anmeldedaten → OAuth-Client-ID → „Webanwendung“ erstellen und die Redirect-URI unten eintragen.',
                'Client-ID und Client-Secret in die config.php eintragen.',
            ],
            'note' => 'Videos im Hochformat bis 3 Minuten werden automatisch zu Shorts. Ungeprüfte Google-Projekte laden Videos zunächst als „privat“ hoch, bis das Projekt von Google verifiziert wurde.',
        ];
    }

    public static function configured(): bool
    {
        return cfg('google_client_id') !== '' && cfg('google_client_secret') !== '';
    }

    public static function authUrl(string $state): string
    {
        return 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query([
            'client_id' => cfg('google_client_id'),
            'redirect_uri' => redirect_uri('youtube'),
            'response_type' => 'code',
            'scope' => 'https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl',
            'access_type' => 'offline',
            'prompt' => 'consent select_account', // immer Kontoauswahl → mehrere Kanäle möglich
            'include_granted_scopes' => 'true',
            'state' => $state,
        ]);
    }

    private static function auth(array $a): array
    {
        return ['Authorization' => 'Bearer ' . $a['tokens']['accessToken']];
    }

    public static function handleCallback(string $code): array
    {
        $t = http('POST', self::TOKEN_URL, ['form' => [
            'code' => $code,
            'client_id' => cfg('google_client_id'),
            'client_secret' => cfg('google_client_secret'),
            'redirect_uri' => redirect_uri('youtube'),
            'grant_type' => 'authorization_code',
        ]]);
        $tokens = ['accessToken' => $t['access_token'], 'refreshToken' => $t['refresh_token'] ?? null, 'expiresAt' => time() + (int)$t['expires_in']];
        $ch = http('GET', self::API . '/channels?part=snippet,statistics,contentDetails&mine=true', ['headers' => ['Authorization' => 'Bearer ' . $tokens['accessToken']]]);
        $c = $ch['items'][0] ?? null;
        if (!$c) throw new ApiError('Mit diesem Google-Konto ist kein YouTube-Kanal verknüpft.');
        return [
            'externalId' => $c['id'],
            'name' => $c['snippet']['title'],
            'handle' => $c['snippet']['customUrl'] ?? $c['id'],
            'avatar' => $c['snippet']['thumbnails']['default']['url'] ?? null,
            'followers' => (int)($c['statistics']['subscriberCount'] ?? 0),
            'extra' => ['uploadsPlaylist' => $c['contentDetails']['relatedPlaylists']['uploads'] ?? null],
            'tokens' => $tokens,
        ];
    }

    public static function refresh(array &$acc): bool
    {
        if (empty($acc['tokens']['refreshToken']) || $acc['tokens']['expiresAt'] - time() > 300) return false;
        $t = http('POST', self::TOKEN_URL, ['form' => [
            'client_id' => cfg('google_client_id'),
            'client_secret' => cfg('google_client_secret'),
            'refresh_token' => $acc['tokens']['refreshToken'],
            'grant_type' => 'refresh_token',
        ]]);
        $acc['tokens']['accessToken'] = $t['access_token'];
        $acc['tokens']['expiresAt'] = time() + (int)$t['expires_in'];
        return true;
    }

    public static function publish(array $acc, array $media, array $opts, callable $progress): array
    {
        $yt = $opts['youtube'] ?? [];
        $caption = caption_for($opts, 'youtube');
        $title = trim((string)($yt['title'] ?? '')) ?: trim(explode("\n", $caption)[0]) ?: $media['originalName'];
        if (!preg_match('/#shorts/i', $title) && mb_strlen($title) <= 92) $title .= ' #Shorts';
        $title = mb_substr($title, 0, 100);
        preg_match_all('/#([\p{L}\p{N}_]+)/u', $caption, $m);
        $tags = array_slice($m[1], 0, 30);
        $privacy = in_array($yt['privacy'] ?? '', ['public', 'unlisted', 'private'], true) ? $yt['privacy'] : 'public';

        $progress(['status' => 'uploading', 'progress' => 2, 'message' => 'Upload wird vorbereitet …']);
        $init = http_full('POST', 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', [
            'headers' => self::auth($acc) + ['X-Upload-Content-Length' => (string)$media['size'], 'X-Upload-Content-Type' => $media['mime']],
            'json' => [
                'snippet' => ['title' => $title, 'description' => mb_substr($caption, 0, 5000), 'tags' => $tags, 'categoryId' => '22'],
                'status' => ['privacyStatus' => $privacy, 'selfDeclaredMadeForKids' => false],
            ],
        ]);
        $location = $init['headers']['location'] ?? null;
        if (!$location) throw new ApiError('YouTube hat keine Upload-URL geliefert.');

        $video = http('PUT', $location, [
            'headers' => self::auth($acc) + ['Content-Type' => $media['mime']],
            'file' => [$media['path'], 0, $media['size']],
            'progress' => fn($p) => $progress(['status' => 'uploading', 'progress' => (int)round(5 + $p * 90), 'message' => 'Video wird hochgeladen …']),
        ]);
        return ['remoteId' => $video['id'], 'url' => 'https://youtube.com/shorts/' . $video['id'], 'message' => 'Auf YouTube veröffentlicht'];
    }

    public static function fetchComments(array &$acc): array
    {
        $playlist = $acc['extra']['uploadsPlaylist'] ?? null;
        if (!$playlist) {
            $ch = http('GET', self::API . '/channels?part=contentDetails&mine=true', ['headers' => self::auth($acc)]);
            $playlist = $ch['items'][0]['contentDetails']['relatedPlaylists']['uploads'] ?? null;
            $acc['extra']['uploadsPlaylist'] = $playlist;
        }
        if (!$playlist) return [];
        $items = http('GET', self::API . '/playlistItems?part=snippet&maxResults=8&playlistId=' . urlencode($playlist), ['headers' => self::auth($acc)]);
        $out = [];
        foreach ($items['items'] ?? [] as $i) {
            $vid = $i['snippet']['resourceId']['videoId'];
            try {
                $r = http('GET', self::API . '/commentThreads?part=snippet,replies&maxResults=30&order=time&videoId=' . $vid, ['headers' => self::auth($acc)]);
            } catch (ApiError $e) {
                if (stripos($e->getMessage(), 'disabled comments') !== false) continue;
                throw $e;
            }
            foreach ($r['items'] ?? [] as $t) {
                $top = $t['snippet']['topLevelComment'];
                $s = $top['snippet'];
                $out[] = [
                    'commentId' => $top['id'],
                    'author' => $s['authorDisplayName'],
                    'authorAvatar' => $s['authorProfileImageUrl'] ?? null,
                    'text' => $s['textOriginal'],
                    'publishedAt' => $s['publishedAt'],
                    'likeCount' => $s['likeCount'] ?? 0,
                    'postTitle' => $i['snippet']['title'],
                    'postThumb' => $i['snippet']['thumbnails']['medium']['url'] ?? $i['snippet']['thumbnails']['default']['url'] ?? null,
                    'postUrl' => "https://youtube.com/watch?v=$vid&lc={$top['id']}",
                    'replies' => array_map(fn($c) => [
                        'author' => $c['snippet']['authorDisplayName'],
                        'text' => $c['snippet']['textOriginal'],
                        'publishedAt' => $c['snippet']['publishedAt'],
                    ], $t['replies']['comments'] ?? []),
                ];
            }
        }
        return $out;
    }

    public static function reply(array $acc, string $commentId, string $text): void
    {
        http('POST', self::API . '/comments?part=snippet', [
            'headers' => self::auth($acc),
            'json' => ['snippet' => ['parentId' => $commentId, 'textOriginal' => $text]],
        ]);
    }
}

/** Text für eine Plattform: eigener Text, sonst Haupttext. */
function caption_for(array $opts, string $platform): string
{
    $c = trim((string)($opts['captions'][$platform] ?? ''));
    return $c !== '' ? (string)$opts['captions'][$platform] : (string)($opts['caption'] ?? '');
}
