<?php
// Renders the shared footer and page-specific scripts before closing the document.

$extraJs = array_merge(['/js/nav.js'], $extraJs ?? []);
$extraModules = $extraModules ?? [];   // for ES-module scripts, like collection.js
?>
</main>

<footer class = "site-footer">
    <div class="site-footer__inner">
        <p class = "site-footer__brand">Atlas <em>&amp;</em> Lore</p>
        <p class = "site-footer__note">History, mythology and destinations. Country and boundary data from open datasets</p>
        <p class = "site-footer__meta">&copy; <?= date('Y') ?> Atlas &amp; Lore</p>
    </div>
</footer>


<?php foreach ($extraJs as $src): ?>
    <script src = "<?=  e($src) ?>" defer></script>
<?php endforeach; ?>
<?php foreach ($extraModules as $src): ?>
    <script type="module" src="<?= e($src) ?>"></script>
<?php endforeach; ?>
</body>
</html>
