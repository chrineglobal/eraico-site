<?php
// Réception des demandes de devis : enregistrement + notification e-mail aux destinataires définis dans le tableau de bord.
require __DIR__ . '/_bootstrap.php';
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail(405, 'method');
$in = body();
if (!empty($in['hp'])) reply(200, ['ok' => true]);

$ipHash = substr(hash('sha256', client_ip() . salt()), 0, 24);
$recent = db()->prepare('SELECT COUNT(*) FROM leads WHERE ip_hash = ? AND created_at >= ?');
$recent->execute([$ipHash, gmdate('c', time() - 600)]);
if ((int) $recent->fetchColumn() >= 5) fail(429, 'rate', 'Trop de demandes, réessayez plus tard.');

$lead = [
  'ref' => preg_replace('/[^A-Z0-9-]/', '', strtoupper(str($in, 'ref', 40))),
  'name' => one_line(str($in, 'name', 120)), 'email' => one_line(str($in, 'email', 160)), 'phone' => one_line(str($in, 'phone', 40)),
  'company' => one_line(str($in, 'company', 160)), 'budget' => one_line(str($in, 'budget', 80)), 'locale' => str($in, 'locale', 5),
  'services' => implode(', ', array_slice(array_map(fn($s) => one_line(mb_substr((string) $s, 0, 80)), is_array($in['services'] ?? null) ? $in['services'] : []), 0, 20)),
  'summary' => str($in, 'summary', 12000),
];
if (mb_strlen($lead['name']) < 2 || !filter_var($lead['email'], FILTER_VALIDATE_EMAIL)) fail(422, 'invalid');

db()->prepare('INSERT INTO leads (ref, created_at, name, email, phone, company, services, budget, summary, data, locale, ip_hash) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
  ->execute([$lead['ref'], now(), $lead['name'], $lead['email'], $lead['phone'], $lead['company'], $lead['services'], $lead['budget'], $lead['summary'], json_encode($in['answers'] ?? null, JSON_UNESCAPED_UNICODE), $lead['locale'], $ipHash]);

$s = all_settings();
$body = "Nouvelle demande de devis sur le site ERAICO\n\nRéférence : {$lead['ref']}\nNom : {$lead['name']}\nE-mail : {$lead['email']}\nTéléphone : {$lead['phone']}\nOrganisation : {$lead['company']}\nServices : {$lead['services']}\nBudget : {$lead['budget']}\n\n{$lead['summary']}\n\n— Consultez et suivez cette demande dans le tableau de bord : https://" . ($_SERVER['HTTP_HOST'] ?? '') . "/admin/\n";
send_mail($s['notify_emails'], "Nouvelle demande de devis {$lead['ref']} — {$lead['name']}", $body, $lead['email']);
reply(200, ['ok' => true, 'ref' => $lead['ref']]);
