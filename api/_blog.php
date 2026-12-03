<?php
/**
 * ERAICO — moteur du blog : articles en Markdown, rendu HTML côté serveur (référencement),
 * sommaire, temps de lecture, articles liés, sitemap, flux RSS, IndexNow.
 * Fichier inclus uniquement (accès direct interdit par .htaccess).
 */
declare(strict_types=1);
require_once __DIR__ . '/_bootstrap.php';
require_once __DIR__ . '/lib/Parsedown.php';

const BLOG_RESERVED = ['categorie', 'page', 'feed', 'rss', 'admin', 'api', 'tag'];

function blog_db(): PDO {
  static $ready = false;
  $pdo = db();
  if ($ready) return $pdo;
  $pdo->exec(<<<SQL
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, title TEXT NOT NULL, excerpt TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '', cover TEXT NOT NULL DEFAULT '', cover_alt TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '', tags TEXT NOT NULL DEFAULT '', author TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT 'fr',
      status TEXT NOT NULL DEFAULT 'draft', featured INTEGER NOT NULL DEFAULT 0, seo_title TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '', focus_kw TEXT NOT NULL DEFAULT '', published_at TEXT, created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL, user_id INTEGER
    );
    CREATE INDEX IF NOT EXISTS posts_pub ON posts(status, published_at);
  SQL);
  $ready = true;
  if (!setting('_blog_seeded')) {
    set_setting('_blog_seeded', true);
    if ((int) $pdo->query('SELECT COUNT(*) FROM posts')->fetchColumn() === 0) {
      $seed = require __DIR__ . '/_blog_seed.php';
      foreach ($seed as $i => $p) {
        $ts = gmdate('c', time() - (count($seed) - $i) * 86400 * 3);
        $pdo->prepare('INSERT INTO posts (slug,title,excerpt,content,cover,cover_alt,category,tags,author,lang,status,featured,seo_title,seo_description,focus_kw,published_at,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
          ->execute([$p['slug'], $p['title'], $p['excerpt'], $p['content'], $p['cover'], $p['cover_alt'], $p['category'], $p['tags'], $p['author'], 'fr', 'published', $p['featured'] ?? 0, $p['seo_title'] ?? '', $p['seo_description'] ?? '', $p['focus_kw'] ?? '', $ts, $ts, $ts]);
      }
    }
  }
  return $pdo;
}

/* ---------- Outils ---------- */
function h(?string $s): string { return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }

function slugify(string $s): string {
  $s = mb_strtolower(trim($s), 'UTF-8');
  $map = ['à'=>'a','â'=>'a','ä'=>'a','á'=>'a','ã'=>'a','ç'=>'c','é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','î'=>'i','ï'=>'i','í'=>'i','ô'=>'o','ö'=>'o','ó'=>'o','õ'=>'o','ù'=>'u','û'=>'u','ü'=>'u','ú'=>'u','ÿ'=>'y','ñ'=>'n','œ'=>'oe','æ'=>'ae','ß'=>'ss','’'=>'-',"'"=>'-'];
  $s = strtr($s, $map);
  $s = preg_replace('/[^a-z0-9]+/', '-', $s);
  return trim(substr(trim((string) $s, '-'), 0, 90), '-');
}

function site_url(): string {
  $https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https' || ($_SERVER['SERVER_PORT'] ?? '') === '443';
  $host = preg_replace('/[^a-z0-9.:-]/i', '', $_SERVER['HTTP_HOST'] ?? 'localhost');
  $isLocal = str_starts_with($host, '127.') || str_starts_with($host, 'localhost');
  return ($https || !$isLocal ? 'https' : 'http') . '://' . $host;
}
function abs_url(string $u): string { return preg_match('#^https?://#', $u) ? $u : site_url() . '/' . ltrim($u, '/'); }
function post_url(array $p): string { return '/blog/' . $p['slug'] . '/'; }
function cat_url(string $cat): string { return '/blog/categorie/' . slugify($cat) . '/'; }

