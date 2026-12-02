async function readJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Unable to load ${path}. Run the project through an HTTP server.`);
  return response.json();
}

let countriesPromise;
export function getCountries() {
  // Caches one request so a page can ask for the list more than once.
  if (!countriesPromise) {
    countriesPromise = readJSON('data/countries.json').then(records =>
      records.filter(record => record.cca3 && record.latlng?.length === 2)
        .map(record => ({
          code: record.cca3,
          name: record.name.common,
          capital: record.capital?.join(', ') || 'Not listed',
          region: record.region,
          lat: record.latlng[0],
          lng: record.latlng[1]
        })).sort((a, b) => a.name.localeCompare(b.name))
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
