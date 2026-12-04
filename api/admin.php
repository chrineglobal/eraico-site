<?php
/**
 * ERAICO — API du tableau de bord. ?action=…
 * Rôles : viewer (lecture), editor (contenu, demandes), admin (réglages, utilisateurs, suppression).
 */
require __DIR__ . '/_bootstrap.php';

$action = $_GET['action'] ?? '';
$b = body();

/* ---------- Statistiques ---------- */
function range_days(): int { return max(1, min(365, (int) ($_GET['days'] ?? 30))); }

function stats(): array {
  $days = range_days();
  $from = gmdate('Y-m-d', time() - ($days - 1) * 86400);
  $prevFrom = gmdate('Y-m-d', time() - (2 * $days - 1) * 86400);
  $q = fn(string $sql, array $p = []) => (function () use ($sql, $p) { $st = db()->prepare($sql); $st->execute($p); return $st; })();

  $kpi = fn(string $a, string $z) => $q("SELECT COUNT(DISTINCT visitor) v, SUM(type='pageview') pv, COUNT(DISTINCT session) s FROM events WHERE day >= ? AND day < ?", [$a, $z])->fetch();
  $tomorrow = gmdate('Y-m-d', time() + 86400);
  $cur = $kpi($from, $tomorrow);
  $prev = $kpi($prevFrom, $from);
  $leadsCur = (int) $q('SELECT COUNT(*) FROM leads WHERE created_at >= ?', [$from])->fetchColumn();
  $leadsPrev = (int) $q('SELECT COUNT(*) FROM leads WHERE created_at >= ? AND created_at < ?', [$prevFrom, $from])->fetchColumn();

  // Série quotidienne complète (jours sans visite = 0)
  $rows = $q("SELECT day, COUNT(DISTINCT visitor) v, SUM(type='pageview') pv FROM events WHERE day >= ? GROUP BY day", [$from])->fetchAll();
  $map = []; foreach ($rows as $r) $map[$r['day']] = $r;
  $lrows = $q("SELECT substr(created_at,1,10) d, COUNT(*) n FROM leads WHERE created_at >= ? GROUP BY d", [$from])->fetchAll();
  $lmap = []; foreach ($lrows as $r) $lmap[$r['d']] = (int) $r['n'];
  $series = [];
  for ($i = $days - 1; $i >= 0; $i--) {
    $d = gmdate('Y-m-d', time() - $i * 86400);
    $series[] = ['day' => $d, 'visitors' => (int) ($map[$d]['v'] ?? 0), 'pageviews' => (int) ($map[$d]['pv'] ?? 0), 'leads' => $lmap[$d] ?? 0];
  }

  $top = fn(string $col, string $where = "type='pageview'", int $limit = 8) =>
    $q("SELECT COALESCE(NULLIF($col,''),'(direct)') AS label, COUNT(DISTINCT visitor) AS n FROM events WHERE day >= ? AND $where GROUP BY 1 ORDER BY n DESC LIMIT $limit", [$from])->fetchAll();

  $clicks = $q("SELECT label, COUNT(*) n FROM events WHERE day >= ? AND type='click' GROUP BY label ORDER BY n DESC LIMIT 10", [$from])->fetchAll();
  $sections = $q("SELECT label, COUNT(DISTINCT session) n FROM events WHERE day >= ? AND type='section' GROUP BY label ORDER BY n DESC", [$from])->fetchAll();
  $funnelSteps = [];
  foreach (['quote_open' => 'Ouverture', 'quote_step_1' => 'Profil', 'quote_step_2' => 'Besoins', 'quote_step_3' => 'Détails', 'quote_step_4' => 'Organisation', 'quote_step_5' => 'Budget', 'quote_step_6' => 'Coordonnées', 'quote_submit' => 'Envoi'] as $k => $label) {
    $where = str_starts_with($k, 'quote_step_') ? "type='quote_step' AND label=?" : "type=?";
    $param = str_starts_with($k, 'quote_step_') ? substr($k, 11) : $k;
    $funnelSteps[] = ['label' => $label, 'n' => (int) $q("SELECT COUNT(DISTINCT session) FROM events WHERE day >= ? AND $where", [$from, $param])->fetchColumn()];
  }
  $live = (int) $q('SELECT COUNT(DISTINCT visitor) FROM events WHERE ts >= ?', [time() - 300])->fetchColumn();
  $recent = $q("SELECT ts, type, label, path, source, device, browser, lang FROM events ORDER BY id DESC LIMIT 25")->fetchAll();

  return [
    'days' => $days,
    'kpi' => [
      'visitors' => (int) $cur['v'], 'visitorsPrev' => (int) $prev['v'],
      'pageviews' => (int) $cur['pv'], 'pageviewsPrev' => (int) $prev['pv'],
      'sessions' => (int) $cur['s'], 'leads' => $leadsCur, 'leadsPrev' => $leadsPrev,
      'conversion' => $cur['v'] ? round($leadsCur / (int) $cur['v'] * 100, 2) : 0,
      'live' => $live,
    ],
    'series' => $series,
    'sources' => $top('source'), 'devices' => $top('device'), 'browsers' => $top('browser'), 'os' => $top('os'), 'langs' => $top('lang'),
    'themes' => $top('theme'), 'clicks' => $clicks, 'sections' => $sections, 'funnel' => $funnelSteps, 'recent' => $recent,
  ];
}

