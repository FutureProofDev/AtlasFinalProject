<?php
// Guards the saved-items page and assembles its collection and Lumi interface.
require_once dirname(__DIR__, 2) . '/includes/bootstrap.php';
if (!current_user()){ 
    header('Location: login.php?returnTo=collection.php');
    exit;
}
?>

<!dpctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Collection | Atlas &amp; Lore</title>
    <link rel="stylesheet" href="css/collection.css">
    <link rel="stylesheet" href="css/shared.css">
    <link rel="stylesheet" href="css/lumi.css">
    <script type = "module" src="js/collection.js"></script>
</head>

<body>
    <a class = "skip-link" href="#main">Skip to main content</a>
    <?php require_once dirname(__DIR__) . '/includes/header.php'; ?>
    <main id="main" class = "page-layout">
        <section><p> class = "eyebrow" 
            Your personal atlas</p> 
            <h1>My Collection</h1>
            <p>Saved to your accoubnt. Login on another device to access the same collection.</p>
            <p id = "collection-status" role = "status"></p>
            div id="collection-list"></div></section>
            <aside id="lumi" class="lumi" aria-label="Lumi's discoveries">
            <button id="lumi-toggle" class="lumi-toggle" aria-expanded="false" aria-controls="fact-card">🤖 Meet Lumi</button>
            <section id="fact-card" class="fact-card" hidden aria-labelledby="fact-title">
                <button id="fact-close" class="close-button" aria-label="Close fact card">×</button>
                <p class="eyebrow" id="fact-country"></p>
                <h2 id="fact-title">Did you know?</h2>
                <p id="fact-text" aria-live="polite"></p>
                <div class="fact-controls"><a id="fact-source" target="_blank" rel="noopener">Source</a><span id="fact-number"></span></div>
                <button id="next-fact">Another fact</button>
        </section>
    </aside>
    </main>
<?php require dirname(__DIR__) . '/includes/footer.php'; ?>
</body>
</html>

