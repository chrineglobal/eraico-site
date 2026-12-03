<?php
// Contenu public publié + réglages publics, lus par le site au chargement.
require __DIR__ . '/_bootstrap.php';
header('Cache-Control: public, max-age=30');
$rev = db()->query('SELECT data, id FROM content_revisions ORDER BY id DESC LIMIT 1')->fetch();
$s = all_settings();
reply(200, ['ok' => true, 'version' => (int) ($rev['id'] ?? 0), 'content' => $rev ? json_decode($rev['data'], true) : new stdClass(), 'settings' => $s['public']]);
