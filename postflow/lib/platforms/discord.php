<?php
final class Discord
{
    const API = 'https://discord.com/api/v10';

    private static function bot(): array
    {
        return ['Authorization' => 'Bot ' . cfg('discord_bot_token')];
    }

    public static function meta(): array
    {
        return [
            'id' => 'discord',
            'name' => 'Discord',
            'connect' => 'webhook',
            'configKeys' => ['discord_bot_token'],
            'optionalKeys' => true,
            'consoleUrl' => 'https://discord.com/developers/applications',
            'comments' => cfg('discord_bot_token') !== '',
            'commentsReason' => 'Für Kommentare (Nachrichten im Kanal) wird ein Discord-Bot benötigt. Ohne Bot-Token wird nur gepostet.',
            'steps' => [
                'Discord-Server öffnen → Kanal bearbeiten → Integrationen → Webhooks → „Neuer Webhook“ → URL kopieren.',
                'In Postflow unter „Accounts“ bei Discord die Webhook-URL einfügen. Pro Kanal ein Webhook – beliebig viele möglich.',
                'Optional für den Kommentar-Posteingang: im Developer Portal einen Bot anlegen, „Message Content Intent“ aktivieren, Bot auf den Server einladen und das Token in die config.php eintragen.',
            ],
            'note' => 'Webhook-Uploads sind ohne Server-Boost auf 10 MB pro Datei begrenzt.',
        ];
    }

    public static function configured(): bool
    {
        return true;
    }

    public static function connectWebhook(string $url, string $label): array
    {
        if (!preg_match('~^https://(?:\w+\.)?discord(?:app)?\.com/api/webhooks/\d+/[\w-]+~', $url)) {
            throw new ApiError('Das sieht nicht nach einer Discord-Webhook-URL aus.');
        }
        $w = http('GET', $url);
        $channel = $guild = null;
        if (cfg('discord_bot_token') !== '') {
            try {
                $channel = http('GET', self::API . "/channels/{$w['channel_id']}", ['headers' => self::bot()])['name'] ?? null;
                $guild = http('GET', self::API . "/guilds/{$w['guild_id']}", ['headers' => self::bot()])['name'] ?? null;
            } catch (Throwable) {
            }
        }
        return [
            'externalId' => $w['id'],
            'name' => $label ?: ($guild ?: $w['name']),
            'handle' => $channel ? "#$channel" : "Webhook „{$w['name']}“",
            'avatar' => !empty($w['avatar']) ? "https://cdn.discordapp.com/avatars/{$w['id']}/{$w['avatar']}.png" : null,
            'webhookUrl' => $url,
            'extra' => ['channelId' => $w['channel_id'], 'guildId' => $w['guild_id'] ?? null, 'webhookId' => $w['id']],
        ];
    }

    public static function publish(array $acc, array $media, array $opts, callable $progress): array
    {
        $progress(['status' => 'uploading', 'progress' => 10, 'message' => 'Wird an Discord gesendet …']);
        $msg = http('POST', $acc['webhookUrl'] . '?wait=true', [
            'multipart' => [
                'payload_json' => json_encode(['content' => mb_substr(caption_for($opts, 'discord'), 0, 2000)], JSON_UNESCAPED_UNICODE),
                'files[0]' => new CURLFile($media['path'], $media['mime'], $media['originalName']),
            ],
            'progress' => fn($p) => $progress(['status' => 'uploading', 'progress' => (int)round(10 + $p * 85), 'message' => 'Wird an Discord gesendet …']),
        ]);
        $g = $acc['extra']['guildId'] ?? null;
        return [
            'remoteId' => $msg['id'],
            'url' => $g ? "https://discord.com/channels/$g/{$acc['extra']['channelId']}/{$msg['id']}" : null,
            'message' => 'In Discord gepostet',
        ];
    }

    public static function fetchComments(array &$acc): array
    {
        if (cfg('discord_bot_token') === '') {
            $e = new ApiError(self::meta()['commentsReason']);
            $e->unsupported = true;
            throw $e;
        }
        $x = $acc['extra'];
        $msgs = http('GET', self::API . "/channels/{$x['channelId']}/messages?limit=50", ['headers' => self::bot()]);
        $byId = [];
        foreach ($msgs as $m) $byId[$m['id']] = $m;
        $out = [];
        foreach ($msgs as $m) {
            if (($m['webhook_id'] ?? null) === $x['webhookId'] || !empty($m['author']['bot']) || ($m['content'] ?? '') === '') continue;
            $ref = $byId[$m['message_reference']['message_id'] ?? ''] ?? null;
            $out[] = [
                'commentId' => $m['id'],
                'author' => $m['member']['nick'] ?? $m['author']['global_name'] ?? $m['author']['username'],
                'authorAvatar' => !empty($m['author']['avatar']) ? "https://cdn.discordapp.com/avatars/{$m['author']['id']}/{$m['author']['avatar']}.png" : null,
                'text' => $m['content'],
                'publishedAt' => $m['timestamp'],
                'likeCount' => array_sum(array_column($m['reactions'] ?? [], 'count')),
                'postTitle' => $ref ? 'Antwort auf: ' . mb_substr($ref['content'] ?: 'Beitrag', 0, 70) : $acc['handle'],
                'postUrl' => "https://discord.com/channels/{$x['guildId']}/{$x['channelId']}/{$m['id']}",
                'replies' => [],
            ];
        }
        return $out;
    }

    public static function reply(array $acc, string $commentId, string $text): void
    {
        if (cfg('discord_bot_token') === '') throw new ApiError('Kein Bot-Token konfiguriert.');
        http('POST', self::API . "/channels/{$acc['extra']['channelId']}/messages", [
            'headers' => self::bot(),
            'json' => ['content' => $text, 'message_reference' => ['message_id' => $commentId]],
        ]);
    }
}
