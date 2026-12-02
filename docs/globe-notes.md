## Integration: what Sowah needs to change

### 1. public/index.php
CSS list (top of file):
    $extraCss = ['/css/home.css', '/css/globe.css'];

JS list (bottom of file). Order matters:
    $extraJs = ['/js/vendor/d3.min.js', '/js/canvas-globe.js', '/js/globe.js', '/js/home.js'];

### 2. public/js/home.js
    var globe = AtlasGlobe.init(document.getElementById('globe'), {
      onSelect: function (code, name) {
        window.location.href = '/country.php?code=' + encodeURIComponent(code);
      }
    });
    // search box: when a country is chosen
    // globe.focusCountry(code);   // rotates and highlights, does not navigate

### 3. public/css/home.css
Append this to the end of the file (fixes the hero text covering the globe):

```css
@media (min-width: 900px) {
    .stage {
        justify-items: end;
        padding-right: max(1rem, calc((100% - var(--container)) / 2));
    }
    .stage__globe {
        width: min(var(--globe-size), calc(100% - 25rem));
    }
}
@media (max-width: 899px) {
    .stage {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: flex-start;
        gap: var(--space-6);
        padding-top: calc(var(--header-h) + var(--space-6));
        padding-bottom: var(--space-12);
    }
    .stage__copy {
        order: -1;
        position: static;
        transform: none;
        width: min(100% - 2rem, 30rem);
    }
    .stage__globe {
        width: min(92vw, 34rem);
        flex: none;
    }
    .stage__hint {
        position: static;
    }
}
```