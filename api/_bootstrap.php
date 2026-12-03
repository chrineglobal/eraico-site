<?php
/**
 * ERAICO — socle de l'API d'administration.
 * Stockage : SQLite dans ../_data (dossier interdit d'accès depuis le web).
 * Sécurité : sessions PHP (HttpOnly, SameSite=Strict, Secure), jeton CSRF par en-tête, mots de passe hachés (bcrypt/argon).
 */
declare(strict_types=1);

// Empreinte SHA-256 de la clé d'installation (la clé elle-même n'est jamais stockée ici).
const SETUP_KEY_SHA256 = '2ddb8b2783347b9e48f662587083a53a7bc2253bd0efa79a0da47c53d15a5434';
const DEFAULT_NOTIFY_EMAIL = 'chrine.global@gmail.com';
const ROLES = ['admin' => 3, 'editor' => 2, 'viewer' => 1];

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
header('Referrer-Policy: same-origin');

function data_dir(): string {
  $dir = dirname(__DIR__) . '/_data';
  if (!is_dir($dir)) @mkdir($dir, 0750, true);
  if (!file_exists("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Require all denied\nDeny from all\n");
  if (!file_exists("$dir/index.html")) @file_put_contents("$dir/index.html", '');
  return $dir;
}

function reply(int $code, $data): void { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function fail(int $code, string $error, string $message = ''): void { reply($code, ['ok' => false, 'error' => $error, 'message' => $message]); }

function body(): array {
  static $b = null;
  if ($b !== null) return $b;
  $raw = file_get_contents('php://input', false, null, 0, 2_000_000);
  $b = json_decode($raw ?: '[]', true);
  return is_array($b) ? $b : [];
}

function db(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;
  if (!in_array('sqlite', PDO::getAvailableDrivers(), true)) fail(500, 'no_sqlite', "L'extension PHP pdo_sqlite n'est pas activée.");
  $pdo = new PDO('sqlite:' . data_dir() . '/eraico.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
  $pdo->exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 4000;');
  $pdo->exec(<<<SQL
    CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL, pass TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, last_login TEXT);
    CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS content_revisions (id INTEGER PRIMARY KEY, data TEXT NOT NULL, note TEXT, user_id INTEGER, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS leads (id INTEGER PRIMARY KEY, ref TEXT, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', name TEXT, email TEXT, phone TEXT, company TEXT, services TEXT, budget TEXT, summary TEXT, data TEXT, notes TEXT, locale TEXT, ip_hash TEXT);
    CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY, ts INTEGER NOT NULL, day TEXT NOT NULL, type TEXT NOT NULL, label TEXT, path TEXT, source TEXT, device TEXT, browser TEXT, os TEXT, lang TEXT, visitor TEXT, session TEXT, theme TEXT);
    CREATE INDEX IF NOT EXISTS ev_day ON events(day);
    CREATE INDEX IF NOT EXISTS ev_ts ON events(ts);
    CREATE INDEX IF NOT EXISTS ev_type ON events(type);
    CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, ts TEXT NOT NULL, user_id INTEGER, user_name TEXT, action TEXT NOT NULL, detail TEXT);
    CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, ts INTEGER NOT NULL);
  SQL);
  return $pdo;
}

function now(): string { return gmdate('c'); }
function client_ip(): string { return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'; }
function salt(): string {
  $s = setting('_salt', null);
  if (!$s) { $s = bin2hex(random_bytes(16)); set_setting('_salt', $s); }
  return $s;
}

/* ---------- Réglages ---------- */
function default_settings(): array {
  return [
    'notify_emails' => [DEFAULT_NOTIFY_EMAIL],
    'public' => [
      'sections' => ['order' => ['hero', 'impact', 'founder_guia', 'pillars', 'founder_christian', 'services', 'work', 'founder_princewill', 'audience', 'trust', 'team', 'blog', 'cta', 'contact'], 'hidden' => []],
      'animations' => ['intro' => true, 'smooth' => true, 'reveal' => true],
      'theme' => 'system',
      'banner' => ['enabled' => false, 'text' => ['fr' => '', 'en' => ''], 'link' => '', 'linkLabel' => ['fr' => '', 'en' => ''], 'style' => 'electric'],
      'whatsapp' => ['enabled' => true, 'number' => '+237671812905', 'message' => ['fr' => 'Bonjour ERAICO, je souhaite parler de mon projet.', 'en' => 'Hello ERAICO, I would like to discuss my project.']],
      'popup' => ['enabled' => false, 'delay' => 20, 'title' => ['fr' => '', 'en' => ''], 'text' => ['fr' => '', 'en' => ''], 'cta' => ['fr' => 'Demander un devis', 'en' => 'Request a quote']],
      'integrations' => ['ga4' => '', 'metaPixel' => '', 'gscVerify' => '', 'bingVerify' => ''],
      'works' => null,
      'chatbot' => ['enabled' => true, 'name' => 'Assistant ERAICO', 'teaserDelay' => 12,
        'welcome' => ['fr' => "Bonjour 👋 Je suis l'assistant ERAICO. Je réponds à vos questions sur nos solutions en énergie, robotique, IA et nos services numériques. Comment puis-je vous aider ?", 'en' => "Hi 👋 I'm the ERAICO assistant. I can answer your questions about our energy, robotics and AI solutions and our digital services. How can I help?"],
        'teaser' => ['fr' => 'Une question sur nos services ? Je vous réponds tout de suite.', 'en' => 'A question about our services? I can answer right away.']],
      'seo' => ['title' => ['fr' => '', 'en' => ''], 'description' => ['fr' => '', 'en' => '']],
      'form' => ['steps' => ['org' => true, 'budget' => true], 'requirePhone' => true, 'contactEmail' => 'contact@eraico.cm'],
    ],
  ];
}

function setting(string $k, $default = null) {
  $row = db()->prepare('SELECT v FROM settings WHERE k = ?');
  $row->execute([$k]);
  $v = $row->fetchColumn();
  return $v === false ? $default : json_decode((string) $v, true);
}
function set_setting(string $k, $v): void {
  db()->prepare('INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v')->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE)]);
}
function array_merge_deep(array $base, array $over): array {
  foreach ($over as $k => $v) {
    $isList = is_array($v) && ($v === [] || array_keys($v) === range(0, count($v) - 1));
    if (is_array($v) && !$isList && isset($base[$k]) && is_array($base[$k])) $base[$k] = array_merge_deep($base[$k], $v);
    else $base[$k] = $v;
  }
  return $base;
}
function all_settings(): array { return array_merge_deep(default_settings(), setting('site', []) ?: []); }

