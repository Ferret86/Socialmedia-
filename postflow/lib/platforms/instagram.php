<?php
// „Instagram API mit Instagram-Login“ – für Creator- und Business-Accounts, ohne Facebook-Seite.
final class Instagram
{
    const V = 'v23.0';
    const GRAPH = 'https://graph.instagram.com/' . self::V;

    public static function meta(): array
    {
        return [
            'id' => 'instagram',
            'name' => 'Instagram Reels',
            'connect' => 'oauth',
            'configKeys' => ['instagram_app_id', 'instagram_app_secret'],
            'consoleUrl' => 'https://developers.facebook.com/apps',
            'comments' => true,
            'steps' => [
                'Deinen Instagram-Account in der App auf „Professionell“ (Creator oder Business) umstellen.',
                'Auf developers.facebook.com eine App vom Typ „Business“ anlegen und „Instagram“ → „API-Einrichtung mit Instagram-Login“ hinzufügen.',
                'Unter „Business-Login einrichten“ die Redirect-URI unten eintragen.',
                'Deine Instagram-Accounts unter App-Rollen als Tester hinzufügen und die Einladung in Instagram bestätigen.',
                'Instagram-App-ID und Instagram-App-Secret in die config.php eintragen.',
            ],
            'note' => 'Reels müssen 3 Sekunden bis 15 Minuten lang sein. Für einen weiteren Account einfach erneut verbinden – die Anmeldung wird jedes Mal neu abgefragt.',
        ];
    }

    public static function configured(): bool
    {
        return cfg('instagram_app_id') !== '' && cfg('instagram_app_secret') !== '';
    }

    public static function authUrl(string $state): string
    {
        return 'https://www.instagram.com/oauth/authorize?' . http_build_query([
            'client_id' => cfg('instagram_app_id'),
            'redirect_uri' => redirect_uri('instagram'),
            'response_type' => 'code',
            'scope' => 'instagram_business_basic,instagram_business_content_publish,instagram_business_manage_comments',
            'force_reauth' => 'true', // erzwingt neue Anmeldung → anderer Account wählbar
            'state' => $state,
        ]);
    }

    public static function handleCallback(string $code): array
    {
        $short = http('POST', 'https://api.instagram.com/oauth/access_token', ['form' => [
            'client_id' => cfg('instagram_app_id'),
            'client_secret' => cfg('instagram_app_secret'),
            'grant_type' => 'authorization_code',
            'redirect_uri' => redirect_uri('instagram'),
            'code' => $code,
        ]]);
        $shortToken = $short['access_token'] ?? $short['data'][0]['access_token'] ?? null;
        $long = http('GET', 'https://graph.instagram.com/access_token?' . http_build_query([
            'grant_type' => 'ig_exchange_token',
            'client_secret' => cfg('instagram_app_secret'),
            'access_token' => $shortToken,
        ]));
        $tokens = ['accessToken' => $long['access_token'], 'expiresAt' => time() + (int)$long['expires_in']];
        $me = http('GET', self::GRAPH . '/me?' . http_build_query([
            'fields' => 'user_id,username,name,profile_picture_url,followers_count',
            'access_token' => $tokens['accessToken'],
        ]));
        return [
            'externalId' => (string)($me['user_id'] ?? $me['id']),
            'name' => ($me['name'] ?? '') ?: $me['username'],
            'handle' => '@' . $me['username'],
            'avatar' => $me['profile_picture_url'] ?? null,
            'followers' => $me['followers_count'] ?? null,
            'tokens' => $tokens,
        ];
    }

    public static function refresh(array &$acc): bool
    {
        // Long-lived Tokens gelten 60 Tage; 7 Tage vor Ablauf verlängern.
        if ($acc['tokens']['expiresAt'] - time() > 7 * 86400) return false;
        $t = http('GET', 'https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' . urlencode($acc['tokens']['accessToken']));
        $acc['tokens']['accessToken'] = $t['access_token'];
        $acc['tokens']['expiresAt'] = time() + (int)$t['expires_in'];
        return true;
    }

