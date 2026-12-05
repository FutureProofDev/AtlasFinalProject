<?php
require_once dirname(__DIR__) . '/includes/bootstrap.php';

$pageTitle    = 'Country';
$bodyClass    = 'page-inner';
$extraCss     = ['/css/country.css', '/css/lumi.css'];
$extraModules = ['/js/country.js'];
require dirname(__DIR__) . '/includes/header.php';
?>

<div class="page-layout">
  <article id="country-content">
    <a href="/">Back to the globe</a>
    <p id="country-status" role="status">Loading this country…</p>

    <div id="country-details" hidden>
      <p class="eyebrow" id="country-region"></p>
      <h1 id="country-name"></h1>
      <p id="country-tagline"></p>

      <button id="save-country" aria-pressed="false">Save country</button>

      <figure>
        <img id="hero-image" class="hero-image" alt="">
        <figcaption id="hero-caption"></figcaption>
        <a id="hero-credit" target="_blank" rel="noopener" hidden></a>
      </figure>

      <dl class="metadata">
        <div>
          <dt>Capital</dt>
          <dd id="country-capital"></dd>
        </div>
        <div>
          <dt>Region</dt>
          <dd id="country-region-name"></dd>
        </div>
      </dl>

      <section>
        <h2>Overview</h2>
        <p id="country-intro"></p>
      </section>

      <section id="history-section"></section>
      <section id="culture-section"></section>

      <section>
        <h2>Recommended sites</h2>
        <label for="site-filter">Your interest</label>
        <select id="site-filter">
          <option value="All">All</option>
          <option>History</option>
          <option>Nature</option>
          <option>Culture</option>
        </select>
        <div id="site-list" class="site-grid"></div>
      </section>

      <section>
        <h2>Pictures</h2>
        <p class="muted">Explore photographs of notable places across this country.</p>
        <div id="gallery" class="gallery"></div>
      </section>
    </div>
  </article>

  <aside id="lumi" class="lumi" aria-label="Lumi's discoveries">
    <button
      id="lumi-toggle"
      class="lumi-toggle"
      aria-expanded="false"
      aria-controls="fact-card"
    >
      🤖 Meet Lumi
    </button>

    <section
      id="fact-card"
      class="fact-card"
      hidden
      aria-labelledby="fact-title"
    >
      <button id="fact-close" class="close-button" aria-label="Close fact card">
        ×
      </button>

      <p class="eyebrow" id="fact-country"></p>
      <h2 id="fact-title">Did you know?</h2>
      <p id="fact-text" aria-live="polite"></p>

      <div class="fact-controls">
        <a id="fact-source" target="_blank" rel="noopener">Source</a>
        <span id="fact-number"></span>
      </div>

      <button id="next-fact">Another fact</button>
    </section>
  </aside>
</div>

<?php require dirname(__DIR__) . '/includes/footer.php'; ?>
