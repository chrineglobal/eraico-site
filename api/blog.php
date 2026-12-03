<?php
/**
 * ERAICO — pages publiques du blog rendues côté serveur.
 *   /blog/                    → liste (pagination ?page=2)
 *   /blog/categorie/{slug}/   → liste filtrée
 *   /blog/{slug}/             → article
 * Le HTML complet (titre, contenu, données structurées) est livré dans la page : Google l'indexe sans exécuter de JavaScript.
 */
require __DIR__ . '/_blog.php';

$view = $_GET['view'] ?? 'index';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/blog/', PHP_URL_PATH) ?: '/blog/';
// Une seule adresse par page : barre oblique finale obligatoire.
if (!str_ends_with($path, '/')) {
  $qs = $_SERVER['QUERY_STRING'] ?? '';
  header('Location: ' . $path . '/' . (isset($_GET['page']) ? '?page=' . (int) $_GET['page'] : ''), true, 301);
  exit;
}

function card(array $p, bool $big = false): string {
  $lang = $p['lang']; $url = h(post_url($p));
  $img = $p['cover'] ? '<img src="' . h($p['cover']) . '" alt="' . h($p['cover_alt'] ?: $p['title']) . '" loading="lazy" decoding="async" width="800" height="450"/>' : '<span class="card-ph" aria-hidden="true"></span>';
  return '<article class="card' . ($big ? ' card-big' : '') . '"><a href="' . $url . '" class="card-media" tabindex="-1" aria-hidden="true">' . $img . '</a><div class="card-body">'
    . ($p['category'] ? '<a class="chip" href="' . h(cat_url($p['category'])) . '">' . h($p['category']) . '</a>' : '')
    . '<h2 class="card-title"><a href="' . $url . '">' . h($p['title']) . '</a></h2><p class="card-excerpt">' . h($p['excerpt']) . '</p>'
    . '<p class="card-meta"><time datetime="' . h($p['published_at']) . '">' . fmt_date($p['published_at'], $lang) . '</time> · ' . reading_minutes($p['content']) . ' ' . label('read', $lang) . '</p></div></article>';
}

function crumbs(array $items): string {
  $o = '<nav class="crumbs" aria-label="Fil d\'Ariane"><ol>';
  foreach ($items as $i => [$name, $href]) $o .= '<li>' . ($href ? '<a href="' . h($href) . '">' . h($name) . '</a>' : '<span aria-current="page">' . h($name) . '</span>') . '</li>';
  return $o . '</ol></nav>';
}
function crumbs_ld(array $items): array {
  return ['@type' => 'BreadcrumbList', 'itemListElement' => array_map(fn($i, $n) => ['@type' => 'ListItem', 'position' => $n + 1, 'name' => $i[0], 'item' => abs_url($i[1] ?: $GLOBALS['path'])], $items, array_keys($items))];
}

