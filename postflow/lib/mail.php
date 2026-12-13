<?php
/** Verschickt eine Text-Mail über SMTP (falls konfiguriert) oder PHPs mail(). */
function send_mail(string $to, string $subject, string $body): void
{
    $host = preg_replace(['/:\d+$/', '/^www\./'], '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost'));
    $from = cfg('mail_from') ?: cfg('smtp_user') ?: "postflow@$host";
    $subjectEnc = '=?UTF-8?B?' . base64_encode($subject) . '?=';
    $headers = [
        'From: Postflow <' . $from . '>',
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        'Date: ' . date('r'),
        'Message-ID: <' . bin2hex(random_bytes(12)) . '@' . (explode('@', $from)[1] ?? 'postflow') . '>',
    ];
    $encoded = rtrim(chunk_split(base64_encode($body), 76, "\r\n"));

    if (cfg('smtp_host') === '') {
        $params = filter_var($from, FILTER_VALIDATE_EMAIL) ? '-f' . $from : '';
        if (!@mail($to, $subjectEnc, $encoded, implode("\r\n", $headers), $params)) {
            throw new RuntimeException('E-Mail konnte nicht versendet werden. Bitte SMTP-Daten in der config.php eintragen.');
        }
        return;
    }
    smtp_send($from, $to, array_merge(["To: <$to>", "Subject: $subjectEnc"], $headers), $encoded);
}

function smtp_send(string $from, string $to, array $headers, string $body): void
{
    $host = cfg('smtp_host');
    $port = (int)($GLOBALS['CONFIG']['smtp_port'] ?? 587) ?: 587;
    $ssl = $port === 465;
    $ctx = stream_context_create(['ssl' => ['verify_peer' => true, 'verify_peer_name' => true, 'SNI_enabled' => true, 'peer_name' => $host]]);
    $fp = @stream_socket_client(($ssl ? 'ssl://' : 'tcp://') . "$host:$port", $errno, $errstr, 15, STREAM_CLIENT_CONNECT, $ctx);
    if (!$fp) throw new RuntimeException("SMTP-Server nicht erreichbar ($host:$port): $errstr");
    stream_set_timeout($fp, 20);

    $read = function () use ($fp): array {
        $lines = '';
        while (($line = fgets($fp, 1024)) !== false) {
            $lines .= $line;
            if (strlen($line) < 4 || $line[3] === ' ') break;
        }
        return [(int)substr($lines, 0, 3), trim($lines)];
    };
    $cmd = function (string $c, array $ok, string $shown = null) use ($fp, $read): string {
        fwrite($fp, $c . "\r\n");
        [$code, $msg] = $read();
        if (!in_array($code, $ok, true)) throw new RuntimeException('SMTP-Fehler bei „' . ($shown ?? strtok($c, ' ')) . "“: $msg");
        return $msg;
    };

    try {
        [$code, $msg] = $read();
        if ($code !== 220) throw new RuntimeException("SMTP-Begrüßung fehlgeschlagen: $msg");
        $me = gethostname() ?: 'localhost';
        $ehlo = $cmd("EHLO $me", [250]);
        if (!$ssl && stripos($ehlo, 'STARTTLS') !== false) {
            $cmd('STARTTLS', [220]);
            if (!stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) {
                throw new RuntimeException('TLS-Verschlüsselung mit dem SMTP-Server fehlgeschlagen.');
            }
            $cmd("EHLO $me", [250]);
        } elseif (!$ssl) {
            throw new RuntimeException('Der SMTP-Server bietet keine Verschlüsselung an – bitte Port 465 oder 587 verwenden.');
        }
        if (cfg('smtp_user') !== '') {
            $cmd('AUTH LOGIN', [334]);
            $cmd(base64_encode(cfg('smtp_user')), [334], 'Benutzername');
            $cmd(base64_encode((string)($GLOBALS['CONFIG']['smtp_password'] ?? '')), [235], 'Passwort');
        }
        $cmd("MAIL FROM:<$from>", [250]);
        $cmd("RCPT TO:<$to>", [250, 251]);
        $cmd('DATA', [354]);
        $cmd(implode("\r\n", $headers) . "\r\n\r\n" . $body . "\r\n.", [250], 'Nachricht');
        $cmd('QUIT', [221]);
    } finally {
        fclose($fp);
    }
}
