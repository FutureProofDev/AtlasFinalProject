<?php

// Renders shared page metadata, navigation, and the authenticated user's header controls.

if (!function_exists('e')) {
  function e(?string $value): string {
    return htmlspecialchars((string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
  }
}


$pageTitle = $pageTitle ?? null;
$pageDescription = $pageDescription ?? 'Explore the world through its history, mythology and destinations on an interactive globe.';
$bodyClass = $bodyClass ?? '';
$extraCss = $extraCss ?? [];


$fullTitle = $pageTitle ? $pageTitle . ' . Atlas & Lore' : 'Atlas & Lore . History, mythology and destinations';

$currentPage = basename($_SERVER['SCRIPT_NAME'] ?? 'index.php');

require_once __DIR__ . '/bootstrap.php';
$user = function_exists('current_user') ? current_user() : null;

$navitems = [
  'index.php' => ['/', 'Globe'], 'collection.php' => ['/collection.php', 'collection'],
];
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?=  e($fullTitle) ?></title>
  <meta name = "description" content = "<?= e($pageDescription) ?>"> 
  <meta name = "theme-color" content = "#000000">
  <?php if (!empty($_SESSION['csrf'])): ?>
    <meta name="csrf-token" content="<?= e($_SESSION['csrf']) ?>">
    <?php endif; ?>

  <script> document.documentElement.classList.add('js');</script>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap">
  <link rel="stylesheet" href="/css/shared.css">
<?php foreach ($extraCss as $href): ?>
  <link rel = "stylesheet" href = "<?= e($href) ?>">
<?php endforeach; ?>
</head>
<body class="<?= e($bodyClass) ?>">
<a class="skip-link" href="#main">Skip to main content</a>
<header class="site-header">
  <div class = "site-header__inner">

    <a class = "brand" href = "/" aria-label = "Atlas &amp; Lore, home">
      <svg class = "brand__mark" viewBox = "0 0 24 24" width = "22" height = "22" fill = "none"
          stroke ="currentColor" stroke-width = "1.4" aria-hidden = "true">
        <circle cx = "12" cy = "12" r = "10"/>
        <ellipse cx = "12" cy = "12" rx = "4.2" ry = "10"/>
        <path d = "M2 12h20"/>
      </svg>
      <span class = "brand__name"> Atlas<em>&amp;</em> Lore</span>
    </a>



    <button class = "nav-toggle" type = "button" aria-expanded = "false" aria-controls = "site-nav">
      <span class = "visually-hidden">Menu</span>
      <span class = "nav-toggle__bars" aria-hidden = "true"></span>
    </button>

    <nav id = "site-nav" class = "site-nav" aria-label = "Main">
      <ul class = "site-nav__list">
<?php foreach ($navitems as $file => [$href, $label]): ?>
        <li>
          <a href="<?= e($href) ?>"<?= $currentPage === $file ? ' aria-current="page"' : '' ?>><?= e($label) ?></a>
        </li>
<?php endforeach; ?>
      </ul>

      <div class="site-nav__auth">
      <div class="site-nav__auth">
<?php if ($user): ?>
        <span class="site-nav__user"><?= e($user['name'] ?? 'Account') ?></span>
        <button class="btn btn--ghost btn--sm" type="button" data-logout>Log out</button>
<?php else: ?>
        <a class="site-nav__login" href="/login.php">Log in</a>
        <a class="btn btn--primary btn--sm" href="/register.php">Sign up</a>
<?php endif; ?>
      </div>
  </div>
</header>

<main id = "main">