/* ===================== Article ===================== */
if ($view === 'post') {
  $slug = preg_replace('/[^a-z0-9-]/', '', (string) ($_GET['slug'] ?? ''));
  $p = $slug ? find_post($slug) : null;
  $tpl = load_template('blog-template/post/index.html');
  if (!$p) {
    $slot = '<div class="blog-wrap blog-empty"><p class="eyebrow">404</p><h1>Article introuvable</h1><p>Cet article n\'existe pas ou n\'est plus en ligne.</p><p><a class="btn" href="/blog/">' . label('all', 'fr') . '</a></p></div>';
    render_page($tpl, ['title' => 'Article introuvable — ERAICO', 'description' => 'Article introuvable.', 'head' => head_tags(['path' => $path, 'title' => 'Article introuvable', 'description' => '', 'image' => '', 'noindex' => true])], $slot, 404);
  }
  $lang = $p['lang']; $md = render_markdown($p['content']);
  $minutes = reading_minutes($p['content']);
  $title = $p['seo_title'] ?: $p['title'] . ' | ERAICO';
  $desc = $p['seo_description'] ?: $p['excerpt'];
  $url = post_url($p); $abs = abs_url($url);
  $tags = tags_list($p['tags']);
  $updated = substr($p['updated_at'], 0, 10) > substr((string) $p['published_at'], 0, 10);
  $items = [[label('home', $lang), '/'], ['Blog', '/blog/']];
  if ($p['category']) $items[] = [$p['category'], cat_url($p['category'])];
  $items[] = [$p['title'], ''];
  $initials = implode('', array_map(fn($w) => mb_substr($w, 0, 1), array_slice(preg_split('/\s+/', trim($p['author'] ?: 'ERAICO')), 0, 2)));

  $toc = '';
  $h2 = array_values(array_filter($md['toc'], fn($t) => $t['level'] === 2));
  if (count($h2) >= 2) {
    $toc = '<nav class="toc" aria-label="' . label('toc', $lang) . '"><p class="toc-title">' . label('toc', $lang) . '</p><ol>';
    foreach ($h2 as $t) $toc .= '<li><a href="#' . h($t['id']) . '">' . h($t['text']) . '</a></li>';
    $toc .= '</ol></nav>';
  }
  $enc = rawurlencode($abs); $encT = rawurlencode($p['title']);
  $share = '<div class="share"><p class="share-title">' . label('share', $lang) . '</p><ul>'
    . '<li><a href="https://www.linkedin.com/sharing/share-offsite/?url=' . $enc . '" target="_blank" rel="noopener" aria-label="LinkedIn">in</a></li>'
    . '<li><a href="https://www.facebook.com/sharer/sharer.php?u=' . $enc . '" target="_blank" rel="noopener" aria-label="Facebook">f</a></li>'
    . '<li><a href="https://x.com/intent/post?url=' . $enc . '&amp;text=' . $encT . '" target="_blank" rel="noopener" aria-label="X">X</a></li>'
    . '<li><a href="https://wa.me/?text=' . $encT . '%20' . $enc . '" target="_blank" rel="noopener" aria-label="WhatsApp">wa</a></li>'
    . '<li><button type="button" data-copy="' . h($abs) . '" aria-label="' . label('copy', $lang) . '">⧉</button></li></ul></div>';

  $slot = '<div class="blog-wrap">' . crumbs($items) . '<article class="post" lang="' . h($lang) . '">'
    . '<header class="post-head">' . ($p['category'] ? '<a class="chip" href="' . h(cat_url($p['category'])) . '">' . h($p['category']) . '</a>' : '')
    . '<h1>' . h($p['title']) . '</h1>' . ($p['excerpt'] ? '<p class="post-lead">' . h($p['excerpt']) . '</p>' : '')
    . '<div class="post-meta"><span class="avatar" aria-hidden="true">' . h($initials) . '</span><span>' . label('by', $lang) . ' <strong>' . h($p['author'] ?: 'ERAICO') . '</strong></span>'
    . '<span>·</span><time datetime="' . h($p['published_at']) . '">' . fmt_date($p['published_at'], $lang) . '</time><span>·</span><span>' . $minutes . ' ' . label('read', $lang) . '</span>'
    . ($updated ? '<span class="post-upd">' . label('updated', $lang) . ' <time datetime="' . h($p['updated_at']) . '">' . fmt_date($p['updated_at'], $lang) . '</time></span>' : '') . '</div></header>'
    . ($p['cover'] ? '<figure class="post-cover"><img src="' . h($p['cover']) . '" alt="' . h($p['cover_alt'] ?: $p['title']) . '" width="1600" height="900" fetchpriority="high" decoding="async"/></figure>' : '')
    . '<div class="post-grid"><aside class="post-side">' . $toc . $share . '</aside><div class="post-body">' . $md['html']
    . ($tags ? '<ul class="post-tags" aria-label="' . label('tags', $lang) . '">' . implode('', array_map(fn($t) => '<li>#' . h($t) . '</li>', $tags)) . '</ul>' : '')
    . '<aside class="post-cta"><p class="post-cta-t">' . label('cta_t', $lang) . '</p><p>' . label('cta_p', $lang) . '</p><a class="btn" href="/#devis" data-quote>' . label('cta_b', $lang) . ' →</a></aside>'
    . '</div></div></article>';
  $rel = related_posts($p);
  if ($rel) $slot .= '<section class="related" aria-labelledby="rel-t"><h2 id="rel-t">' . label('related', $lang) . '</h2><div class="cards">' . implode('', array_map('card', $rel)) . '</div></section>';
  $slot .= '</div>';

  $ld = [
    '@context' => 'https://schema.org', '@graph' => [
      ['@type' => 'BlogPosting', '@id' => $abs . '#article', 'headline' => mb_substr($p['title'], 0, 110), 'description' => $desc, 'inLanguage' => $lang,
        'image' => $p['cover'] ? [abs_url($p['cover'])] : [abs_url('/og-image.png')], 'datePublished' => $p['published_at'], 'dateModified' => $p['updated_at'],
        'author' => ['@type' => 'Person', 'name' => $p['author'] ?: 'ERAICO'], 'publisher' => ['@id' => site_url() . '/#organization'],
        'mainEntityOfPage' => ['@type' => 'WebPage', '@id' => $abs], 'articleSection' => $p['category'] ?: null, 'keywords' => $tags ? implode(', ', $tags) : null,
        'wordCount' => str_word_count(strip_tags($md['html'])), 'timeRequired' => "PT{$minutes}M"],
      org_jsonld(),
      crumbs_ld($items),
    ],
  ];
  $extra = ['<meta property="article:published_time" content="' . h($p['published_at']) . '"/>', '<meta property="article:modified_time" content="' . h($p['updated_at']) . '"/>', '<meta property="article:author" content="' . h($p['author'] ?: 'ERAICO') . '"/>'];
  if ($p['category']) $extra[] = '<meta property="article:section" content="' . h($p['category']) . '"/>';
  foreach ($tags as $t) $extra[] = '<meta property="article:tag" content="' . h($t) . '"/>';
  if ($p['cover']) $extra[] = '<link rel="preload" as="image" href="' . h($p['cover']) . '" fetchpriority="high"/>';

  render_page($tpl, ['title' => $title, 'description' => $desc, 'lang' => $lang, 'head' => head_tags([
    'path' => $url, 'title' => $title, 'description' => $desc, 'image' => $p['cover'], 'imageAlt' => $p['cover_alt'], 'ogType' => 'article', 'lang' => $lang, 'extra' => $extra, 'jsonld' => [$ld],
  ])], $slot);
}

