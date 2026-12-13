<?php
final class TikTok
{
    const API = 'https://open.tiktokapis.com/v2';

    public static function meta(): array
    {
        return [
            'id' => 'tiktok',
            'name' => 'TikTok',
            'connect' => 'oauth',
            'configKeys' => ['tiktok_client_key', 'tiktok_client_secret'],
            'consoleUrl' => 'https://developers.tiktok.com/apps',
            'comments' => false,
            'commentsReason' => 'TikTok stellt Kommentare über die offizielle API nur für Forschungszwecke bereit – für eigene Accounts gibt es (noch) keinen Zugriff.',
            'steps' => [
                'Auf developers.tiktok.com eine App anlegen und die Produkte „Login Kit“ und „Content Posting API“ hinzufügen.',
                'Scopes user.info.basic, video.upload und video.publish aktivieren und bei der Content Posting API „Direct Post“ einschalten.',
                'Die Redirect-URI unten bei Login Kit eintragen und deine Domain bei TikTok verifizieren.',
                'Im Sandbox-Modus deine TikTok-Accounts als Zielnutzer hinzufügen.',
                'Client Key und Client Secret in die config.php eintragen.',
            ],
            'note' => 'Solange deine App nicht von TikTok geprüft wurde, sind Direkt-Posts nur als „Nur ich“ (privat) möglich. Alternativ „Als Entwurf“ posten – das Video landet in deiner TikTok-Inbox.',
        ];
    }

    public static function configured(): bool
    {
        return cfg('tiktok_client_key') !== '' && cfg('tiktok_client_secret') !== '';
    }

    public static function authUrl(string $state): string
    {
        return 'https://www.tiktok.com/v2/auth/authorize/?' . http_build_query([
            'client_key' => cfg('tiktok_client_key'),
            'scope' => 'user.info.basic,video.upload,video.publish',
            'response_type' => 'code',
            'redirect_uri' => redirect_uri('tiktok'),
            'disable_auto_auth' => '1', // Autorisierungsseite immer zeigen → Accountwechsel möglich
            'state' => $state,
        ]);
    }

    private static function auth(array $a): array
    {
        return ['Authorization' => 'Bearer ' . $a['tokens']['accessToken']];
    }

    private static function token(array $form): array
    {
        $t = http('POST', self::API . '/oauth/token/', ['form' => [
            'client_key' => cfg('tiktok_client_key'),
            'client_secret' => cfg('tiktok_client_secret'),
        ] + $form]);
        if (empty($t['access_token'])) throw new ApiError($t['error_description'] ?? 'TikTok-Anmeldung fehlgeschlagen.');
        return [
            'accessToken' => $t['access_token'],
            'refreshToken' => $t['refresh_token'] ?? null,
            'expiresAt' => time() + (int)$t['expires_in'],
        ];
    }

    public static function handleCallback(string $code): array
    {
        $tokens = self::token(['code' => $code, 'grant_type' => 'authorization_code', 'redirect_uri' => redirect_uri('tiktok')]);
        $u = http('GET', self::API . '/user/info/?fields=open_id,avatar_url,display_name', ['headers' => ['Authorization' => 'Bearer ' . $tokens['accessToken']]])['data']['user'];
        return [
            'externalId' => $u['open_id'],
            'name' => $u['display_name'],
            'handle' => $u['display_name'],
            'avatar' => $u['avatar_url'] ?? null,
            'tokens' => $tokens,
        ];
    }

    public static function refresh(array &$acc): bool
    {
        if ($acc['tokens']['expiresAt'] - time() > 600) return false;
        $acc['tokens'] = self::token(['grant_type' => 'refresh_token', 'refresh_token' => $acc['tokens']['refreshToken']]);
        return true;
    }