const MONTHS = ['fr' => ['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'], 'en' => ['January','February','March','April','May','June','July','August','September','October','November','December']];
function fmt_date(?string $iso, string $lang = 'fr'): string {
  if (!$iso) return '';
  $t = strtotime($iso); $m = MONTHS[$lang === 'en' ? 'en' : 'fr'][(int) gmdate('n', $t) - 1];
  return $lang === 'en' ? "$m " . gmdate('j, Y', $t) : gmdate('j', $t) . " $m " . gmdate('Y', $t);
}
function label(string $key, string $lang): string {
  static $L = [
    'read' => ['fr' => 'min de lecture', 'en' => 'min read'], 'updated' => ['fr' => 'Mis à jour le', 'en' => 'Updated'],
    'toc' => ['fr' => 'Sommaire', 'en' => 'Contents'], 'share' => ['fr' => 'Partager cet article', 'en' => 'Share this article'],
    'copy' => ['fr' => 'Copier le lien', 'en' => 'Copy link'], 'related' => ['fr' => 'À lire aussi', 'en' => 'Keep reading'],
    'home' => ['fr' => 'Accueil', 'en' => 'Home'], 'more' => ['fr' => "Lire l'article", 'en' => 'Read article'],
    'by' => ['fr' => 'Par', 'en' => 'By'], 'tags' => ['fr' => 'Mots-clés', 'en' => 'Tags'],
    'cta_t' => ['fr' => 'Un projet en énergie, robotique, IA ou numérique ?', 'en' => 'A project in energy, robotics, AI or software?'],
    'cta_p' => ['fr' => "Décrivez votre besoin en 3 minutes : notre équipe vous répond avec une proposition adaptée.", 'en' => 'Describe your needs in 3 minutes: our team replies with a tailored proposal.'],
    'cta_b' => ['fr' => 'Demander un devis gratuit', 'en' => 'Request a free quote'],
    'all' => ['fr' => 'Tous les articles', 'en' => 'All articles'], 'empty' => ['fr' => 'Aucun article pour le moment.', 'en' => 'No articles yet.'],
    'prev' => ['fr' => 'Précédent', 'en' => 'Previous'], 'next' => ['fr' => 'Suivant', 'en' => 'Next'], 'featured' => ['fr' => 'À la une', 'en' => 'Featured'],
  ];
  return $L[$key][$lang === 'en' ? 'en' : 'fr'] ?? $key;
}

function reading_minutes(string $md): int { return max(1, (int) ceil(str_word_count(strip_tags($md), 0, 'àâäéèêëîïôöùûüçœÀÂÉÈÊÎÔÙÛÇ') / 220)); }
function tags_list(string $s): array { return array_values(array_filter(array_map('trim', explode(',', $s)))); }

/** Markdown → HTML sûr (HTML brut échappé), titres ancrés, images paresseuses, liens externes sécurisés. */
function render_markdown(string $md): array {
  $pd = new Parsedown();
  $pd->setSafeMode(true);
  $pd->setBreaksEnabled(false);
  $html = $pd->text($md);
  $toc = []; $used = [];
  $html = preg_replace_callback('#<h([23])>(.*?)</h\1>#s', function ($m) use (&$toc, &$used) {
    $text = trim(html_entity_decode(strip_tags($m[2]), ENT_QUOTES, 'UTF-8'));
    $id = slugify($text) ?: 'section'; $base = $id; $n = 2;
    while (isset($used[$id])) $id = $base . '-' . $n++;
    $used[$id] = true;
    $toc[] = ['level' => (int) $m[1], 'id' => $id, 'text' => $text];
    return "<h{$m[1]} id=\"$id\">{$m[2]}</h{$m[1]}>";
  }, $html);
  $html = preg_replace('#<img (?![^>]*loading=)#', '<img loading="lazy" decoding="async" ', $html);
  $self = preg_quote(parse_url(site_url(), PHP_URL_HOST) ?? '', '#');
  $html = preg_replace_callback('#<a href="(https?://[^"]+)"#', fn($m) => preg_match("#^https?://$self#", $m[1]) ? $m[0] : "<a href=\"{$m[1]}\" target=\"_blank\" rel=\"noopener\"", $html);
  $html = str_replace('<table>', '<div class="table-wrap"><table>', str_replace('</table>', '</table></div>', $html));
  return ['html' => $html, 'toc' => $toc];
}

