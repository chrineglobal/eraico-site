<?php
/**
 * ERAICO — fichiers de référencement générés à la volée.
 *   ?f=sitemap → /sitemap.xml        ?f=robots → /robots.txt     ?f=rss → /rss.xml
 *   ?f=key     → /{clé IndexNow}.txt ?f=home   → page d'accueil (balises SEO côté serveur)
 *   ?f=feed    → derniers articles en JSON (section « Actualités » de l'accueil)
 */
require __DIR__ . '/_blog.php';

$f = $_GET['f'] ?? '';
$x = fn(string $s) => htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');

switch ($f) {
  case 'sitemap':
    header('Content-Type: application/xml; charset=utf-8');
    header('Cache-Control: public, max-age=600');
    $posts = public_posts(5000)['items'];
    $last = $posts ? max(array_column($posts, 'updated_at')) : now();
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";
    $url = function (string $loc, string $mod, ?string $img = null, ?string $imgTitle = null) use ($x) {
      echo '<url><loc>' . $x(abs_url($loc)) . '</loc><lastmod>' . $x(gmdate('c', strtotime($mod))) . '</lastmod>';
      if ($img) echo '<image:image><image:loc>' . $x(abs_url($img)) . '</image:loc>' . ($imgTitle ? '<image:title>' . $x($imgTitle) . '</image:title>' : '') . '</image:image>';
      echo "</url>\n";
    };
    $url('/', $last);
    $url('/blog/', $last);
    foreach (categories() as $c) $url(cat_url($c['category']), $last);
    foreach ($posts as $p) $url(post_url($p), $p['updated_at'], $p['cover'] ?: null, $p['cover_alt'] ?: $p['title']);
    echo '</urlset>';
    exit;

  case 'robots':
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: public, max-age=3600');
    echo "User-agent: *\nAllow: /\nAllow: /api/site.php\nAllow: /api/seo.php\nDisallow: /admin/\nDisallow: /api/\nDisallow: /blog-template/\n\nSitemap: " . site_url() . "/sitemap.xml\n";
    exit;

  case 'rss':
    header('Content-Type: application/rss+xml; charset=utf-8');
    header('Cache-Control: public, max-age=600');
    $posts = recent_posts(20);
    echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
      . '<title>ERAICO — Blog</title><link>' . $x(site_url() . '/blog/') . '</link><description>Énergie, robotique, intelligence artificielle et tendances technologiques au Cameroun et en Afrique.</description>'
      . '<language>fr</language><atom:link href="' . $x(site_url() . '/rss.xml') . '" rel="self" type="application/rss+xml"/>'
      . ($posts ? '<lastBuildDate>' . gmdate(DATE_RSS, strtotime($posts[0]['updated_at'])) . '</lastBuildDate>' : '');
    foreach ($posts as $p) {
      $link = abs_url(post_url($p));
      echo '<item><title>' . $x($p['title']) . '</title><link>' . $x($link) . '</link><guid isPermaLink="true">' . $x($link) . '</guid>'
        . '<pubDate>' . gmdate(DATE_RSS, strtotime($p['published_at'])) . '</pubDate>' . ($p['category'] ? '<category>' . $x($p['category']) . '</category>' : '')
        . '<description>' . $x($p['excerpt']) . '</description></item>';
    }
    echo '</channel></rss>';
    exit;

  case 'key':
    header('Content-Type: text/plain; charset=utf-8');
    $k = indexnow_key();
    if (!hash_equals($k, (string) ($_GET['k'] ?? ''))) { http_response_code(404); echo 'Not found'; exit; }
    echo $k;
    exit;

  case 'feed':
    header('Cache-Control: public, max-age=120');
    reply(200, ['ok' => true, 'items' => array_map('post_card_data', recent_posts(max(1, min(12, (int) ($_GET['limit'] ?? 3)))))]);

  case 'home':
    // Page d'accueil statique enrichie : titre/description choisis dans le tableau de bord, canonique, Open Graph, JSON-LD, vérifications.
    $file = dirname(__DIR__) . '/index.html';
    $tpl = (string) @file_get_contents($file);
    if ($tpl === '') { http_response_code(404); exit; }
    try {
      $s = all_settings()['public'];
      $title = trim($s['seo']['title']['fr'] ?? '');
      $desc = trim($s['seo']['description']['fr'] ?? '');
      if (!$title && preg_match('#<title>(.*?)</title>#s', $tpl, $m)) $title = html_entity_decode($m[1], ENT_QUOTES, 'UTF-8');
      if (!$desc && preg_match('#<meta name="description" content="([^"]*)"#', $tpl, $m)) $desc = html_entity_decode($m[1], ENT_QUOTES, 'UTF-8');
      $extra = [];
      $v = $s['integrations'] ?? [];
      if (!empty($v['gscVerify'])) $extra[] = '<meta name="google-site-verification" content="' . h($v['gscVerify']) . '"/>';
      if (!empty($v['bingVerify'])) $extra[] = '<meta name="msvalidate.01" content="' . h($v['bingVerify']) . '"/>';
      $ld = ['@context' => 'https://schema.org', '@graph' => [org_jsonld(), ['@type' => 'WebSite', '@id' => site_url() . '/#website', 'url' => site_url() . '/', 'name' => 'ERAICO', 'inLanguage' => ['fr', 'en'], 'publisher' => ['@id' => site_url() . '/#organization']]]];
      $head = head_tags(['path' => '/', 'title' => $title, 'description' => $desc, 'image' => '/og-image.png', 'imageAlt' => 'ERAICO — Innovation Beyond Limits', 'extra' => $extra, 'jsonld' => [$ld]]);
      $head = preg_replace('#<script type="application/json" id="page-meta">.*?</script>#s', '', $head);
      $tpl = preg_replace_callback('#<title>.*?</title>#s', fn() => '<title>' . h($title) . '</title>', $tpl, 1);
      $tpl = preg_replace_callback('#<meta name="description"[^>]*/?>#', fn() => '<meta name="description" content="' . h($desc) . '"/>', $tpl, 1);
      $tpl = preg_replace('#<meta (property="og:|name="twitter:)[^>]*/?>#', '', $tpl);
      $tpl = preg_replace_callback('#</head>#', fn() => $head . '</head>', $tpl, 1);
    } catch (Throwable $e) { /* en cas de souci, la page statique d'origine est servie telle quelle */ }
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: public, max-age=120');
    echo $tpl;
    exit;
}
fail(404, 'not_found');
