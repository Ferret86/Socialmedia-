<?php
declare(strict_types=1);

define('ROOT', dirname(__DIR__));
define('DATA_DIR', ROOT . '/data');
define('UPLOAD_DIR', ROOT . '/uploads');
const PLATFORMS = ['tiktok', 'instagram', 'youtube', 'discord'];

$GLOBALS['CONFIG'] = is_file(ROOT . '/config.php') ? (require ROOT . '/config.php') : [];

function cfg(string $key): string
{
    return trim((string)($GLOBALS['CONFIG'][$key] ?? ''));
}

function is_https(): bool
{
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (($_SERVER['SERVER_PORT'] ?? '') === '443');
}

/** Öffentliche Basis-Adresse der App (ohne abschließenden Slash). */
function base_url(): string
{
    if (cfg('base_url') !== '') return rtrim(cfg('base_url'), '/');
    $dir = str_replace('\\', '/', dirname($_SERVER['SCRIPT_NAME'] ?? '/'));
    if (basename($dir) === 'auth') $dir = dirname($dir);
    $dir = rtrim($dir, '/');
    return (is_https() ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost') . $dir;
}

function redirect_uri(string $platform): string
{
    return base_url() . "/auth/$platform.php";
}

// ---------- Session / Login ----------
function start_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) return;
    $path = parse_url(base_url(), PHP_URL_PATH) ?: '/';
    session_name('postflow');
    session_set_cookie_params([
        'lifetime' => 60 * 60 * 24 * 30,
        'path' => rtrim($path, '/') . '/',
        'secure' => is_https(),
        'httponly' => true,
        'samesite' => 'Lax', // Lax, damit der Rücksprung von TikTok/Instagram/Google eingeloggt bleibt
    ]);
    ini_set('session.gc_maxlifetime', (string)(60 * 60 * 24 * 30));
    session_start();
}

function logged_in(): bool
{
    start_session();
    return !empty($_SESSION['auth']) && ($_SESSION['pwh'] ?? '') === password_fingerprint();
}

/** Ändert sich das Passwort in config.php, werden alle Sitzungen ungültig. */
function password_fingerprint(): string
{
    return hash('sha256', 'postflow|' . cfg('password'));
}

// ---------- Datenbank (JSON-Datei, gegen direkten Abruf geschützt) ----------
const DB_GUARD = "<?php exit; ?>\n";

function data_read(string $name, array $default = []): array
{
    $file = DATA_DIR . "/$name.php";
    if (!is_file($file)) return $default;
    $raw = (string)file_get_contents($file);
    if (str_starts_with($raw, DB_GUARD)) $raw = substr($raw, strlen(DB_GUARD));
    $data = json_decode($raw, true);
    return is_array($data) ? array_replace($default, $data) : $default;
}

function data_write(string $name, array $data): void
{
    $file = DATA_DIR . "/$name.php";
    $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
    $json = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
    if (file_put_contents($tmp, DB_GUARD . $json) === false) {
        throw new RuntimeException('Kann nicht in den Ordner „data“ schreiben – bitte Schreibrechte prüfen (chmod 755/775).');
    }
    @chmod($tmp, 0600);
    rename($tmp, $file);
}

function db_default(): array
{
    return ['accounts' => [], 'posts' => [], 'active' => [], 'commentState' => []];
}

function db(): array
{
    return data_read('db', db_default());
}

/** Liest, verändert und speichert die Datenbank unter exklusiver Sperre. */
function db_update(callable $fn)
{
    $fp = fopen(DATA_DIR . '/db.lock', 'c');
    if (!$fp) throw new RuntimeException('Kann nicht in den Ordner „data“ schreiben – bitte Schreibrechte prüfen.');
    flock($fp, LOCK_EX);
    try {
        $db = db();
        $result = $fn($db);
        data_write('db', $db);
        return $result;
    } finally {
        flock($fp, LOCK_UN);
        fclose($fp);
    }
}

function uid(string $prefix = ''): string
{
    return $prefix . bin2hex(random_bytes(8));
}

function now_iso(): string
{
    return gmdate('Y-m-d\TH:i:s\Z');
}

function public_account(array $a): array
{
    unset($a['tokens'], $a['webhookUrl']);
    return $a;
}

function find_index(array $list, string $id): int
{
    foreach ($list as $i => $x) if (($x['id'] ?? null) === $id) return $i;
    return -1;
}

// ---------- HTTP-Client ----------
class ApiError extends RuntimeException
{
    public $data;
    public bool $unsupported = false;
}

/**
 * Optionen: headers (assoc), json, form, multipart, file => [path, offset, length], progress => fn(float)
 * Rückgabe: ['data' => mixed, 'headers' => assoc (kleingeschrieben), 'status' => int]
 */
