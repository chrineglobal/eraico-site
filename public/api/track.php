<?php
// Statistiques intégrées, sans cookie : visiteur = empreinte quotidienne anonymisée (IP + navigateur + sel + jour).
require __DIR__ . '/_bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail(405, 'method');
$ua = $_SERVER['HTTP_USER_AGENT'] ?? '';
if ($ua === '' || preg_match('/bot|crawl|spider|slurp|headless|lighthouse|preview|monitor/i', $ua)) reply(204, null);
$b = body();
$type = preg_replace('/[^a-z_]/', '', (string) ($b['type'] ?? ''));
if (!in_array($type, ['pageview', 'click', 'section', 'quote_open', 'quote_step', 'quote_submit', 'theme', 'lang'], true)) fail(422, 'type');
$day = gmdate('Y-m-d');
$visitor = substr(hash('sha256', client_ip() . '|' . $ua . '|' . salt() . '|' . $day), 0, 20);

$device = preg_match('/tablet|ipad/i', $ua) ? 'Tablette' : (preg_match('/mobi|android|iphone/i', $ua) ? 'Mobile' : 'Ordinateur');
$browser = match (true) {
  str_contains($ua, 'Edg/') => 'Edge', str_contains($ua, 'OPR/') || str_contains($ua, 'Opera') => 'Opera',
  str_contains($ua, 'SamsungBrowser') => 'Samsung Internet', str_contains($ua, 'Chrome/') => 'Chrome',
  str_contains($ua, 'Firefox/') => 'Firefox', str_contains($ua, 'Safari/') => 'Safari', default => 'Autre',
};
$os = match (true) {
  (bool) preg_match('/android/i', $ua) => 'Android', (bool) preg_match('/iphone|ipad|ios/i', $ua) => 'iOS',
  (bool) preg_match('/windows/i', $ua) => 'Windows', (bool) preg_match('/mac os/i', $ua) => 'macOS',
  (bool) preg_match('/linux/i', $ua) => 'Linux', default => 'Autre',
};
// Source : paramètre utm_source, sinon domaine du référent externe
$source = mb_substr(preg_replace('/[^\w.\- ]/u', '', (string) ($b['utm'] ?? '')), 0, 60);
if ($source === '' && !empty($b['ref'])) {
  $h = parse_url((string) $b['ref'], PHP_URL_HOST) ?: '';
  $self = $_SERVER['HTTP_HOST'] ?? '';
  if ($h && $h !== $self) {
    $h = preg_replace('/^(www\.|m\.|l\.|lm\.)/', '', strtolower($h));
    $source = match (true) {
      str_contains($h, 'google') => 'Google', str_contains($h, 'facebook') || $h === 'fb.com' => 'Facebook',
      str_contains($h, 'instagram') => 'Instagram', str_contains($h, 'linkedin') || $h === 'lnkd.in' => 'LinkedIn',
      str_contains($h, 'whatsapp') || $h === 'wa.me' => 'WhatsApp', str_contains($h, 'bing') => 'Bing',
      str_contains($h, 't.co') || str_contains($h, 'twitter') || str_contains($h, 'x.com') => 'X / Twitter',
      default => mb_substr($h, 0, 60),
    };
  }
}
$label = mb_substr(preg_replace('/[\x00-\x1F]/', '', (string) ($b['label'] ?? '')), 0, 80);
$session = preg_replace('/[^a-z0-9]/i', '', (string) ($b['sid'] ?? '')) ?: $visitor;
$lang = preg_replace('/[^a-zA-Z-]/', '', substr((string) ($b['lang'] ?? ''), 0, 10));
$theme = in_array($b['theme'] ?? '', ['light', 'dark'], true) ? $b['theme'] : '';
$path = mb_substr(preg_replace('/[^\w\/#?=&.\-]/u', '', (string) ($b['path'] ?? '/')), 0, 120);

db()->prepare('INSERT INTO events (ts, day, type, label, path, source, device, browser, os, lang, visitor, session, theme) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
  ->execute([time(), $day, $type, $label, $path, $source, $device, $browser, $os, $lang, $visitor, substr($session, 0, 24), $theme]);
// Purge des données de plus de 13 mois (environ 1 fois sur 500)
if (random_int(1, 500) === 1) db()->prepare('DELETE FROM events WHERE ts < ?')->execute([time() - 400 * 86400]);
reply(204, null);
