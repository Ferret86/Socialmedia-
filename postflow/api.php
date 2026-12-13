<?php
declare(strict_types=1);
require __DIR__ . '/lib/bootstrap.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out($data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function fail(string $msg, int $status = 400): never
{
    out(['error' => $msg], $status);
}
function body(): array
{
    static $b = null;
    return $b ??= (json_decode((string)file_get_contents('php://input'), true) ?: []);
}

set_exception_handler(function (Throwable $e) {
    error_log('[postflow] ' . $e->getMessage());
    fail($e->getMessage(), 400);
});

$action = (string)($_GET['action'] ?? '');
$method = $_SERVER['REQUEST_METHOD'];

// Schutz gegen Cross-Site-Anfragen: Browser dürfen diesen Header nur von derselben Seite aus setzen.
if ($method !== 'GET' && ($_SERVER['HTTP_X_POSTFLOW'] ?? '') !== '1') fail('Ungültige Anfrage', 403);

start_session();
$setupError = null;
if (strlen(cfg('password')) < 10) $setupError = 'Bitte in der config.php ein Passwort mit mindestens 10 Zeichen festlegen.';
elseif (!is_writable(DATA_DIR) || !is_writable(UPLOAD_DIR)) $setupError = 'Die Ordner „data“ und „uploads“ brauchen Schreibrechte (per FTP: chmod 755 oder 775).';

// ================= Anmeldung =================
function mask_email(string $e): string
{
    [$u, $d] = array_pad(explode('@', $e, 2), 2, '');
    $dp = explode('.', $d);
    $tld = array_pop($dp);
    return mb_substr($u, 0, 1) . '•••@' . mb_substr(implode('.', $dp), 0, 1) . '•••.' . $tld;
}

function client_ip(): string
{
    return $_SERVER['REMOTE_ADDR'] ?? '0';
}

function too_many_attempts(): bool
{
    $sec = data_read('security', ['fails' => []]);
    $recent = array_filter($sec['fails'][client_ip()] ?? [], fn($t) => $t > time() - 900);
    return count($recent) >= 8;
}

function record_fail(): void
{
    $sec = data_read('security', ['fails' => []]);
    foreach ($sec['fails'] as $ip => $list) {
        $sec['fails'][$ip] = array_values(array_filter($list, fn($t) => $t > time() - 900));
        if (!$sec['fails'][$ip]) unset($sec['fails'][$ip]);
    }
    $sec['fails'][client_ip()][] = time();
    data_write('security', $sec);
    usleep(random_int(400000, 900000));
}

function send_code(): void
{
    $code = (string)random_int(100000, 999999);
    $_SESSION['pending'] = [
        'hash' => hash('sha256', $code . session_id()),
        'expires' => time() + 600,
        'tries' => 0,
        'sentAt' => time(),
    ];
    $host = parse_url(base_url(), PHP_URL_HOST);
    try {
        send_mail(
        cfg('twofa_email'),
        "Dein Postflow-Code: $code",
        "Hallo!\n\nDein Anmeldecode für Postflow lautet:\n\n    $code\n\nDer Code ist 10 Minuten gültig.\n\n"
        . "Anmeldung von: " . client_ip() . " auf $host\nZeit: " . date('d.m.Y H:i') . "\n\n"
        . "Warst du das nicht? Dann kennt jemand dein Passwort – ändere es bitte sofort in der config.php.\n"
        );
    } catch (Throwable $e) {
        unset($_SESSION['pending']);
        throw $e;
    }
}

function me_state(?string $setupError): array
{
    return [
        'loggedIn' => logged_in(),
        'setupError' => $setupError,
        'step' => !empty($_SESSION['pending']) && ($_SESSION['pending']['expires'] ?? 0) > time() ? 'code' : 'password',
        'twofa' => cfg('twofa_email') !== '',
        'emailHint' => cfg('twofa_email') !== '' ? mask_email(cfg('twofa_email')) : null,
    ];
}