function http_full(string $method, string $url, array $o = []): array
{
    $ch = curl_init($url);
    $headers = ['Expect:'];
    foreach ($o['headers'] ?? [] as $k => $v) $headers[] = "$k: $v";
    $respHeaders = [];
    $fp = null;
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CUSTOMREQUEST => $method,
        CURLOPT_CONNECTTIMEOUT => 20,
        CURLOPT_TIMEOUT => 0,
        CURLOPT_USERAGENT => 'Postflow/1.0',
        CURLOPT_HEADERFUNCTION => function ($ch, $line) use (&$respHeaders) {
            $p = strpos($line, ':');
            if ($p !== false) $respHeaders[strtolower(trim(substr($line, 0, $p)))] = trim(substr($line, $p + 1));
            return strlen($line);
        },
    ]);
    if (array_key_exists('json', $o)) {
        $headers[] = 'Content-Type: application/json; charset=UTF-8';
        curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($o['json'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
    } elseif (isset($o['form'])) {
        $headers[] = 'Content-Type: application/x-www-form-urlencoded';
        curl_setopt($ch, CURLOPT_POSTFIELDS, http_build_query($o['form']));
    } elseif (isset($o['multipart'])) {
        curl_setopt($ch, CURLOPT_POSTFIELDS, $o['multipart']);
    } elseif (isset($o['file'])) {
        [$path, $offset, $length] = $o['file'];
        $fp = fopen($path, 'rb');
        fseek($fp, $offset);
        curl_setopt_array($ch, [
            CURLOPT_UPLOAD => true,
            CURLOPT_INFILE => $fp,
            CURLOPT_INFILESIZE => $length,
            CURLOPT_CUSTOMREQUEST => $method,
        ]);
        $headers[] = "Content-Length: $length";
    }
    if (isset($o['progress'])) {
        $cb = $o['progress'];
        curl_setopt($ch, CURLOPT_NOPROGRESS, false);
        curl_setopt($ch, CURLOPT_XFERINFOFUNCTION, function ($ch, $dlt, $dl, $ult, $ul) use ($cb) {
            if ($ult > 0) $cb($ul / $ult);
            return 0;
        });
    }
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    $body = curl_exec($ch);
    $status = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    if ($fp) fclose($fp);
    if ($body === false) throw new ApiError("Verbindung fehlgeschlagen: $err");

    $data = json_decode((string)$body, true);
    if ($data === null && $body !== '' && $body !== 'null') $data = $body;
    $tiktokError = is_array($data) && is_array($data['error'] ?? null) && isset($data['error']['code']) && $data['error']['code'] !== 'ok';
    if ($status >= 400 || $tiktokError) {
        $e = new ApiError(api_error_message($data) ?: "HTTP-Fehler $status");
        $e->data = $data;
        throw $e;
    }
    return ['data' => $data, 'headers' => $respHeaders, 'status' => $status];
}

function http(string $method, string $url, array $o = [])
{
    return http_full($method, $url, $o)['data'];
}

function api_error_message($d): ?string
{
    if (!$d) return null;
    if (is_string($d)) return mb_substr(strip_tags($d), 0, 300);
    return $d['error']['message'] ?? $d['error']['errors'][0]['message'] ?? $d['error_description'] ?? $d['error_message']
        ?? $d['message'] ?? (is_string($d['error'] ?? null) ? $d['error'] : null);
}

// ---------- Plattformen ----------
require_once __DIR__ . '/platforms/youtube.php';
require_once __DIR__ . '/platforms/instagram.php';
require_once __DIR__ . '/platforms/tiktok.php';
require_once __DIR__ . '/platforms/discord.php';

function platform(string $id): string
{
    return [
        'youtube' => YouTube::class,
        'instagram' => Instagram::class,
        'tiktok' => TikTok::class,
        'discord' => Discord::class,
    ][$id] ?? throw new InvalidArgumentException('Unbekannte Plattform');
}

/** Erneuert abgelaufene Tokens. Gibt true zurück, wenn sich das Konto geändert hat. */
function ensure_fresh(array &$acc): bool
{
    $cls = platform($acc['platform']);
    return method_exists($cls, 'refresh') ? $cls::refresh($acc) : false;
}

function save_account(array $acc): void
{
    db_update(function (array &$db) use ($acc) {
        $i = find_index($db['accounts'], $acc['id']);
        if ($i >= 0) $db['accounts'][$i] = $acc;
    });
}

function upsert_account(string $platform, array $data): array
{
    return db_update(function (array &$db) use ($platform, $data) {
        foreach ($db['accounts'] as $i => $a) {
            if ($a['platform'] === $platform && $a['externalId'] === $data['externalId']) {
                $db['accounts'][$i] = array_replace($a, $data, ['updatedAt' => now_iso()]);
                $db['active'][$platform] = $a['id'];
                return $db['accounts'][$i];
            }
        }
        $acc = array_replace(['id' => uid('acc_'), 'platform' => $platform, 'createdAt' => now_iso()], $data);
        $db['accounts'][] = $acc;
        $db['active'][$platform] = $acc['id'];
        return $acc;
    });
}
require_once __DIR__ . '/mail.php';
require_once __DIR__ . '/oauth.php';
