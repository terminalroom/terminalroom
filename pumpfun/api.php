<?php
// ============================================================
// ROOM — AI proxy (Anthropic). Frontend POST JSON:
//   { "system": "...", "user": "...", "max_tokens": 600 }
// Balasan: { "ok": true, "text": "..." } / { "ok": false, "error": "..." }
// Key disimpan server-side di config.php (tidak pernah ke browser).
// ============================================================

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { echo json_encode(['ok' => false, 'error' => 'POST_ONLY']); exit; }

require __DIR__ . '/config.php';

if (empty($ANTHROPIC_API_KEY)) { echo json_encode(['ok' => false, 'error' => 'NO_KEY']); exit; }

$raw = file_get_contents('php://input');
$in  = json_decode($raw, true);
if (!is_array($in) || empty($in['user'])) { echo json_encode(['ok' => false, 'error' => 'BAD_INPUT']); exit; }

$system     = isset($in['system']) ? substr((string)$in['system'], 0, 4000) : '';
$user       = substr((string)$in['user'], 0, 12000);
$max_tokens = isset($in['max_tokens']) ? max(50, min(1000, (int)$in['max_tokens'])) : 600;

$payload = [
    'model'      => $ANTHROPIC_MODEL,
    'max_tokens' => $max_tokens,
    'messages'   => [['role' => 'user', 'content' => $user]],
];
if ($system !== '') $payload['system'] = $system;

$ch = curl_init('https://api.anthropic.com/v1/messages');
curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT        => 45,
    CURLOPT_POST           => true,
    CURLOPT_POSTFIELDS     => json_encode($payload),
    CURLOPT_HTTPHEADER     => [
        'Content-Type: application/json',
        'x-api-key: ' . $ANTHROPIC_API_KEY,
        'anthropic-version: 2023-06-01',
    ],
]);
$resp = curl_exec($ch);
$code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$err  = curl_error($ch);
curl_close($ch);

if ($resp === false) { echo json_encode(['ok' => false, 'error' => 'CURL: ' . $err]); exit; }

$j = json_decode($resp, true);
if ($code !== 200 || !isset($j['content'][0]['text'])) {
    $msg = isset($j['error']['message']) ? $j['error']['message'] : ('HTTP_' . $code);
    echo json_encode(['ok' => false, 'error' => $msg]); exit;
}

echo json_encode(['ok' => true, 'text' => $j['content'][0]['text']]);
