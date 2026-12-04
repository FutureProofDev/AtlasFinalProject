// Loads saved discoveries and renders their links, remove controls, and empty/error states.
import { loadSaved, removeSaved } from './storage.js';
import { countryURL } from './api.js';
import { createLumi } from './lumi.js';
const list = document.querySelector('#collection-list');
const status = document.querySelector('#collection-status');
async function render() {
  status.textContent = 'Loading your collection…';
  try {
    const items = await loadSaved();
    list.replaceChildren();
    status.textContent = items.length ? `${items.length} saved discoveries.` : 'Your collection is empty. Save a country or site to begin.';
    for (const item of items) {
      const row = document.createElement('article');
      row.className = 'collection-item';
      const link = document.createElement('a');
      link.href = countryURL(item.country);
      link.textContent = item.name;
      const label = document.createElement('small');
      label.textContent = `${item.type} · ${item.country}`;
      link.append(label);
      const button = document.createElement('button');
      button.textContent = 'Remove';
      button.setAttribute('aria-label', `Remove ${item.name}`);
      button.addEventListener('click', async () => {
        button.disabled = true;
        try { await removeSaved(item.key); await render(); }
        catch (error) { status.textContent = error.message; button.disabled = false; }
      });
      row.append(link, button);
      list.append(row);
    }
  } catch (error) {
    if (error.status === 401) location.href = 'login.php?returnTo=collection.php';
    else status.textContent = error.message;
  }
}
createLumi();
render();