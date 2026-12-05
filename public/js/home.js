// Connects the homepage country search and interactive globe to country navigation.
(function () {
    'use strict';

    const DATA_URL = '/data/countries.json';
    const MAX_RESULTS = 8;

    const form = document.querySelector('[data-search]');
    if (!form) return;
    const input = form.querySelector('input');
    const list = form.querySelector('#search-results');




    function pick(obj, keys) {
        for (const key of keys) if (obj[key]) return obj[key];
        return '';
    }

    function getName(c) {
        const n = pick(c, ['name', 'country', 'title']);
        return typeof n === 'object' ? (n.common || n.official || '') : String(n);
    }

    function getCode(c) {
        return String(pick(c, ['code', 'cca3', 'iso3', 'alpha3', 'id'])).toUpperCase();
    }

    function toArray(data) {
        if (Array.isArray(data)) return data;
        if (Array.isArray(data.countries)) return data.countries;
        return Object.values(data);
    }

    let countries = [];
    let loadPromise = null;

    function normalise(text) {
        return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    function load() {
        if (!loadPromise) {
            loadPromise = fetch(DATA_URL)
                .then((r) => {
                    if (!r.ok) throw new Error('countries.json returned' + r.status);
                    return r.json();
                })
                .then((data) => {
                    countries = toArray(data)
                        .map((c) => ({ name: getName(c), code: getCode(c) }))
                        .filter((c) => c.name && c.code)
                        .map((c) => ({ ...c, key: normalise(c.name) }));
                })

                .catch((error) => {
                    console.error('Search data failed to load', error);
                    loadPromise = null; //allow a retry on the next keystroke
                });
        }
        return loadPromise;
    }

    function score(country, q) {
        if (country.key === q) return 100; //exact match
        if (country.code.toLowerCase() === q) return 95; // exact code match
        if (country.key.startsWith(q)) return 80; // starts with
        if (country.key.split(/[\s-]+/).some((w) => w.startsWith(q))) return 60; // starts with a word
        if (country.key.includes(q)) return 40; //appears anywhere
        return 0;
    }

    function search(query) {
        const q = normalise(query);
        if (!q) return [];
        return countries
            .map((c) => ({ country: c, score: score(c, q) }))
            .filter((r) => r.score > 0)
            .sort((a, b) => b.score - a.score || a.country.name.localeCompare(b.country.name))
            .slice(0, MAX_RESULTS)
            .map((r) => r.country);
    }

    let results = [];
    let activeIndex = -1;

    function render(query) {
        list.replaceChildren(); // clear the old list

        if (results.length === 0) {
            const li = document.createElement('li');
            li.className = 'search__empty';
            li.setAttribute('aria-disabled', 'true');
            li.setAttribute('role', 'option');
            li.textContent = 'No countries match"' + query + '"';
            list.append(li);
        }

        results.forEach((country, i) => {
            const li = document.createElement('li');
            const name = document.createElement('span');
            const code = document.createElement('span');
            li.id = 'search-option-' + i;
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', 'false');
            li.dataset.index = String(i);
            name.textContent = country.name;       // textContent is safe because it comes from a trusted JSON file
            code.textContent = country.code;
            code.className = 'search__code';
            li.append(name, code);
            list.append(li);
        });

        list.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        activeIndex = -1;
        input.removeAttribute('aria-activedescendant');
    }

    function close() {
        list.hidden = true;
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        activeIndex = -1;
    }

    function setActive(index) {
        if (results.length === 0) return;
        const options = list.querySelectorAll('[role="option"]');
        activeIndex = (index + results.length) % results.length; // wrap around
        options.forEach((el, i) => el.setAttribute('aria-selected', String(i === activeIndex)));
        const active = options[activeIndex];
        input.setAttribute('aria-activedescendant', active.id);
        if (globe) globe.focusCountry(results[activeIndex].code);
        active.scrollIntoView({ block: 'nearest' });
    }


    // Shared entry point
    window.AtlasLore = window.AtlasLore || {};
    window.AtlasLore.openCountry = function (code) {
        if (!/^[A-Z]{3}$/.test(code)) return;     // only accept 3-letter codes
        window.location.href = '/country.php?code=' + encodeURIComponent(code);
    };


    // Start Vlad's globe (index.php loads his scripts before this file)
    let globe = null;
    if (window.AtlasGlobe) {
        globe = window.AtlasGlobe.init(document.getElementById('globe'), {
            onSelect: (code) => window.AtlasLore.openCountry(code)
        });
    }
    // Event handlers
    input.addEventListener('focus', load);

    input.addEventListener('input', async () => {
        const query = input.value;
        if (!query.trim()) { results = []; close(); return; }
        await load();
        if (input.value !== query) return; // ignore if the user has typed more since the load started
        results = search(query);
        render(query);
    });

    input.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive(activeIndex + 1);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive(activeIndex - 1);
        } else if (event.key === 'Escape') { close(); }
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault(); // stop the page reloading
        const choice = results[activeIndex >= 0 ? activeIndex : 0];
        if (choice) window.AtlasLore.openCountry(choice.code); 
    });

    list.addEventListener('click', (event) => {
        const option = event.target.closest('[data-index]');
        if (option) window.AtlasLore.openCountry(results[Number(option.dataset.index)].code);
    });

    document.addEventListener('click', (event) => {
        if (!form.contains(event.target)) close();
    });

})();