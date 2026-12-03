<?php
/**
 * ERAICO — gestion des articles du blog (tableau de bord). ?action=…
 * Lecture : viewer. Création, modification, suppression : editor.
 */
require __DIR__ . '/_blog.php';

$action = $_GET['action'] ?? '';
$b = body();

function views_by_path(): array {
  $rows = db()->query("SELECT path, COUNT(*) n FROM events WHERE type = 'pageview' AND path LIKE '/blog/%' GROUP BY path")->fetchAll();
  $out = [];
  foreach ($rows as $r) { $p = rtrim(strtok($r['path'], '#?'), '/') . '/'; $out[$p] = ($out[$p] ?? 0) + (int) $r['n']; }
  return $out;
}

switch ($action) {
  case 'list':
    require_role('viewer');
    $views = views_by_path();
    $rows = blog_db()->query('SELECT id, slug, title, excerpt, cover, category, author, lang, status, featured, published_at, updated_at, content FROM posts ORDER BY COALESCE(published_at, created_at) DESC')->fetchAll();
    $now = now();
    $items = array_map(function ($r) use ($views, $now) {
      $state = $r['status'] === 'draft' ? 'draft' : ($r['published_at'] > $now ? 'scheduled' : 'published');
      $r['state'] = $state; $r['views'] = $views[post_url($r)] ?? 0; $r['minutes'] = reading_minutes($r['content']); $r['words'] = str_word_count(strip_tags($r['content']));
      unset($r['content']);
      return $r;
    }, $rows);
    $cats = array_values(array_unique(array_filter(array_column($rows, 'category'))));
    reply(200, ['ok' => true, 'items' => $items, 'categories' => $cats]);

  case 'get':
    require_role('viewer');
    $st = blog_db()->prepare('SELECT * FROM posts WHERE id = ?'); $st->execute([(int) ($_GET['id'] ?? 0)]);
    $p = $st->fetch();
    if (!$p) fail(404, 'not_found', 'Article introuvable.');
    reply(200, ['ok' => true, 'post' => $p]);

  case 'preview':
    require_role('viewer');
    $r = render_markdown(mb_substr((string) ($b['content'] ?? ''), 0, 200000));
    reply(200, ['ok' => true, 'html' => $r['html'], 'toc' => $r['toc'], 'minutes' => reading_minutes((string) ($b['content'] ?? ''))]);

  case 'save':
    $u = require_role('editor');
    $id = (int) ($b['id'] ?? 0);
    $title = str($b, 'title', 180);
    if (mb_strlen($title) < 3) fail(422, 'title', 'Le titre est obligatoire.');
    $slug = slugify(str($b, 'slug', 120) ?: $title);
    if ($slug === '' || in_array($slug, BLOG_RESERVED, true)) fail(422, 'slug', 'Choisissez une autre adresse (lien) pour cet article.');
    $dup = blog_db()->prepare('SELECT id FROM posts WHERE slug = ? AND id <> ?'); $dup->execute([$slug, $id]);
    if ($dup->fetchColumn()) fail(409, 'slug', 'Un autre article utilise déjà cette adresse : modifiez le lien.');
    $status = ($b['status'] ?? '') === 'published' ? 'published' : 'draft';
    $pub = str($b, 'published_at', 40);
    $pubTs = $pub ? strtotime($pub) : false;
    $publishedAt = $pubTs ? gmdate('c', $pubTs) : ($status === 'published' ? now() : null);
    $link = fn($v) => (is_string($v) && preg_match('#^(https?://|/)[^\s"<>]*$#', trim($v))) ? trim($v) : '';
    $f = [
      'slug' => $slug, 'title' => $title, 'excerpt' => str($b, 'excerpt', 400), 'content' => str($b, 'content', 200000),
      'cover' => $link($b['cover'] ?? ''), 'cover_alt' => str($b, 'cover_alt', 200), 'category' => str($b, 'category', 60),
      'tags' => implode(', ', array_slice(tags_list(str($b, 'tags', 400)), 0, 12)), 'author' => str($b, 'author', 80) ?: $u['name'],
      'lang' => ($b['lang'] ?? '') === 'en' ? 'en' : 'fr', 'status' => $status, 'featured' => !empty($b['featured']) ? 1 : 0,
      'seo_title' => str($b, 'seo_title', 120), 'seo_description' => str($b, 'seo_description', 320), 'focus_kw' => str($b, 'focus_kw', 80),
      'published_at' => $publishedAt, 'updated_at' => now(),
    ];
    if ($id) {
      $old = blog_db()->prepare('SELECT slug FROM posts WHERE id = ?'); $old->execute([$id]);
      if ($old->fetchColumn() === false) fail(404, 'not_found');
      $sets = implode(', ', array_map(fn($k) => "$k = :$k", array_keys($f)));
      blog_db()->prepare("UPDATE posts SET $sets WHERE id = :id")->execute($f + ['id' => $id]);
    } else {
      $f += ['created_at' => now(), 'user_id' => $u['id']];
      $cols = implode(', ', array_keys($f)); $vals = implode(', ', array_map(fn($k) => ":$k", array_keys($f)));
      blog_db()->prepare("INSERT INTO posts ($cols) VALUES ($vals)")->execute($f);
      $id = (int) blog_db()->lastInsertId();
    }
    audit($u, $id && !empty($b['id']) ? 'posts.update' : 'posts.create', $title . " ($status)");
    // Les moteurs compatibles IndexNow sont prévenus immédiatement d'une publication.
    if ($status === 'published' && $publishedAt <= now()) indexnow_ping(['/blog/' . $slug . '/', '/blog/', '/sitemap.xml']);
    $st = blog_db()->prepare('SELECT * FROM posts WHERE id = ?'); $st->execute([$id]);
    reply(200, ['ok' => true, 'post' => $st->fetch()]);

  case 'delete':
    $u = require_role('editor');
    $id = (int) ($b['id'] ?? 0);
    $st = blog_db()->prepare('SELECT title, slug FROM posts WHERE id = ?'); $st->execute([$id]);
    $p = $st->fetch();
    if (!$p) fail(404, 'not_found');
    blog_db()->prepare('DELETE FROM posts WHERE id = ?')->execute([$id]);
    audit($u, 'posts.delete', $p['title']);
    indexnow_ping(['/blog/' . $p['slug'] . '/']);
    reply(200, ['ok' => true]);
}
fail(400, 'action', 'Action inconnue.');