    public static function publish(array $acc, array $media, array $opts, callable $progress): array
    {
        $token = $acc['tokens']['accessToken'];
        $progress(['status' => 'uploading', 'progress' => 2, 'message' => 'Reel wird angelegt …']);
        $container = http('POST', self::GRAPH . "/{$acc['externalId']}/media", ['form' => [
            'media_type' => 'REELS',
            'upload_type' => 'resumable',
            'caption' => mb_substr(caption_for($opts, 'instagram'), 0, 2200),
            'share_to_feed' => ($opts['instagram']['shareToFeed'] ?? true) ? 'true' : 'false',
            'access_token' => $token,
        ]]);

        http('POST', 'https://rupload.facebook.com/ig-api-upload/' . self::V . '/' . $container['id'], [
            'headers' => ['Authorization' => "OAuth $token", 'offset' => '0', 'file_size' => (string)$media['size']],
            'file' => [$media['path'], 0, $media['size']],
            'progress' => fn($p) => $progress(['status' => 'uploading', 'progress' => (int)round(5 + $p * 70), 'message' => 'Video wird hochgeladen …']),
        ]);

        for ($i = 0; $i < 120; $i++) {
            $s = http('GET', self::GRAPH . "/{$container['id']}?fields=status_code,status&access_token=" . urlencode($token));
            if (($s['status_code'] ?? '') === 'FINISHED') break;
            if (in_array($s['status_code'] ?? '', ['ERROR', 'EXPIRED'], true)) {
                throw new ApiError('Instagram konnte das Video nicht verarbeiten: ' . ($s['status'] ?? $s['status_code']));
            }
            $progress(['status' => 'processing', 'progress' => min(95, 76 + $i), 'message' => 'Instagram verarbeitet das Reel …']);
            sleep(5);
        }

        $published = http('POST', self::GRAPH . "/{$acc['externalId']}/media_publish", ['form' => ['creation_id' => $container['id'], 'access_token' => $token]]);
        $url = null;
        try {
            $url = http('GET', self::GRAPH . "/{$published['id']}?fields=permalink&access_token=" . urlencode($token))['permalink'] ?? null;
        } catch (Throwable) {
        }
        return ['remoteId' => $published['id'], 'url' => $url, 'message' => 'Auf Instagram veröffentlicht'];
    }

    public static function fetchComments(array &$acc): array
    {
        $token = urlencode($acc['tokens']['accessToken']);
        $media = http('GET', self::GRAPH . "/{$acc['externalId']}/media?fields=id,caption,permalink,thumbnail_url,media_url,media_type&limit=8&access_token=$token");
        $out = [];
        foreach ($media['data'] ?? [] as $m) {
            $c = http('GET', self::GRAPH . "/{$m['id']}/comments?fields=" . urlencode('id,text,username,timestamp,like_count,replies{id,text,username,timestamp}') . "&limit=50&access_token=$token");
            foreach ($c['data'] ?? [] as $x) {
                $out[] = [
                    'commentId' => $x['id'],
                    'author' => isset($x['username']) ? '@' . $x['username'] : 'Instagram-Nutzer',
                    'text' => $x['text'] ?? '',
                    'publishedAt' => $x['timestamp'] ?? null,
                    'likeCount' => $x['like_count'] ?? 0,
                    'postTitle' => mb_substr(explode("\n", $m['caption'] ?? 'Beitrag')[0], 0, 80),
                    'postThumb' => $m['thumbnail_url'] ?? (($m['media_type'] ?? '') === 'IMAGE' ? ($m['media_url'] ?? null) : null),
                    'postUrl' => $m['permalink'] ?? null,
                    'replies' => array_map(fn($r) => ['author' => '@' . ($r['username'] ?? ''), 'text' => $r['text'] ?? '', 'publishedAt' => $r['timestamp'] ?? null], $x['replies']['data'] ?? []),
                ];
            }
        }
        return $out;
    }

    public static function reply(array $acc, string $commentId, string $text): void
    {
        http('POST', self::GRAPH . "/$commentId/replies", ['form' => ['message' => $text, 'access_token' => $acc['tokens']['accessToken']]]);
    }
}