/* ---------- Requêtes publiques ---------- */
const PUBLIC_WHERE = "status = 'published' AND published_at <= ?";
function public_posts(int $limit = 12, int $offset = 0, ?string $catSlug = null): array {
  $rows = blog_db()->prepare('SELECT * FROM posts WHERE ' . PUBLIC_WHERE . ' ORDER BY featured DESC, published_at DESC');
  $rows->execute([now()]);
  $all = $rows->fetchAll();
  if ($catSlug) $all = array_values(array_filter($all, fn($p) => slugify($p['category']) === $catSlug));
  return ['total' => count($all), 'items' => array_slice($all, $offset, $limit)];
}
function recent_posts(int $limit): array {
  $st = blog_db()->prepare('SELECT * FROM posts WHERE ' . PUBLIC_WHERE . ' ORDER BY published_at DESC LIMIT ' . $limit);
  $st->execute([now()]);
  return $st->fetchAll();
}
function find_post(string $slug): ?array {
  $st = blog_db()->prepare('SELECT * FROM posts WHERE slug = ? AND ' . PUBLIC_WHERE);
  $st->execute([$slug, now()]);
  return $st->fetch() ?: null;
}
function categories(): array {
  $st = blog_db()->prepare("SELECT category, COUNT(*) n FROM posts WHERE category <> '' AND " . PUBLIC_WHERE . ' GROUP BY category ORDER BY n DESC');
  $st->execute([now()]);
  return $st->fetchAll();
}
function related_posts(array $p, int $limit = 3): array {
  $st = blog_db()->prepare('SELECT * FROM posts WHERE id <> ? AND ' . PUBLIC_WHERE . ' ORDER BY (category = ?) DESC, published_at DESC LIMIT ' . $limit);
  $st->execute([$p['id'], now(), $p['category']]);
  return $st->fetchAll();
}
/** Données minimales pour l'accueil et les listes JSON. */
function post_card_data(array $p): array {
  return ['slug' => $p['slug'], 'url' => post_url($p), 'title' => $p['title'], 'excerpt' => $p['excerpt'], 'cover' => $p['cover'], 'cover_alt' => $p['cover_alt'] ?: $p['title'],
    'category' => $p['category'], 'lang' => $p['lang'], 'published_at' => $p['published_at'], 'minutes' => reading_minutes($p['content']), 'author' => $p['author']];
}

/* ---------- IndexNow (Bing, Yandex, Seznam… notifiés à chaque publication) ---------- */
function indexnow_key(): string {
  $k = setting('_indexnow');
  if (!$k) { $k = bin2hex(random_bytes(16)); set_setting('_indexnow', $k); }
  return $k;
}
function indexnow_ping(array $paths): void {
  $host = parse_url(site_url(), PHP_URL_HOST);
  if (!$host || str_starts_with($host, '127.') || $host === 'localhost') return;
  $key = indexnow_key();
  $payload = json_encode(['host' => $host, 'key' => $key, 'keyLocation' => site_url() . "/$key.txt", 'urlList' => array_map('abs_url', $paths)]);
  $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => "Content-Type: application/json; charset=utf-8\r\n", 'content' => $payload, 'timeout' => 3, 'ignore_errors' => true]]);
  @file_get_contents('https://api.indexnow.org/indexnow', false, $ctx);
}

