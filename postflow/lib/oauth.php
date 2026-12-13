<?php
/** Startet die Anmeldung bei einer Plattform bzw. verarbeitet den Rücksprung. */
function oauth_handle(string $platform): never
{
    start_session();
    $back = function (array $q) {
        header('Location: ' . base_url() . '/#/accounts?' . http_build_query($q));
        exit;
    };
    if (!logged_in()) {
        header('Location: ' . base_url() . '/');
        exit;
    }
    $cls = platform($platform);
    if (!$cls::configured()) $back(['error' => $cls::meta()['name'] . ' ist noch nicht in der config.php eingerichtet.']);

    // Schritt 1: zur Plattform weiterleiten
    if (!isset($_GET['code']) && !isset($_GET['error'])) {
        $state = bin2hex(random_bytes(16));
        $_SESSION['oauth'][$state] = ['platform' => $platform, 'at' => time()];
        header('Location: ' . $cls::authUrl($state));
        exit;
    }

    // Schritt 2: Rücksprung
    $state = (string)($_GET['state'] ?? '');
    $s = $_SESSION['oauth'][$state] ?? null;
    unset($_SESSION['oauth'][$state]);
    if (isset($_GET['error'])) $back(['error' => (string)($_GET['error_description'] ?? $_GET['error'])]);
    if (!$s || $s['platform'] !== $platform || $s['at'] < time() - 900) {
        $back(['error' => 'Anmeldung abgelaufen oder ungültig – bitte erneut versuchen.']);
    }
    session_write_close();
    try {
        $acc = upsert_account($platform, $cls::handleCallback((string)$_GET['code']));
        @unlink(DATA_DIR . '/comments.php');
        $back(['connected' => $acc['id']]);
    } catch (Throwable $e) {
        error_log("[postflow] OAuth $platform: " . $e->getMessage());
        $back(['error' => $cls::meta()['name'] . ': ' . $e->getMessage()]);
    }
}