/** Réalisations : liste nettoyée (textes bornés, liens http(s) ou chemins locaux uniquement). */
function clean_works($list): ?array {
  if ($list === null) return null;
  $out = [];
  $l10n = fn($v, int $max) => ['fr' => is_array($v) ? mb_substr(trim((string) ($v['fr'] ?? '')), 0, $max) : '', 'en' => is_array($v) ? mb_substr(trim((string) ($v['en'] ?? '')), 0, $max) : ''];
  $link = fn($u) => (is_string($u) && preg_match('#^(https?://|/)[^\s"<>]*$#', trim($u))) ? trim($u) : '';
  foreach (array_slice((array) $list, 0, 40) as $w) {
    if (!is_array($w) || trim((string) ($w['name'] ?? '')) === '') continue;
    $out[] = [
      'id' => preg_replace('/[^a-z0-9-]/', '', (string) ($w['id'] ?? '')) ?: bin2hex(random_bytes(4)),
      'name' => mb_substr(trim((string) $w['name']), 0, 80),
      'category' => $l10n($w['category'] ?? [], 80), 'text' => $l10n($w['text'] ?? [], 600),
      'tags' => array_slice(array_values(array_filter(array_map(fn($t) => mb_substr(trim((string) $t), 0, 30), (array) ($w['tags'] ?? [])))), 0, 6),
      'url' => $link($w['url'] ?? ''), 'image' => $link($w['image'] ?? ''),
      'status' => ($w['status'] ?? '') === 'progress' ? 'progress' : 'live',
      'mock' => in_array($w['mock'] ?? '', ['dashboard', 'mobile', 'market', 'website'], true) ? $w['mock'] : 'website',
      'hidden' => !empty($w['hidden']),
    ];
  }
  return $out;
}

