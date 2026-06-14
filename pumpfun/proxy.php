<?php
/* ============================================================
   proxy.php — same-origin JSON proxy for data feeds without CORS
   (GeckoTerminal lacks Access-Control-Allow-Origin → browser blocks
   direct fetch). Used by assets/room.js + assets/hero-feed.js for
   GeckoTerminal calls. Whitelisted upstreams only. 45s file cache +
   stale-on-error so a launch-day traffic spike won't hit rate limits.
   ============================================================ */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

$url = isset($_GET['url']) ? (string) $_GET['url'] : '';
$allow = [
  'https://api.geckoterminal.com/',
  'https://api.dexscreener.com/',
  'https://dexscreener.com/',
];
$ok = false;
foreach ($allow as $p) {
  if (strncmp($url, $p, strlen($p)) === 0) { $ok = true; break; }
}
if (!$ok) {
  http_response_code(400);
  echo json_encode(['error' => 'BAD_URL']);
  exit;
}

$ttl   = 45; // seconds
$cache = sys_get_temp_dir() . '/roomproxy_' . md5($url) . '.json';

/* fresh cache hit */
if (is_file($cache) && (time() - filemtime($cache)) < $ttl) {
  header('X-Room-Cache: HIT');
  echo file_get_contents($cache);
  exit;
}

/* fetch upstream */
$body = false; $code = 0;
if (function_exists('curl_init')) {
  $ch = curl_init($url);
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_TIMEOUT        => 12,
    CURLOPT_CONNECTTIMEOUT => 6,
    CURLOPT_HTTPHEADER     => ['Accept: application/json'],
    CURLOPT_USERAGENT      => 'ROOM-Terminal/1.0 (+https://terminalroom.xyz)',
  ]);
  $body = curl_exec($ch);
  $code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
} else {
  $ctx = stream_context_create([
    'http' => [
      'method'  => 'GET',
      'header'  => "Accept: application/json\r\nUser-Agent: ROOM-Terminal/1.0\r\n",
      'timeout' => 12,
    ],
    'ssl' => ['verify_peer' => true, 'verify_peer_name' => true],
  ]);
  $body = @file_get_contents($url, false, $ctx);
  $code = 200;
  if ($body === false && isset($http_response_header)) {
    foreach ($http_response_header as $h) {
      if (preg_match('#HTTP/\S+\s+(\d+)#', $h, $m)) { $code = (int) $m[1]; }
    }
  }
}

if ($body !== false && $body !== '' && $code < 400) {
  @file_put_contents($cache, $body);
  header('X-Room-Cache: MISS');
  echo $body;
  exit;
}

/* upstream failed → serve stale cache if we have any */
if (is_file($cache)) {
  header('X-Room-Cache: STALE');
  echo file_get_contents($cache);
  exit;
}

http_response_code(502);
echo json_encode(['error' => 'UPSTREAM', 'code' => $code]);
