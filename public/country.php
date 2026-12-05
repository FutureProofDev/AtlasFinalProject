
<?php
require_once dirname(__DIR__) . '/includes/bootstrap.php';
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Country | Atlas &amp; Lore</title>
  <link rel="stylesheet" href="css/shared.css">
  <link rel="stylesheet" href="css/country.css">
  <link rel="stylesheet" href="css/lumi.css">
  <script type="module" src="js/country.js"></script>
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>

<?php require dirname(__DIR__) . '/includes/header.php'; ?>

<main id="main" class="page-layout">
  <article id="country-content">
    <a href="index.php">Back to the globe</a>
    <p id="country-status" role="status">Loading this country…</p>

    <div id="country-details" hidden>
      <p class="eyebrow" id="country-region"></p>
      <h1 id="country-name"></h1>
      <p id="country-tagline"></p>

      <button id="save-country" aria-pressed="false">Save country</button>

      <figure>
        <img id="hero-image" class="hero-image" alt="">
        <figcaption id="hero-caption"></figcaption>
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
</main>

<?php require dirname(__DIR__) . '/includes/footer.php'; ?>

</body>
</html>
