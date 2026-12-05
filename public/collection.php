<?php
// Guards the saved-items page and assembles its collection and Lumi interface.
require_once dirname(__DIR__) . '/includes/bootstrap.php';

//visitors must log in before viewing an account's collection
//if the user is not logged in, redirect them to the login page and include a returnTo parameter so they can be sent back to the collection page after logging in.
if (!current_user()){ 
    header('Location: login.php?returnTo=collection.php');
    exit;
}

//page settings used by the shared header and footer
$pageTitle    = 'My Collection';
$bodyClass    = 'page-inner';

//load styles for the collection rows and Lumi's fact card
$extraCss     = ['/css/collection.css', '/css/lumi.css'];

// collection.js is loaded as a module because it uses import statements.
$extraModules = ['/js/collection.js'];   // Sowah is adding this to the footer
require dirname(__DIR__) . '/includes/header.php';
?>


<div class="page-layout">
    <section>
        <p class="eyebrow">Your personal atlas</p>
        <h1>My Collection</h1>
        <p>Saved to your account. Log in on another device to access the same collection.</p>

        //javascript writes loading, empty and error messages here
        <p id="collection-status" role="status"></p>
        <div id="collection-list"></div>
    </section>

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
</div>

<?php require dirname(__DIR__) . '/includes/footer.php'; ?>