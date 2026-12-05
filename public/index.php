<?php
// Builds the homepage and loads the globe, search, and story-card experience.
$pageDescription = 'Spin the globe and explore the history and mythology of every country.';
$extraCss = ['/css/home.css', '/css/globe.css'];
require __DIR__ . '/../includes/header.php';
?>

<section class="stage" aria-labelledby="hero-title">

  <!-- The plinth: Vlad's globe mounts here -->
  <div class="stage__globe" id="globe" data-globe
       role="application"
       aria-label="Interactive globe. Drag to rotate, scroll to zoom, select a country to open it.">
    <div class="globe-placeholder" aria-hidden="true"></div>
  </div>

  <div class="stage__copy">
    <p class="eyebrow">History · Mythology · Destinations</p>
    <h1 id="hero-title">Spin the world.<br><em>Find its stories.</em></h1>

    <form class="search" role="search" data-search autocomplete="off">
      <label class="visually-hidden" for="country-search">Search for a country</label>
      <input class="field search__input" id="country-search" type="search"
             placeholder="Search a country…"
             role="combobox" aria-expanded="false"
             aria-controls="search-results" aria-autocomplete="list">
      <ul class="search__results" id="search-results" role="listbox" hidden></ul>
    </form>
  </div>

  <p class="stage__hint" aria-hidden="true">Drag to rotate &nbsp;·&nbsp; Scroll to zoom &nbsp;·&nbsp; Click a country</p>
</section>

<section class="section stories" aria-labelledby="stories-title">
  <div class="container">
    <p class="eyebrow">Begin with a story</p>
    <h2 id="stories-title">Three places where the past is still loud</h2>

    <div class="stories__grid">
            <a class="card story" href="/country.php?code=GHA">
        <img class="story__image"
             src="/assets/images/gha/hero.jpg"
             alt="Ghana"
             loading="lazy">
        <span class="story__code">GHA</span>
        <h3>Ghana</h3>
        <p>Castles of the old Gold Coast, rainforest canopies, and a crater lake sacred to the Ashanti.</p>
      </a>
      <a class="card story" href="/country.php?code=GRC">
        <img class="story__image"
             src="/assets/images/grc/hero-grc.jpg"
             alt="Greece"
             loading="lazy">
        <span class="story__code">GRC</span>
        <h3>Greece</h3>
        <p>The Acropolis, Delphi (once thought the centre of the world) and the birthplace of the Olympics.</p>
      </a>
      <a class="card story" href="/country.php?code=JPN">
        <img class="story__image"
             src="/assets/images/jpn/hero-jpn.jpg"
             alt="Japan"
             loading="lazy">
        <span class="story__code">JPN</span>
        <h3>Japan</h3>
        <p>Takachiho, where legend says the sun goddess hid in a cave and the world went dark.</p>
      </a>
    </div>
  </div>
</section>

<?php

$extraJs = [
    '/js/vendor/d3.min.js',
    '/js/canvas-globe.js',
    '/js/globe.js',
    '/js/home.js',
];
require __DIR__ . '/../includes/footer.php';
