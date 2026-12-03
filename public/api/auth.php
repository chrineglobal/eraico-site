<?php
require __DIR__ . '/_bootstrap.php';

$action = $_GET['action'] ?? 'me';
start_session();
$count = (int) db()->query('SELECT COUNT(*) FROM users')->fetchColumn();

switch ($action) {
  case 'me':
    $u = current_user();
    reply(200, ['ok' => true, 'user' => $u, 'csrf' => $_SESSION['csrf'], 'needsSetup' => $count === 0]);

  case 'setup': // création du premier administrateur, protégée par la clé d'installation
    if ($count > 0) fail(409, 'done', 'Le compte administrateur existe déjà.');
    $b = body();
    if (!hash_equals(SETUP_KEY_SHA256, hash('sha256', str($b, 'key', 200)))) { sleep(2); fail(403, 'key', "Clé d'installation invalide."); }
    $email = strtolower(str($b, 'email')); $name = str($b, 'name', 80); $pass = (string) ($b['password'] ?? '');
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($name) < 2 || strlen($pass) < 10) fail(422, 'invalid', 'E-mail, nom et mot de passe (10 caractères minimum) requis.');
    db()->prepare('INSERT INTO users (email, name, role, pass, created_at) VALUES (?, ?, ?, ?, ?)')->execute([$email, $name, 'admin', password_hash($pass, PASSWORD_DEFAULT), now()]);
    $id = (int) db()->lastInsertId();
    session_regenerate_id(true); $_SESSION['uid'] = $id; $_SESSION['seen'] = time();
    audit(['id' => $id, 'name' => $name], 'setup', 'Création du compte administrateur');
    reply(200, ['ok' => true]);

  case 'login':
    $ip = client_ip();
    db()->prepare('DELETE FROM login_attempts WHERE ts < ?')->execute([time() - 900]);
    $n = db()->prepare('SELECT COUNT(*) FROM login_attempts WHERE ip = ?'); $n->execute([$ip]);
    if ((int) $n->fetchColumn() >= 8) fail(429, 'rate', 'Trop de tentatives. Réessayez dans 15 minutes.');
    $b = body();
    $st = db()->prepare('SELECT * FROM users WHERE email = ? AND active = 1'); $st->execute([strtolower(str($b, 'email'))]);
    $u = $st->fetch();
    if (!$u || !password_verify((string) ($b['password'] ?? ''), $u['pass'])) {
      db()->prepare('INSERT INTO login_attempts (ip, ts) VALUES (?, ?)')->execute([$ip, time()]);
      usleep(600000);
      fail(401, 'credentials', 'E-mail ou mot de passe incorrect.');
    }
    if (password_needs_rehash($u['pass'], PASSWORD_DEFAULT)) db()->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash((string) $b['password'], PASSWORD_DEFAULT), $u['id']]);
    session_regenerate_id(true); $_SESSION['uid'] = (int) $u['id']; $_SESSION['seen'] = time(); $_SESSION['csrf'] = bin2hex(random_bytes(24));
    db()->prepare('UPDATE users SET last_login = ? WHERE id = ?')->execute([now(), $u['id']]);
    audit($u, 'login');
    reply(200, ['ok' => true, 'csrf' => $_SESSION['csrf']]);

  case 'logout':
    $u = current_user();
    if ($u) audit($u, 'logout');
    $_SESSION = []; session_destroy();
    reply(200, ['ok' => true]);

  case 'password':
    $u = require_role('viewer');
    $b = body();
    $st = db()->prepare('SELECT pass FROM users WHERE id = ?'); $st->execute([$u['id']]);
    if (!password_verify((string) ($b['current'] ?? ''), (string) $st->fetchColumn())) fail(403, 'current', 'Mot de passe actuel incorrect.');
    if (strlen((string) ($b['next'] ?? '')) < 10) fail(422, 'weak', 'Le nouveau mot de passe doit faire au moins 10 caractères.');
    db()->prepare('UPDATE users SET pass = ? WHERE id = ?')->execute([password_hash((string) $b['next'], PASSWORD_DEFAULT), $u['id']]);
    audit($u, 'password', 'Changement de mot de passe');
    reply(200, ['ok' => true]);
}
fail(400, 'action');
