<?php
/**
 * ERAICO — réception des demandes de devis.
 * 1) Enregistre chaque demande dans _leads/devis-AAAA-MM.jsonl (dossier protégé, illisible depuis le web)
 * 2) Envoie un e-mail de notification à DESTINATAIRE.
 * Pour changer l'adresse de réception, modifiez la constante ci-dessous.
 */
const DESTINATAIRE = 'contact@eraico.cm';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function reply(int $code, array $data): void { http_response_code($code); echo json_encode($data); exit; }

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, ['ok' => false, 'error' => 'method']);

$raw = file_get_contents('php://input', false, null, 0, 30000);
$in = json_decode($raw ?: '', true);
if (!is_array($in)) reply(400, ['ok' => false, 'error' => 'json']);

// Pot de miel : les robots remplissent ce champ invisible
if (!empty($in['hp'])) reply(200, ['ok' => true]);

$clean = static function ($v, int $max = 300): string {
  $v = is_string($v) ? $v : '';
  $v = str_replace(["\r", "\0"], '', $v);
  return mb_substr(trim($v), 0, $max);
};
$oneLine = static fn($v, int $max = 200): string => str_replace("\n", ' ', $clean($v, $max));

$lead = [
  'date'     => date('c'),
  'ref'      => preg_replace('/[^A-Z0-9-]/', '', strtoupper($oneLine($in['ref'] ?? '', 40))),
  'locale'   => $oneLine($in['locale'] ?? '', 5),
  'name'     => $oneLine($in['name'] ?? ''),
  'email'    => $oneLine($in['email'] ?? ''),
  'phone'    => $oneLine($in['phone'] ?? '', 40),
  'company'  => $oneLine($in['company'] ?? ''),
  'services' => array_slice(array_map(fn($s) => $oneLine($s, 80), is_array($in['services'] ?? null) ? $in['services'] : []), 0, 20),
  'summary'  => $clean($in['summary'] ?? '', 12000),
  'ip'       => $_SERVER['REMOTE_ADDR'] ?? '',
];

if (mb_strlen($lead['name']) < 2 || !filter_var($lead['email'], FILTER_VALIDATE_EMAIL)) reply(422, ['ok' => false, 'error' => 'invalid']);

// Stockage protégé
$dir = __DIR__ . '/../_leads';
if (!is_dir($dir)) { @mkdir($dir, 0750, true); }
if (!file_exists("$dir/.htaccess")) { @file_put_contents("$dir/.htaccess", "Require all denied\nDeny from all\n"); }

// Limitation simple : 1 demande / 20 s par adresse IP
$stamp = "$dir/.rate-" . md5($lead['ip']);
if (file_exists($stamp) && (time() - filemtime($stamp)) < 20) reply(429, ['ok' => false, 'error' => 'rate']);
@touch($stamp);

$saved = @file_put_contents("$dir/devis-" . date('Y-m') . '.jsonl', json_encode($lead, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);

// Notification e-mail
$host = preg_replace('/[^a-z0-9.-]/i', '', $_SERVER['HTTP_HOST'] ?? 'eraico.cm');
$subject = '=?UTF-8?B?' . base64_encode("Nouvelle demande de devis {$lead['ref']} — {$lead['name']}") . '?=';
$body = "Nouvelle demande de devis reçue sur le site ERAICO\n\n"
  . "Référence : {$lead['ref']}\nNom : {$lead['name']}\nE-mail : {$lead['email']}\nTéléphone : {$lead['phone']}\n"
  . "Organisation : {$lead['company']}\nServices : " . implode(', ', $lead['services']) . "\n\n{$lead['summary']}\n";
$headers = "From: ERAICO <no-reply@$host>\r\nReply-To: {$lead['email']}\r\nContent-Type: text/plain; charset=UTF-8\r\n";
$mailed = @mail(DESTINATAIRE, $subject, $body, $headers);

if ($saved === false && !$mailed) reply(500, ['ok' => false, 'error' => 'store']);
reply(200, ['ok' => true, 'ref' => $lead['ref']]);
