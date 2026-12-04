// Provides Lumi's accessible fact card for the collection and country pages.
const welcomeFacts = [
  { text: 'Choose a country on the globe to open its history, culture and recommended sites.' },
  { text: 'Myths are traditional stories. We label them separately from historical information.' }
];

export function createLumi(country = null) {
  const card = document.querySelector('#fact-card');
  const toggle = document.querySelector('#lumi-toggle');
  let current = 0;
  let facts = welcomeFacts;

  if (country) {
    facts = country.editorial?.facts?.length ? country.editorial.facts : [{
      text: `${country.name}: listed capital ${country.capital}, region ${country.region}. A researched fun fact has not been added yet.`,
      source: 'https://github.com/mledoze/countries'
    }];
  }

  function close() {
    card.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }

  function open() {
    const fact = facts[current];
    document.querySelector('#fact-country').textContent = country?.name || 'Hello, explorer';
    document.querySelector('#fact-text').textContent = fact.text;
    document.querySelector('#fact-number').textContent = `${current + 1} / ${facts.length}`;
    const source = document.querySelector('#fact-source');
    source.hidden = !fact.source;
    if (fact.source) source.href = fact.source;
    document.querySelector('#next-fact').disabled = facts.length < 2;
    card.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
  }

  toggle.addEventListener('click', () => card.hidden ? open() : close());
  document.querySelector('#fact-close').addEventListener('click', close);
  document.querySelector('#next-fact').addEventListener('click', () => {
    current = (current + 1) % facts.length;
    open();
  });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') close(); });
  return { open, close };
}
