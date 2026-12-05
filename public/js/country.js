
// Kukuwa: read the URL and render one reusable country page.
import { getCountry } from './api.js';
import { createLumi } from './lumi.js';
import { isSaved, toggleSaved, loadSaved } from './storage.js';

const find = selector => document.querySelector(selector);
const code = new URLSearchParams(window.location.search).get('code')?.toUpperCase();
let country;

function textElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function sourceLink(url, label = 'Read source') {
  const link = textElement('a', label);
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}

function renderStory(selector, heading, story) {
  const section = find(selector);
  section.replaceChildren(textElement('h2', heading));

  if (!story) {
    section.append(textElement('p', 'Researched content has not been added yet.'));
    return;
  }

  section.append(textElement('h3', story.title));

  if (story.tradition) {
    section.append(textElement('p', story.tradition));
  }

  section.append(
    textElement('p', story.text),
    sourceLink(story.source, story.label)
  );
}

function renderPicture(image) {
  const figure = document.createElement('figure');
  const photo = document.createElement('img');

  photo.src = image.src;
  photo.alt = image.alt;
  photo.loading = 'lazy';

  // A missing photograph must not break the rest of the country page.
  photo.addEventListener('error', () => {
    photo.hidden = true;
  });

  const caption = textElement('figcaption', image.caption);

  figure.append(photo, caption);
  if (image.source && image.credit) {
    const credit = sourceLink(image.source, image.credit);
    credit.className = 'image-credit';
    figure.append(credit);
  }

  return figure;
}

function saveButton(item) {
  const button = document.createElement('button');

  function update() {
    const saved = isSaved(item.key);
    button.textContent = saved ? 'Remove from collection' : 'Save to collection';
    button.setAttribute('aria-pressed', String(saved));
  }

  button.addEventListener('click', async () => {
    button.disabled = true;

    try {
      await toggleSaved(item);
      update();
      find('#country-status').textContent = 'Collection updated.';
    } catch (error) {
      find('#country-status').textContent = error.message;

      if (error.status === 401) {
        location.href = 'login.php?returnTo=' +
          encodeURIComponent(`country.php?code=${country.code}`);
      }
    } finally {
      button.disabled = false;
    }
  });

  update();
  return button;
}

function renderSites() {
  const category = find('#site-filter').value;

  const sites = (country.editorial?.sites || []).filter(site =>
    category === 'All' || site.category === category
  );

  const container = find('#site-list');
  container.replaceChildren();

  for (const site of sites) {
    const card = document.createElement('article');
    card.className = 'site-card';

    const image = country.images?.sites?.[site.id];

    if (image) {
      card.append(renderPicture(image));
    }

    card.append(
      textElement('p', site.category),
      textElement('h3', site.name),
      textElement('p', site.text),
      sourceLink(site.source)
    );

    card.append(
      document.createElement('br'),
      saveButton({
        key: `site:${site.id}`,
        name: site.name,
        country: country.code,
        type: 'Site'
      })
    );

    container.append(card);
  }

  if (!sites.length) {
    container.append(
      textElement('p', 'No recommendations in this category yet.')
    );
  }
}

async function initialise() {
  try {
    if (!code || !/^[A-Z]{3}$/.test(code)) {
      throw new Error('Choose a country from the homepage first.');
    }

    country = await getCountry(code);

    let collectionError = '';

    try {
      await loadSaved();
    } catch (error) {
      collectionError =
        ' Country content loaded, but saved places could not load: ' +
        error.message;
    }

    document.title = `${country.name} | Atlas & Lore`;

    find('#country-name').textContent = country.name;
    find('#country-region').textContent =
      `${country.region} / ${country.code}`;
    find('#country-region-name').textContent = country.region;
    find('#country-capital').textContent = country.capital;

    find('#country-tagline').textContent =
      country.editorial?.tagline || 'A new place to explore.';

    find('#country-intro').textContent =
      country.editorial?.intro ||
      'Basic country information is available. Detailed editorial content has not been added yet.';

    const hero = country.images?.hero;

    find('#hero-image').parentElement.hidden = !hero;

    if (hero) {
      find('#hero-image').src = hero.src;
      find('#hero-image').alt = hero.alt;

      find('#hero-image').addEventListener('error', () => {
        find('#hero-image').hidden = true;
      });

      find('#hero-caption').textContent = hero.caption;

      const credit = find('#hero-credit');
      if (hero.source && hero.credit) {
        credit.href = hero.source;
        credit.textContent = hero.credit;
        credit.hidden = false;
      }
    }

    renderStory('#history-section', 'History', country.editorial?.history);
    renderStory(
      '#culture-section',
      'Mythology and culture',
      country.editorial?.culture
    );

    const countrySave = saveButton({
      key: `country:${country.code}`,
      name: country.name,
      country: country.code,
      type: 'Country'
    });

    countrySave.id = 'save-country';
    find('#save-country').replaceWith(countrySave);

    renderSites();

    find('#site-filter').addEventListener('change', renderSites);

    const galleryImages = Object.values(country.images?.sites || {});
    if (galleryImages.length === 0 && hero) {
      galleryImages.push(hero);
    }

    for (const image of galleryImages) {
      find('#gallery').append(renderPicture(image));
    }

    if (galleryImages.length === 0) {
      find('#gallery').append(
        textElement('p', 'Pictures have not been added yet.')
      );
    }

    createLumi(country);

    find('#country-details').hidden = false;

    find('#country-status').textContent = country.editorial
      ? 'Sample country overview loaded.'
      : 'Basic profile loaded; detailed content is coming later.';

    find('#country-status').textContent += collectionError;

  } catch (error) {
    find('#country-status').textContent = error.message;
    createLumi();
  }
}

initialise();