/* ===================== Liste / catégorie ===================== */
$tpl = load_template('blog-template/index.html');
$per = 9;
$page = max(1, (int) ($_GET['page'] ?? 1));
$catSlug = isset($_GET['cat']) ? preg_replace('/[^a-z0-9-]/', '', (string) $_GET['cat']) : null;
$cats = categories();
$catName = null;
if ($catSlug) foreach ($cats as $c) if (slugify($c['category']) === $catSlug) $catName = $c['category'];
$res = public_posts($per, ($page - 1) * $per, $catSlug);
$pages = max(1, (int) ceil($res['total'] / $per));
$base = $catSlug ? "/blog/categorie/$catSlug/" : '/blog/';
$canon = $base . ($page > 1 ? "?page=$page" : '');
$notFound = ($catSlug && !$catName) || $page > $pages;

$items = [['Accueil', '/'], ['Blog', $catName ? '/blog/' : '']];
if ($catName) $items[] = [$catName, ''];

$slot = '<div class="blog-wrap">' . crumbs($items);
if ($cats) {
  $slot .= '<nav class="cats" aria-label="Catégories"><ul><li><a href="/blog/"' . (!$catSlug ? ' aria-current="page"' : '') . '>' . label('all', 'fr') . '</a></li>';
  foreach ($cats as $c) { $s = slugify($c['category']); $slot .= '<li><a href="' . h(cat_url($c['category'])) . '"' . ($s === $catSlug ? ' aria-current="page"' : '') . '>' . h($c['category']) . ' <span>' . (int) $c['n'] . '</span></a></li>'; }
  $slot .= '</ul></nav>';
}
if ($catName) $slot .= '<h2 class="cat-title">' . h($catName) . '</h2>';
if (!$res['items']) $slot .= '<p class="blog-empty-msg">' . label('empty', 'fr') . '</p>';
else {
  $slot .= '<div class="cards">';
  foreach ($res['items'] as $i => $p) $slot .= card($p, $i === 0 && $page === 1 && !$catSlug);
  $slot .= '</div>';
}
if ($pages > 1) {
  $slot .= '<nav class="pager" aria-label="Pagination">';
  if ($page > 1) $slot .= '<a rel="prev" href="' . h($base . ($page > 2 ? '?page=' . ($page - 1) : '')) . '">← ' . label('prev', 'fr') . '</a>';
  $slot .= '<span>Page ' . $page . ' / ' . $pages . '</span>';
  if ($page < $pages) $slot .= '<a rel="next" href="' . h($base . '?page=' . ($page + 1)) . '">' . label('next', 'fr') . ' →</a>';
  $slot .= '</nav>';
}
$slot .= '</div>';

$title = ($catName ? "$catName — Blog ERAICO" : 'Blog ERAICO — Énergie, robotique, IA et tendances tech en Afrique') . ($page > 1 ? " (page $page)" : '');
$desc = $catName ? "Articles ERAICO sur le thème « $catName » : analyses, conseils pratiques et tendances technologiques au Cameroun et en Afrique."
  : "Actualités, analyses et conseils d'ERAICO sur l'énergie solaire, la robotique, l'intelligence artificielle et la transformation numérique au Cameroun et en Afrique.";
$extra = [];
if ($page > 1) $extra[] = '<link rel="prev" href="' . h(abs_url($base . ($page > 2 ? '?page=' . ($page - 1) : ''))) . '"/>';
if ($page < $pages) $extra[] = '<link rel="next" href="' . h(abs_url($base . '?page=' . ($page + 1))) . '"/>';
$ld = ['@context' => 'https://schema.org', '@graph' => [
  ['@type' => 'Blog', '@id' => site_url() . '/blog/#blog', 'name' => 'Blog ERAICO', 'url' => site_url() . '/blog/', 'description' => $desc, 'inLanguage' => 'fr', 'publisher' => ['@id' => site_url() . '/#organization'],
    'blogPost' => array_map(fn($p) => ['@type' => 'BlogPosting', 'headline' => $p['title'], 'url' => abs_url(post_url($p)), 'datePublished' => $p['published_at'], 'image' => $p['cover'] ? abs_url($p['cover']) : null], $res['items'])],
  org_jsonld(), crumbs_ld($items),
]];
render_page($tpl, ['title' => $title, 'description' => $desc, 'lang' => 'fr', 'head' => head_tags(['path' => $canon, 'title' => $title, 'description' => $desc, 'image' => $res['items'][0]['cover'] ?? '', 'extra' => $extra, 'jsonld' => [$ld], 'noindex' => $notFound])], $slot, $notFound ? 404 : 200);
