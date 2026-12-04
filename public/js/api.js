// Fetches and normalizes country, boundary, image, and editorial data for the UI.
async function readJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Unable to load ${path}. Run the project through an HTTP server.`);
  return response.json();
}

let countriesPromise;

export function getCountries() {
  if (!countriesPromise) {
    countriesPromise = readJSON('data/countries.json').then(records =>
      records.map(record => ({
        code: record.code || record.cca3,

        name: typeof record.name === 'string'
          ? record.name
          : record.name.common,

        capital: Array.isArray(record.capital)
          ? record.capital.join(', ')
          : record.capital || 'Not listed',

        region: record.region || 'Not listed',

        lat: record.lat ?? record.latlng?.[0] ?? null,
        lng: record.lng ?? record.latlng?.[1] ?? null
      }))
      .filter(country => country.code && country.name)
      .sort((a, b) => a.name.localeCompare(b.name))
    );
  }

  return countriesPromise;
}

export async function getCountry(code) {
  const countries = await getCountries();
  const country = countries.find(item => item.code === code);
  if (!country) throw new Error('Country not found. Return to the globe and choose a country.');
  const [available, images] = await Promise.all([
    readJSON('data/editorial/index.json'), readJSON('data/images.json')
  ]);

  const editorial = available.includes(code)
    ? await readJSON(`data/editorial/${code}.json`) : null;
  return { ...country, editorial, images: images[code] || null };
}

export async function loadWorld() {
  const [countries, boundaries] = await Promise.all([
    getCountries(), readJSON('data/boundaries.json')
  ]);
  return { countries, boundaries };
}

export function countryURL(code) {
  return `country.php?code=${encodeURIComponent(code)}`;
}
