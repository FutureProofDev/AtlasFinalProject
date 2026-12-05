// Loads saved discoveries and renders their links, remove controls, and empty/error states.
import { loadSaved, removeSaved } from './storage.js';
import { countryURL } from './api.js';
import { createLumi } from './lumi.js';

//these elements are provided by collection.php
const list = document.querySelector('#collection-list');
const status = document.querySelector('#collection-status');

//loads the collection and renders the list of saved items, or an empty/error state if there are no saved items or if an error occurs.

async function render() {
  status.textContent = 'Loading your collection…';
  try {
    const items = await loadSaved();

    //removes everything from the list so that it can be repopulated with the current saved items.
    list.replaceChildren();

    //explain either the result count or the empty state to the visitor.
    status.textContent = items.length ? `${items.length} saved discoveries.` : 'Your collection is empty. Save a country or site to begin.';
    for (const item of items) {
      const row = document.createElement('article');
      row.className = 'collection-item';
      
      //both saved countries and saved sites link to their country page
      const link = document.createElement('a');
      link.href = countryURL(item.country);
      link.textContent = item.name;
      const label = document.createElement('small');
      label.textContent = `${item.type} · ${item.country}`;
      link.append(label);
      const button = document.createElement('button');
      button.textContent = 'Remove';
      
      //gives assistive technology users a more descriptive label for the remove button, and removes the item from the collection when clicked.
      button.setAttribute('aria-label', `Remove ${item.name}`);
      button.addEventListener('click', async () => {
        //prevents repeated clicks when the request is still being processed
        button.disabled = true;
        try { await removeSaved(item.key); 
          //re-render the collection after the item has been removed
          await render(); }
        catch (error) { status.textContent = error.message; button.disabled = false; }
      });
      row.append(link, button);
      list.append(row);
    }
  } catch (error) {

    //the session may have expired since php first loaded the page
    if (error.status === 401) location.href = 'login.php?returnTo=collection.php';
    else status.textContent = error.message;
  }
}

//use Lumi's general welcome message and then render the collection list. 
// This ensures that the welcome message is always displayed, even if the collection is empty or an error occurs.
createLumi();
render();