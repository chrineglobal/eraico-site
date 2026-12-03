<?php
// Diagnostic : vérifie que PHP, SQLite et l'écriture sur disque fonctionnent.
header('Content-Type: application/json; charset=utf-8');
$dir = dirname(__DIR__) . '/_data';
echo json_encode([
  'php' => PHP_VERSION,
  'sqlite' => class_exists('PDO') && in_array('sqlite', PDO::getAvailableDrivers(), true),
  'writable' => is_dir($dir) ? is_writable($dir) : is_writable(dirname(__DIR__)),
  'mail' => function_exists('mail'),
]);