switch ($action) {
    case 'me':
        out(me_state($setupError));

    case 'login':
        if ($setupError) fail($setupError, 503);
        if (too_many_attempts()) fail('Zu viele Fehlversuche. Bitte in 15 Minuten erneut versuchen.', 429);
        if (!hash_equals(cfg('password'), (string)(body()['password'] ?? ''))) {
            record_fail();
            fail('Falsches Passwort.', 401);
        }
        session_regenerate_id(true);
        if (cfg('twofa_email') === '') {
            $_SESSION['auth'] = true;
            $_SESSION['pwh'] = password_fingerprint();
            out(me_state(null));
        }
        send_code();
        out(me_state(null));

    case 'verify':
        $p = $_SESSION['pending'] ?? null;
        if (!$p || $p['expires'] < time()) {
            unset($_SESSION['pending']);
            fail('Der Code ist abgelaufen. Bitte melde dich erneut an.', 401);
        }
        $code = preg_replace('/\D/', '', (string)(body()['code'] ?? ''));
        if (!hash_equals($p['hash'], hash('sha256', $code . session_id()))) {
            $_SESSION['pending']['tries']++;
            record_fail();
            if ($_SESSION['pending']['tries'] >= 5) {
                unset($_SESSION['pending']);
                fail('Zu viele falsche Codes. Bitte melde dich erneut an.', 401);
            }
            fail('Der Code ist falsch.', 401);
        }
        unset($_SESSION['pending']);
        session_regenerate_id(true);
        $_SESSION['auth'] = true;
        $_SESSION['pwh'] = password_fingerprint();
        out(me_state(null));

    case 'resend':
        $p = $_SESSION['pending'] ?? null;
        if (!$p) fail('Bitte melde dich erneut an.', 401);
        if (time() - $p['sentAt'] < 60) fail('Bitte warte eine Minute, bevor du einen neuen Code anforderst.', 429);
        send_code();
        out(['ok' => true]);

    case 'logout':
        $_SESSION = [];
        session_destroy();
        out(['ok' => true]);
}

// ================= Ab hier nur angemeldet =================
if ($setupError) fail($setupError, 503);
if (!logged_in()) fail('Nicht angemeldet', 401);
// Session freigeben, damit parallele Anfragen (Uploads, Veröffentlichungen) nicht blockieren.
session_write_close();

function platforms_info(): array
{
    $out = [];
    foreach (PLATFORMS as $id) {
        $cls = platform($id);
        $m = $cls::meta();
        $m['configured'] = $cls::configured();
        $m['configStatus'] = array_map(fn($k) => ['key' => $k, 'set' => cfg($k) !== ''], $m['configKeys']);
        $m['redirectUri'] = $m['connect'] === 'oauth' ? redirect_uri($id) : null;
        $out[] = $m;
    }
    return $out;
}

function ini_bytes(string $v): int
{
    $v = trim($v);
    $n = (int)$v;
    return match (strtolower(substr($v, -1))) { 'g' => $n << 30, 'm' => $n << 20, 'k' => $n << 10, default => $n };
}

function chunk_size(): int
{
    $limit = ini_bytes((string)ini_get('post_max_size')) ?: 8 << 20;
    return max(256 << 10, min(8 << 20, $limit - (256 << 10)));
}

/** Markiert hängengebliebene Veröffentlichungen (z. B. vom Hoster abgebrochene Skripte) als Fehler. */
function fix_stale(array &$post): bool
{
    $changed = false;
    foreach ($post['targets'] as &$t) {
        if (in_array($t['status'], ['pending', 'uploading', 'processing'], true) && strtotime($t['updatedAt'] ?? $post['createdAt']) < time() - 900) {
            $t['status'] = 'error';
            $t['message'] = 'Zeitüberschreitung – der Server hat den Vorgang abgebrochen. Bitte erneut versuchen.';
            $changed = true;
        }
    }
    unset($t);
    if ($changed) finish_if_done($post);
    return $changed;
}

function finish_if_done(array &$post): void
{
    foreach ($post['targets'] as $t) if (!in_array($t['status'], ['done', 'error'], true)) return;
    $post['finishedAt'] = now_iso();
    // Video löschen, wenn überall erfolgreich – bei Fehlern bleibt es für „Erneut versuchen“.
    $allOk = !array_filter($post['targets'], fn($t) => $t['status'] !== 'done');
    if ($allOk && !empty($post['media']['filename'])) @unlink(UPLOAD_DIR . '/' . basename($post['media']['filename']));
}