/* ---------- Gabarit HTML (pages exportées par Next.js) ---------- */
function load_template(string $rel): string {
  $file = dirname(__DIR__) . '/' . $rel;
  $tpl = is_file($file) ? (string) file_get_contents($file) : '';
  if ($tpl === '') { http_response_code(500); header('Content-Type: text/plain; charset=utf-8'); echo 'Gabarit introuvable.'; exit; }
  return $tpl;
}
/** Remplace les balises SEO du gabarit et injecte le contenu rendu côté serveur. */
function render_page(string $tpl, array $meta, string $slotHtml, int $status = 200): void {
  $title = h($meta['title']); $desc = h($meta['description']);
  $tpl = preg_replace_callback('#<title>.*?</title>#s', fn() => "<title>$title</title>", $tpl, 1);
  $tpl = preg_replace_callback('#<meta name="description"[^>]*/?>#', fn() => "<meta name=\"description\" content=\"$desc\"/>", $tpl, 1);
  $tpl = preg_replace('#<meta (property="og:|name="twitter:)[^>]*/?>#', '', $tpl);
  $tpl = preg_replace('#<link rel="canonical"[^>]*/?>#', '', $tpl);
  if (!empty($meta['lang'])) $tpl = preg_replace('#<html lang="[a-z-]+"#', '<html lang="' . h($meta['lang']) . '"', $tpl, 1);
  $tpl = preg_replace_callback('#</head>#', fn() => $meta['head'] . '</head>', $tpl, 1);
  $tpl = preg_replace_callback('#<div id="ssr"[^>]*></div>#', fn() => '<div id="ssr">' . $slotHtml . '</div>', $tpl, 1);
  http_response_code($status);
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: public, max-age=120');
  header('X-Robots-Tag: ' . ($status === 200 ? 'index, follow, max-image-preview:large' : 'noindex'));
  echo $tpl;
  exit;
}

/** Balises communes : canonique, Open Graph, Twitter, JSON-LD, flux RSS, données pour le client. */
function head_tags(array $m): string {
  $url = h(abs_url($m['path']));
  $img = h(abs_url($m['image'] ?: '/og-image.png'));
  $o = "\n<link rel=\"canonical\" href=\"$url\"/>"
    . "\n<meta name=\"robots\" content=\"" . ($m['noindex'] ?? false ? 'noindex, follow' : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1') . '"/>'
    . "\n<meta property=\"og:site_name\" content=\"ERAICO\"/><meta property=\"og:type\" content=\"" . h($m['ogType'] ?? 'website') . '"/>'
    . "<meta property=\"og:title\" content=\"" . h($m['title']) . "\"/><meta property=\"og:description\" content=\"" . h($m['description']) . '"/>'
    . "<meta property=\"og:url\" content=\"$url\"/><meta property=\"og:image\" content=\"$img\"/><meta property=\"og:image:alt\" content=\"" . h($m['imageAlt'] ?? $m['title']) . '"/>'
    . '<meta property="og:locale" content="' . (($m['lang'] ?? 'fr') === 'en' ? 'en_US' : 'fr_FR') . '"/>'
    . "\n<meta name=\"twitter:card\" content=\"summary_large_image\"/><meta name=\"twitter:title\" content=\"" . h($m['title']) . "\"/><meta name=\"twitter:description\" content=\"" . h($m['description']) . "\"/><meta name=\"twitter:image\" content=\"$img\"/>"
    . "\n<link rel=\"alternate\" type=\"application/rss+xml\" title=\"ERAICO — Blog\" href=\"" . h(site_url()) . '/rss.xml"/>';
  foreach (($m['extra'] ?? []) as $x) $o .= "\n" . $x;
  foreach (($m['jsonld'] ?? []) as $j) $o .= "\n<script type=\"application/ld+json\">" . json_encode($j, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) . '</script>';
  $o .= "\n<script type=\"application/json\" id=\"page-meta\">" . json_encode(['title' => $m['title'], 'description' => $m['description']], JSON_UNESCAPED_UNICODE | JSON_HEX_TAG) . "</script>\n";
  return $o;
}

function org_jsonld(): array {
  return ['@type' => 'Organization', '@id' => site_url() . '/#organization', 'name' => 'ERAICO', 'url' => site_url() . '/', 'slogan' => 'Innovation Beyond Limits',
    'logo' => ['@type' => 'ImageObject', 'url' => site_url() . '/icon.png'], 'areaServed' => 'CM', 'email' => 'contact@eraico.cm',
    'founder' => [['@type' => 'Person', 'name' => 'Guia Emmanuel'], ['@type' => 'Person', 'name' => 'Che Princewill'], ['@type' => 'Person', 'name' => 'Christian Nanga']]];
}