switch ($action) {
  /* ----- Tableau de bord ----- */
  case 'stats':
    require_role('viewer');
    reply(200, ['ok' => true] + stats());

  /* ----- Contenu ----- */
  case 'content.get':
    require_role('viewer');
    $rev = db()->query('SELECT id, data, note, created_at FROM content_revisions ORDER BY id DESC LIMIT 1')->fetch();
    reply(200, ['ok' => true, 'content' => $rev ? json_decode($rev['data'], true) : new stdClass(), 'version' => (int) ($rev['id'] ?? 0)]);

  case 'content.save':
    $u = require_role('editor');
    $data = $b['content'] ?? null;
    if (!is_array($data)) fail(422, 'invalid');
    $json = json_encode($data, JSON_UNESCAPED_UNICODE);
    if (strlen($json) > 1_500_000) fail(413, 'too_large');
    db()->prepare('INSERT INTO content_revisions (data, note, user_id, created_at) VALUES (?, ?, ?, ?)')->execute([$json, str($b, 'note', 200), $u['id'], now()]);
    db()->exec('DELETE FROM content_revisions WHERE id NOT IN (SELECT id FROM content_revisions ORDER BY id DESC LIMIT 50)');
    audit($u, 'content.save', str($b, 'note', 200));
    reply(200, ['ok' => true, 'version' => (int) db()->lastInsertId()]);

  case 'content.history':
    require_role('viewer');
    reply(200, ['ok' => true, 'items' => db()->query('SELECT r.id, r.note, r.created_at, u.name FROM content_revisions r LEFT JOIN users u ON u.id = r.user_id ORDER BY r.id DESC LIMIT 50')->fetchAll()]);

  case 'content.restore':
    $u = require_role('editor');
    $st = db()->prepare('SELECT data FROM content_revisions WHERE id = ?'); $st->execute([(int) ($b['id'] ?? 0)]);
    $data = $st->fetchColumn();
    if ($data === false) fail(404, 'not_found');
    db()->prepare('INSERT INTO content_revisions (data, note, user_id, created_at) VALUES (?, ?, ?, ?)')->execute([$data, 'Restauration de la version #' . (int) $b['id'], $u['id'], now()]);
    audit($u, 'content.restore', '#' . (int) $b['id']);
    reply(200, ['ok' => true]);

  /* ----- Réglages ----- */
  case 'settings.get':
    require_role('viewer');
    $s = all_settings(); unset($s['_salt']);
    reply(200, ['ok' => true, 'settings' => $s]);

  case 'settings.save':
    $u = require_role('editor');
    $in = $b['settings'] ?? null;
    if (!is_array($in)) fail(422, 'invalid');
    $cur = setting('site', []) ?: [];
    // Les éditeurs modifient l'affichage ; seuls les admins changent les destinataires et les intégrations.
    if ($u['role'] !== 'admin') { unset($in['notify_emails']); unset($in['public']['integrations']); }
    if (isset($in['notify_emails'])) {
      $in['notify_emails'] = array_values(array_unique(array_filter(array_map(fn($e) => strtolower(trim((string) $e)), (array) $in['notify_emails']), fn($e) => filter_var($e, FILTER_VALIDATE_EMAIL))));
    }
    if (isset($in['public']['integrations'])) {
      $g = (string) ($in['public']['integrations']['ga4'] ?? ''); $m = (string) ($in['public']['integrations']['metaPixel'] ?? '');
      $gv = (string) ($in['public']['integrations']['gscVerify'] ?? ''); $bv = (string) ($in['public']['integrations']['bingVerify'] ?? '');
      $in['public']['integrations'] = ['ga4' => preg_match('/^G-[A-Z0-9]{4,15}$/', $g) ? $g : '', 'metaPixel' => preg_match('/^\d{6,20}$/', $m) ? $m : '',
        'gscVerify' => preg_match('/^[A-Za-z0-9_-]{10,100}$/', $gv) ? $gv : '', 'bingVerify' => preg_match('/^[A-Za-z0-9_-]{10,100}$/', $bv) ? $bv : ''];
    }
    if (array_key_exists('works', $in['public'] ?? [])) $in['public']['works'] = clean_works($in['public']['works']);
    set_setting('site', array_merge_deep($cur, $in));
    audit($u, 'settings.save', implode(', ', array_keys($in['public'] ?? [])) . (isset($in['notify_emails']) ? ' notify_emails' : ''));
    reply(200, ['ok' => true, 'settings' => all_settings()]);

  /* ----- Demandes de devis ----- */
  case 'leads.list':
    require_role('viewer');
    $where = []; $p = [];
    if (!empty($_GET['status'])) { $where[] = 'status = ?'; $p[] = $_GET['status']; }
    if (!empty($_GET['q'])) { $where[] = '(name LIKE ? OR email LIKE ? OR company LIKE ? OR ref LIKE ? OR summary LIKE ?)'; $like = '%' . $_GET['q'] . '%'; array_push($p, $like, $like, $like, $like, $like); }
    $sql = 'SELECT id, ref, created_at, status, name, email, phone, company, services, budget, summary, notes, locale FROM leads' . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY id DESC LIMIT 500';
    $st = db()->prepare($sql); $st->execute($p);
    $counts = db()->query('SELECT status, COUNT(*) n FROM leads GROUP BY status')->fetchAll(PDO::FETCH_KEY_PAIR);
    reply(200, ['ok' => true, 'items' => $st->fetchAll(), 'counts' => $counts]);

  case 'leads.update':
    $u = require_role('editor');
    $id = (int) ($b['id'] ?? 0);
    $status = in_array($b['status'] ?? '', ['new', 'contacted', 'quoted', 'won', 'lost'], true) ? $b['status'] : null;
    if ($status) db()->prepare('UPDATE leads SET status = ? WHERE id = ?')->execute([$status, $id]);
    if (array_key_exists('notes', $b)) db()->prepare('UPDATE leads SET notes = ? WHERE id = ?')->execute([str($b, 'notes', 5000), $id]);
    audit($u, 'leads.update', "#$id " . ($status ?? 'notes'));
    reply(200, ['ok' => true]);

  case 'leads.delete':
    $u = require_role('admin');
    $id = (int) ($b['id'] ?? 0);
    db()->prepare('DELETE FROM leads WHERE id = ?')->execute([$id]);
    audit($u, 'leads.delete', "#$id");
    reply(200, ['ok' => true]);

  case 'leads.export':
    require_role('viewer');
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="eraico-demandes-' . gmdate('Y-m-d') . '.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");
    fputcsv($out, ['Référence', 'Date', 'Statut', 'Nom', 'E-mail', 'Téléphone', 'Organisation', 'Services', 'Budget', 'Notes', 'Détail'], ';');
    foreach (db()->query('SELECT * FROM leads ORDER BY id DESC') as $r) fputcsv($out, [$r['ref'], $r['created_at'], $r['status'], $r['name'], $r['email'], $r['phone'], $r['company'], $r['services'], $r['budget'], $r['notes'], $r['summary']], ';');
    exit;

  /* ----- Utilisateurs ----- */
  case 'users.list':
    require_role('admin');
    reply(200, ['ok' => true, 'items' => db()->query('SELECT id, email, name, role, active, created_at, last_login FROM users ORDER BY id')->fetchAll()]);

  case 'users.save':
    $u = require_role('admin');
    $id = (int) ($b['id'] ?? 0);
    $email = strtolower(str($b, 'email')); $name = str($b, 'name', 80);
    $role = array_key_exists($b['role'] ?? '', ROLES) ? $b['role'] : 'viewer';
    $active = !empty($b['active']) ? 1 : 0;
    $pass = (string) ($b['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($name) < 2) fail(422, 'invalid', 'Nom et e-mail valides requis.');
    if ($pass !== '' && strlen($pass) < 10) fail(422, 'weak', 'Mot de passe : 10 caractères minimum.');
    if ($id === (int) $u['id'] && ($role !== 'admin' || !$active)) fail(422, 'self', 'Vous ne pouvez pas retirer vos propres droits administrateur.');
    try {
      if ($id) {
        db()->prepare('UPDATE users SET email = ?, name = ?, role = ?, active = ? WHERE id = ?')->execute([$email, $name, $role, $active, $id]);
        if ($pass !== '') db()->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash($pass, PASSWORD_DEFAULT), $id]);
      } else {
        if ($pass === '') fail(422, 'weak', 'Définissez un mot de passe initial.');
        db()->prepare('INSERT INTO users (email, name, role, active, pass, created_at) VALUES (?, ?, ?, ?, ?, ?)')->execute([$email, $name, $role, $active, password_hash($pass, PASSWORD_DEFAULT), now()]);
      }
    } catch (PDOException $e) { fail(409, 'exists', 'Cet e-mail est déjà utilisé.'); }
    audit($u, $id ? 'users.update' : 'users.create', "$name ($role)");
    reply(200, ['ok' => true]);

  case 'users.delete':
    $u = require_role('admin');
    $id = (int) ($b['id'] ?? 0);
    if ($id === (int) $u['id']) fail(422, 'self', 'Vous ne pouvez pas supprimer votre propre compte.');
    db()->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
    audit($u, 'users.delete', "#$id");
    reply(200, ['ok' => true]);

  /* ----- Journal ----- */
  case 'audit':
    require_role('admin');
    reply(200, ['ok' => true, 'items' => db()->query('SELECT ts, user_name, action, detail FROM audit ORDER BY id DESC LIMIT 200')->fetchAll()]);

  /* ----- Médias ----- */
  case 'upload':
    $u = require_role('editor');
    $f = $_FILES['file'] ?? null;
    if (!$f || $f['error'] !== UPLOAD_ERR_OK) fail(400, 'upload', 'Fichier manquant.');
    if ($f['size'] > 5 * 1024 * 1024) fail(413, 'size', 'Image trop lourde (5 Mo maximum).');
    $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $mime = (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']);
    if (!isset($types[$mime]) || !@getimagesize($f['tmp_name'])) fail(415, 'type', 'Formats acceptés : JPG, PNG, WebP.');
    $dir = dirname(__DIR__) . '/uploads';
    if (!is_dir($dir)) @mkdir($dir, 0755, true);
    if (!file_exists("$dir/.htaccess")) @file_put_contents("$dir/.htaccess", "Options -Indexes\n<FilesMatch \"\\.(php|phtml|phar|html?|js)$\">\nRequire all denied\n</FilesMatch>\n");
    $name = gmdate('Ymd') . '-' . bin2hex(random_bytes(6)) . '.' . $types[$mime];
    if (!move_uploaded_file($f['tmp_name'], "$dir/$name")) fail(500, 'store');
    audit($u, 'upload', $name);
    reply(200, ['ok' => true, 'url' => "/uploads/$name"]);

  case 'media':
    require_role('viewer');
    $dir = dirname(__DIR__) . '/uploads';
    $items = is_dir($dir) ? array_values(array_filter(scandir($dir, SCANDIR_SORT_DESCENDING), fn($n) => preg_match('/\.(jpe?g|png|webp)$/i', $n))) : [];
    reply(200, ['ok' => true, 'items' => array_map(fn($n) => '/uploads/' . $n, $items)]);
}
fail(400, 'action', 'Action inconnue.');