switch ($action) {
    case 'state':
        $db = db();
        out([
            'accounts' => array_map('public_account', $db['accounts']),
            'active' => (object)$db['active'],
            'posts' => array_slice($db['posts'], 0, 50),
            'baseUrl' => base_url(),
            'chunkSize' => chunk_size(),
        ]);

    case 'platforms':
        out(platforms_info());

    case 'system':
        $maxExec = (int)ini_get('max_execution_time');
        out([
            ['label' => 'PHP-Version ' . PHP_VERSION, 'ok' => version_compare(PHP_VERSION, '8.1', '>='), 'hint' => 'Mindestens PHP 8.1 nötig – im Kundenmenü deines Hosters umstellbar.'],
            ['label' => 'cURL-Erweiterung', 'ok' => function_exists('curl_init'), 'hint' => 'Wird für die Verbindung zu den Plattformen benötigt.'],
            ['label' => 'HTTPS', 'ok' => str_starts_with(base_url(), 'https://'), 'hint' => 'Instagram und TikTok verlangen HTTPS. Aktiviere ein (kostenloses) SSL-Zertifikat beim Hoster.'],
            ['label' => 'Schreibrechte data/ & uploads/', 'ok' => is_writable(DATA_DIR) && is_writable(UPLOAD_DIR), 'hint' => 'Per FTP die Rechte auf 755 oder 775 setzen.'],
            ['label' => 'Laufzeit ' . ($maxExec === 0 ? 'unbegrenzt' : "$maxExec s"), 'ok' => $maxExec === 0 || $maxExec >= 300 || function_exists('set_time_limit'), 'hint' => 'Bei langen Videos kann der Hoster das Skript abbrechen. Kurze Clips sind kein Problem.'],
            ['label' => 'Upload-Stückgröße ' . round(chunk_size() / 1048576, 1) . ' MB', 'ok' => true, 'hint' => 'Videos werden in Stücken hochgeladen – die Upload-Grenze des Hosters spielt keine Rolle.'],
            ['label' => 'E-Mail-Versand ' . (cfg('smtp_host') !== '' ? 'über SMTP' : 'über PHP mail()'), 'ok' => cfg('twofa_email') === '' || cfg('smtp_host') !== '' || function_exists('mail'), 'hint' => 'Für zuverlässige Zwei-Faktor-Codes SMTP in der config.php eintragen.'],
        ]);

    // ---------- Accounts ----------
    case 'activate':
        $id = (string)(body()['id'] ?? '');
        $active = db_update(function (array &$db) use ($id) {
            $i = find_index($db['accounts'], $id);
            if ($i < 0) fail('Account nicht gefunden', 404);
            $db['active'][$db['accounts'][$i]['platform']] = $id;
            return $db['active'];
        });
        out(['ok' => true, 'active' => (object)$active]);

    case 'remove_account':
        $id = (string)(body()['id'] ?? '');
        db_update(function (array &$db) use ($id) {
            $i = find_index($db['accounts'], $id);
            if ($i < 0) fail('Account nicht gefunden', 404);
            $p = $db['accounts'][$i]['platform'];
            array_splice($db['accounts'], $i, 1);
            if (($db['active'][$p] ?? null) === $id) {
                unset($db['active'][$p]);
                foreach ($db['accounts'] as $a) if ($a['platform'] === $p) { $db['active'][$p] = $a['id']; break; }
            }
        });
        @unlink(DATA_DIR . '/comments.php');
        out(['ok' => true]);

    case 'discord':
        $data = Discord::connectWebhook(trim((string)(body()['url'] ?? '')), trim((string)(body()['label'] ?? '')));
        out(public_account(upsert_account('discord', $data)));

    // ---------- Upload in Stücken ----------
    case 'upload_init':
        $b = body();
        $size = (int)($b['size'] ?? 0);
        if (!str_starts_with((string)($b['mime'] ?? ''), 'video/')) fail('Bitte eine Videodatei hochladen.');
        if ($size <= 0 || $size > 4 * 1024 ** 3) fail('Die Datei ist zu groß (max. 4 GB).');
        if (@disk_free_space(UPLOAD_DIR) !== false && disk_free_space(UPLOAD_DIR) < $size * 1.1) fail('Nicht genug Speicherplatz auf dem Webserver.');
        // Alte, nicht veröffentlichte Uploads (älter als 3 Tage) aufräumen
        foreach (glob(UPLOAD_DIR . '/*.{part,mp4,mov,webm,m4v,mkv,json}', GLOB_BRACE) ?: [] as $f) {
            if (filemtime($f) < time() - 3 * 86400) @unlink($f);
        }
        $id = bin2hex(random_bytes(16));
        touch(UPLOAD_DIR . "/$id.part");
        file_put_contents(UPLOAD_DIR . "/$id.json", json_encode(['name' => mb_substr((string)($b['name'] ?? 'video'), 0, 120), 'size' => $size]));
        out(['id' => $id, 'chunkSize' => chunk_size()]);

    case 'upload_chunk':
        $id = (string)($_GET['id'] ?? '');
        if (!preg_match('/^[a-f0-9]{32}$/', $id) || !is_file(UPLOAD_DIR . "/$id.part")) fail('Upload nicht gefunden.', 404);
        $file = UPLOAD_DIR . "/$id.part";
        clearstatcache();
        if (filesize($file) !== (int)($_GET['offset'] ?? -1)) fail('Upload-Position stimmt nicht – bitte erneut versuchen.', 409);
        $in = fopen('php://input', 'rb');
        $outf = fopen($file, 'ab');
        stream_copy_to_stream($in, $outf);
        fclose($in);
        fclose($outf);
        clearstatcache();
        out(['received' => filesize($file)]);

    case 'upload_finish':
        $id = (string)(body()['id'] ?? '');
        if (!preg_match('/^[a-f0-9]{32}$/', $id) || !is_file(UPLOAD_DIR . "/$id.part")) fail('Upload nicht gefunden.', 404);
        $meta = json_decode((string)file_get_contents(UPLOAD_DIR . "/$id.json"), true);
        clearstatcache();
        $size = filesize(UPLOAD_DIR . "/$id.part");
        if ($size !== $meta['size']) fail('Upload unvollständig – bitte erneut versuchen.');
        $mime = (new finfo(FILEINFO_MIME_TYPE))->file(UPLOAD_DIR . "/$id.part") ?: '';
        if (!str_starts_with($mime, 'video/')) {
            @unlink(UPLOAD_DIR . "/$id.part");
            fail('Die Datei ist kein gültiges Video.');
        }
        $ext = ['video/quicktime' => 'mov', 'video/webm' => 'webm', 'video/x-matroska' => 'mkv', 'video/x-m4v' => 'm4v'][$mime] ?? 'mp4';
        rename(UPLOAD_DIR . "/$id.part", UPLOAD_DIR . "/$id.$ext");
        @unlink(UPLOAD_DIR . "/$id.json");
        out(['id' => $id, 'filename' => "$id.$ext", 'originalName' => $meta['name'], 'size' => $size, 'mime' => $mime]);

    // ---------- Veröffentlichen ----------
    case 'publish':
        $b = body();
        $media = $b['media'] ?? [];
        if (!preg_match('/^[a-f0-9]{32}\.\w{3,4}$/', (string)($media['filename'] ?? ''))) fail('Kein Video ausgewählt.');
        $path = UPLOAD_DIR . '/' . $media['filename'];
        if (!is_file($path)) fail('Videodatei nicht gefunden – bitte erneut hochladen.');
        $thumb = (string)($b['thumb'] ?? '');
        if (!preg_match('~^data:image/jpeg;base64,[A-Za-z0-9+/=]+$~', $thumb) || strlen($thumb) > 120000) $thumb = null;
        $captions = array_filter(array_map('strval', (array)($b['captions'] ?? [])), fn($c) => trim($c) !== '');
        $post = db_update(function (array &$db) use ($b, $media, $path, $thumb, $captions) {
            $targets = [];
            foreach ((array)($b['targets'] ?? []) as $id) {
                $i = find_index($db['accounts'], (string)$id);
                if ($i < 0) continue;
                $a = $db['accounts'][$i];
                $targets[] = ['accountId' => $a['id'], 'platform' => $a['platform'], 'accountName' => $a['name'], 'status' => 'pending',
                    'progress' => 0, 'message' => 'Wartet …', 'url' => null, 'updatedAt' => now_iso()];
            }
            if (!$targets) fail('Bitte mindestens einen Account auswählen.');
            $post = [
                'id' => uid('post_'),
                'createdAt' => now_iso(),
                'caption' => (string)($b['caption'] ?? ''),
                'thumb' => $thumb,
                'media' => ['filename' => $media['filename'], 'originalName' => mb_substr((string)($media['originalName'] ?? 'video'), 0, 120), 'size' => filesize($path), 'mime' => (string)($media['mime'] ?? 'video/mp4')],
                'options' => [
                    'caption' => (string)($b['caption'] ?? ''),
                    'captions' => $captions,
                    'youtube' => (array)($b['youtube'] ?? []),
                    'tiktok' => (array)($b['tiktok'] ?? []),
                    'instagram' => (array)($b['instagram'] ?? []),
                    'meta' => (array)($b['meta'] ?? []),
                ],
                'targets' => $targets,
            ];
            array_unshift($db['posts'], $post);
            $db['posts'] = array_slice($db['posts'], 0, 200);
            return $post;
        });
        out($post);

    case 'run_target':
        // Läuft so lange, bis das Video auf der Plattform ist – auch wenn der Browser geschlossen wird.
        ignore_user_abort(true);
        @set_time_limit(0);
        $postId = (string)(body()['postId'] ?? '');
        $idx = (int)(body()['index'] ?? -1);
        $ctx = db_update(function (array &$db) use ($postId, $idx) {
            $pi = find_index($db['posts'], $postId);
            if ($pi < 0 || !isset($db['posts'][$pi]['targets'][$idx])) fail('Veröffentlichung nicht gefunden.', 404);
            $t = &$db['posts'][$pi]['targets'][$idx];
            if (!in_array($t['status'], ['pending', 'error'], true)) return null; // läuft schon / fertig
            $ai = find_index($db['accounts'], $t['accountId']);
            if ($ai < 0) {
                $t = array_replace($t, ['status' => 'error', 'message' => 'Account wurde getrennt.']);
                return null;
            }
            $t = array_replace($t, ['status' => 'uploading', 'progress' => 1, 'message' => 'Startet …', 'updatedAt' => now_iso()]);
            unset($db['posts'][$pi]['finishedAt']);
            return ['post' => $db['posts'][$pi], 'account' => $db['accounts'][$ai]];
        });
        if (!$ctx) out(['ok' => true, 'skipped' => true]);

        $post = $ctx['post'];
        $acc = $ctx['account'];
        $update = function (array $patch) use ($postId, $idx) {
            db_update(function (array &$db) use ($postId, $idx, $patch) {
                $pi = find_index($db['posts'], $postId);
                if ($pi < 0) return;
                $db['posts'][$pi]['targets'][$idx] = array_replace($db['posts'][$pi]['targets'][$idx], $patch, ['updatedAt' => now_iso()]);
                if (in_array($patch['status'] ?? '', ['done', 'error'], true)) finish_if_done($db['posts'][$pi]);
            });
        };
        $last = 0.0;
        $lastStatus = '';
        $progress = function (array $patch) use (&$last, &$lastStatus, $update) {
            $now = microtime(true);
            if ($now - $last < 1.0 && ($patch['status'] ?? '') === $lastStatus) return;
            $last = $now;
            $lastStatus = $patch['status'] ?? '';
            $update($patch);
        };
        try {
            $path = UPLOAD_DIR . '/' . basename($post['media']['filename']);
            if (!is_file($path)) throw new ApiError('Videodatei nicht mehr vorhanden – bitte neu hochladen.');
            if (ensure_fresh($acc)) save_account($acc);
            $cls = platform($acc['platform']);
            $media = $post['media'] + ['path' => $path];
            $media['size'] = filesize($path);
            $r = $cls::publish($acc, $media, $post['options'], $progress);
            $update(['status' => 'done', 'progress' => 100, 'url' => $r['url'] ?? null, 'remoteId' => $r['remoteId'] ?? null, 'message' => $r['message'] ?? 'Veröffentlicht']);
        } catch (Throwable $e) {
            error_log("[postflow] {$acc['platform']}: " . $e->getMessage());
            $update(['status' => 'error', 'message' => $e->getMessage()]);
        }
        out(['ok' => true]);

    case 'post':
        $id = (string)($_GET['id'] ?? '');
        $post = db_update(function (array &$db) use ($id) {
            $pi = find_index($db['posts'], $id);
            if ($pi < 0) fail('Nicht gefunden', 404);
            fix_stale($db['posts'][$pi]);
            return $db['posts'][$pi];
        });
        out($post);

    case 'delete_post':
        $id = (string)(body()['id'] ?? '');
        db_update(function (array &$db) use ($id) {
            $pi = find_index($db['posts'], $id);
            if ($pi < 0) return;
            @unlink(UPLOAD_DIR . '/' . basename($db['posts'][$pi]['media']['filename'] ?? 'x'));
            array_splice($db['posts'], $pi, 1);
        });
        out(['ok' => true]);

    // ---------- Kommentare ----------
    case 'comments':
        $cache = data_read('comments', ['at' => 0, 'data' => null]);
        if (empty($_GET['refresh']) && $cache['data'] && $cache['at'] > time() - 120) {
            out(with_comment_state($cache['data']));
        }
        @set_time_limit(120);
        $sources = [];
        $comments = [];
        foreach (db()['accounts'] as $acc) {
            $cls = platform($acc['platform']);
            $src = ['accountId' => $acc['id'], 'platform' => $acc['platform']];
            if (!method_exists($cls, 'fetchComments')) {
                $sources[] = $src + ['status' => 'unsupported', 'message' => $cls::meta()['commentsReason'] ?? ''];
                continue;
            }
            try {
                $before = $acc;
                ensure_fresh($acc);
                $list = $cls::fetchComments($acc);
                if ($acc !== $before) save_account($acc);
                foreach ($list as $c) {
                    $comments[] = $c + ['id' => $acc['id'] . ':' . $c['commentId'], 'accountId' => $acc['id'], 'platform' => $acc['platform'], 'canReply' => method_exists($cls, 'reply')];
                }
                $sources[] = $src + ['status' => 'ok', 'count' => count($list)];
            } catch (Throwable $e) {
                $sources[] = $src + ['status' => ($e instanceof ApiError && $e->unsupported) ? 'unsupported' : 'error', 'message' => $e->getMessage()];
            }
        }
        usort($comments, fn($a, $b) => strcmp((string)$b['publishedAt'], (string)$a['publishedAt']));
        $data = ['sources' => $sources, 'comments' => $comments];
        data_write('comments', ['at' => time(), 'data' => $data]);
        out(with_comment_state($data));

    case 'reply':
        $b = body();
        $text = trim((string)($b['text'] ?? ''));
        $db = db();
        $i = find_index($db['accounts'], (string)($b['accountId'] ?? ''));
        if ($i < 0 || $text === '') fail('Ungültige Anfrage');
        $acc = $db['accounts'][$i];
        $cls = platform($acc['platform']);
        if (!method_exists($cls, 'reply')) fail('Antworten ist auf dieser Plattform nicht möglich.');
        if (ensure_fresh($acc)) save_account($acc);
        $cls::reply($acc, (string)$b['commentId'], $text);
        $reply = ['author' => $acc['name'], 'text' => $text, 'publishedAt' => now_iso(), 'own' => true];
        $key = $acc['id'] . ':' . $b['commentId'];
        $cache = data_read('comments', ['at' => 0, 'data' => null]);
        if ($cache['data']) {
            foreach ($cache['data']['comments'] as &$c) if ($c['id'] === $key) $c['replies'][] = $reply;
            unset($c);
            data_write('comments', $cache);
        }
        db_update(function (array &$db) use ($key) {
            $db['commentState'][$key] = ['done' => true];
        });
        out(['ok' => true, 'reply' => $reply]);

    case 'comment_state':
        $b = body();
        db_update(function (array &$db) use ($b) {
            $id = (string)($b['id'] ?? '');
            if (!empty($b['done'])) $db['commentState'][$id] = ['done' => true];
            else unset($db['commentState'][$id]);
        });
        out(['ok' => true]);
}

function with_comment_state(array $d): array
{
    $state = db()['commentState'];
    $d['comments'] = array_map(fn($c) => $c + ['done' => !empty($state[$c['id']]['done'])], $d['comments']);
    return $d;
}

fail('Unbekannte Aktion', 404);