    public static function publish(array $acc, array $media, array $opts, callable $progress): array
    {
        $tt = $opts['tiktok'] ?? [];
        $draft = ($tt['mode'] ?? '') === 'draft';
        $size = $media['size'];
        $MB = 1024 * 1024;
        [$chunk, $count] = $size <= 64 * $MB ? [$size, 1] : [10 * $MB, intdiv($size, 10 * $MB)];
        $source = ['source' => 'FILE_UPLOAD', 'video_size' => $size, 'chunk_size' => $chunk, 'total_chunk_count' => $count];

        $progress(['status' => 'uploading', 'progress' => 2, 'message' => 'TikTok-Upload wird vorbereitet …']);
        if ($draft) {
            $init = http('POST', self::API . '/post/publish/inbox/video/init/', ['headers' => self::auth($acc), 'json' => ['source_info' => $source]]);
        } else {
            $creator = http('POST', self::API . '/post/publish/creator_info/query/', ['headers' => self::auth($acc), 'json' => new stdClass()])['data'];
            $options = $creator['privacy_level_options'] ?? [];
            $privacy = in_array($tt['privacy'] ?? '', $options, true) ? $tt['privacy'] : (in_array('SELF_ONLY', $options, true) ? 'SELF_ONLY' : ($options[0] ?? 'SELF_ONLY'));
            $max = $creator['max_video_post_duration_sec'] ?? null;
            if ($max && !empty($opts['meta']['duration']) && $opts['meta']['duration'] > $max) {
                throw new ApiError("Video ist zu lang für diesen Account (max. $max Sekunden).");
            }
            $init = http('POST', self::API . '/post/publish/video/init/', ['headers' => self::auth($acc), 'json' => [
                'post_info' => [
                    'title' => mb_substr(caption_for($opts, 'tiktok'), 0, 2200),
                    'privacy_level' => $privacy,
                    'disable_comment' => ($tt['allowComments'] ?? true) === false || !empty($creator['comment_disabled']),
                    'disable_duet' => ($tt['allowDuet'] ?? true) === false || !empty($creator['duet_disabled']),
                    'disable_stitch' => ($tt['allowStitch'] ?? true) === false || !empty($creator['stitch_disabled']),
                ],
                'source_info' => $source,
            ]]);
        }
        $publishId = $init['data']['publish_id'];
        $uploadUrl = $init['data']['upload_url'];

        for ($i = 0; $i < $count; $i++) {
            $start = $i * $chunk;
            $end = $i === $count - 1 ? $size - 1 : $start + $chunk - 1;
            $len = $end - $start + 1;
            http('PUT', $uploadUrl, [
                'headers' => ['Content-Type' => $media['mime'], 'Content-Range' => "bytes $start-$end/$size"],
                'file' => [$media['path'], $start, $len],
                'progress' => fn($p) => $progress(['status' => 'uploading', 'progress' => (int)round(5 + (($i + $p) / $count) * 70), 'message' => 'Video wird hochgeladen …']),
            ]);
        }

        for ($i = 0; $i < 90; $i++) {
            $s = http('POST', self::API . '/post/publish/status/fetch/', ['headers' => self::auth($acc), 'json' => ['publish_id' => $publishId]])['data'];
            $st = $s['status'] ?? '';
            if ($st === 'FAILED') throw new ApiError('TikTok: ' . ($s['fail_reason'] ?? 'Veröffentlichung fehlgeschlagen'));
            if ($st === 'SEND_TO_USER_INBOX') return ['remoteId' => $publishId, 'url' => null, 'message' => 'Als Entwurf in deiner TikTok-Inbox – in der App veröffentlichen'];
            if ($st === 'PUBLISH_COMPLETE') {
                $id = $s['publicaly_available_post_id'][0] ?? null;
                return [
                    'remoteId' => (string)($id ?? $publishId),
                    'url' => $id ? "https://www.tiktok.com/@/video/$id" : null,
                    'message' => $id ? 'Auf TikTok veröffentlicht' : 'Auf TikTok veröffentlicht (privat / in Prüfung)',
                ];
            }
            $progress(['status' => 'processing', 'progress' => min(95, 76 + $i), 'message' => 'TikTok verarbeitet das Video …']);
            sleep(4);
        }
        return ['remoteId' => $publishId, 'url' => null, 'message' => 'Upload abgeschlossen – TikTok verarbeitet noch'];
    }
}