/* ---------- Sessions & rôles ---------- */
function start_session(): void {
  if (session_status() === PHP_SESSION_ACTIVE) return;
  session_name('eraico_admin');
  session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https', 'httponly' => true, 'samesite' => 'Strict']);
  session_save_path(data_dir());
  session_start();
  if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(24));
}
function current_user(): ?array {
  start_session();
  if (empty($_SESSION['uid'])) return null;
  $st = db()->prepare('SELECT id, email, name, role, active FROM users WHERE id = ?');
  $st->execute([$_SESSION['uid']]);
  $u = $st->fetch();
  if (!$u || !$u['active']) return null;
  // Expiration après 8 h d'inactivité
  if (($_SESSION['seen'] ?? 0) < time() - 8 * 3600) { session_destroy(); return null; }
  $_SESSION['seen'] = time();
  return $u;
}
function require_role(string $role): array {
  $u = current_user();
  if (!$u) fail(401, 'auth', 'Connexion requise.');
  if (ROLES[$u['role']] < ROLES[$role]) fail(403, 'forbidden', 'Droits insuffisants.');
  $m = $_SERVER['REQUEST_METHOD'] ?? 'GET';
  if ($m !== 'GET' && !hash_equals($_SESSION['csrf'] ?? '', $_SERVER['HTTP_X_CSRF'] ?? '')) fail(419, 'csrf', 'Session expirée, rechargez la page.');
  return $u;
}
function audit(?array $u, string $action, string $detail = ''): void {
  db()->prepare('INSERT INTO audit (ts, user_id, user_name, action, detail) VALUES (?, ?, ?, ?, ?)')->execute([now(), $u['id'] ?? null, $u['name'] ?? 'système', $action, mb_substr($detail, 0, 500)]);
}
function str(array $a, string $k, int $max = 300): string {
  $v = $a[$k] ?? '';
  return is_string($v) ? mb_substr(trim(str_replace(["\0", "\r"], '', $v)), 0, $max) : '';
}
function one_line(string $s): string { return str_replace(["\n", "\r"], ' ', $s); }

function send_mail(array $to, string $subject, string $body, string $replyTo = ''): bool {
  $to = array_values(array_filter($to, fn($e) => filter_var($e, FILTER_VALIDATE_EMAIL)));
  if (!$to) return false;
  $host = preg_replace('/[^a-z0-9.-]/i', '', $_SERVER['HTTP_HOST'] ?? 'eraico.cm');
  $headers = "From: ERAICO <no-reply@$host>\r\nContent-Type: text/plain; charset=UTF-8\r\n";
  if ($replyTo && filter_var($replyTo, FILTER_VALIDATE_EMAIL)) $headers .= "Reply-To: $replyTo\r\n";
  return @mail(implode(',', $to), '=?UTF-8?B?' . base64_encode(one_line($subject)) . '?=', $body, $headers);
}
