// Provides Lumi's accessible fact card for the collection and country pages.

//Default message for the fact card when no country is selected.
const welcomeFacts = [
  { text: 'Choose a country on the globe to open its history, culture and recommended sites.' },
  { text: 'Myths are traditional stories. We label them separately from historical information.' }
];

//Connects Lumi's buttons and fact card to the page.
//Passing a countri gives the card country-specific content. 
//Otherwise, it shows a welcome message.
export function createLumi(country = null) {
  const card = document.querySelector('#fact-card');
  const toggle = document.querySelector('#lumi-toggle');
  let current = 0;
  let facts = welcomeFacts;


  if (country) {
    //If the country has facts, use them. Otherwise, create a default fact to fallback with the country's name, capital and region.
    facts = country.editorial?.facts?.length ? country.editorial.facts : [{
      text: `${country.name}: listed capital ${country.capital}, region ${country.region}. A researched fun fact has not been added yet.`,
      source: 'https://github.com/mledoze/countries'
    }];
  }


  //Hides the card and updates the accessibility state.
  function close() {
    card.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }

  //Shows the card and displays the currently selected fact
  function open() {
    const fact = facts[current];

    //displays information as text without interpreting as HTML
    document.querySelector('#fact-country').textContent = country?.name || 'Hello, explorer';
    document.querySelector('#fact-text').textContent = fact.text;

    //Adds 1 because visitors expect to see the first fact as "1" instead of "0" in the counter.
    document.querySelector('#fact-number').textContent = `${current + 1} / ${facts.length}`;
    
    //Welcome message does not have a source, so hide the link. Otherwise, show the link and set the href to the fact's source.
    const source = document.querySelector('#fact-source');
    source.hidden = !fact.source;
    if (fact.source) source.href = fact.source;

    //There is nothing to cycle through if only one fact exists
    document.querySelector('#next-fact').disabled = facts.length < 2;
    card.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
  }


  //The main button toggles the hidden card open or closes a visible one
  toggle.addEventListener('click', () => card.hidden ? open() : close());
  document.querySelector('#fact-close').addEventListener('click', close);
  document.querySelector('#next-fact').addEventListener('click', () => {
    //modulo wraps the index back to 0 after the final fact
    current = (current + 1) % facts.length;
    open();
  });

  //provides a keyboard shortcut to close the card with the Escape key
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });

  return { open, close };
}
