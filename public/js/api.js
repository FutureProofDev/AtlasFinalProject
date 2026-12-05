// Natalie: this is the only module that fetches country content.
// Other members call these functions instead of duplicating fetch logic.
// Fetches and normalizes country, boundary, image, and editorial data for the UI.

async function readJSON(path) {
  const response = await fetch(path);

  if (!response.ok) {
    throw new Error(`Unable to load ${path}. Run the project through an HTTP server.`);
  }

  return response.json();
}

const countryDetails = {
  GHA: { capital: 'Accra', region: 'Africa' },
  GRC: { capital: 'Athens', region: 'Europe' },
  JPN: { capital: 'Tokyo', region: 'Asia' },
  GIN: { capital: 'Conakry', region: 'Africa' },
  EGY: { capital: 'Cairo', region: 'Africa' },
  CIV: { capital: 'Yamoussoukro', region: 'Africa' },
  GBR: { capital: 'London', region: 'Europe' },
  KOR: { capital: 'Seoul', region: 'Asia' }
};

let countriesPromise;

export function getCountries() {
  if (!countriesPromise) {
    countriesPromise = readJSON('data/countries.json').then(records =>
      records
        .map(record => {
          const code = record.code || record.cca3;
          const details = countryDetails[code] || {};
          const name = typeof record.name === 'string'
            ? record.name
            : record.name?.common;
          const capital = Array.isArray(record.capital)
            ? record.capital.join(', ')
            : record.capital;

          return {
            code,
            name,
            capital: capital || details.capital || 'Not listed',
            region: record.region || details.region || 'Not listed',
            lat: record.lat ?? record.latlng?.[0] ?? null,
            lng: record.lng ?? record.latlng?.[1] ?? null
          };
        })
        .filter(country => country.code && country.name)
        .sort((a, b) => a.name.localeCompare(b.name))
    );
  }

  return countriesPromise;
}

export async function getCountry(code) {
  const countries = await getCountries();
  const country = countries.find(item => item.code === code);

  if (!country) {
    throw new Error('Country not found. Return to the globe and choose a country.');
  }

  const [available, images] = await Promise.all([
    readJSON('data/editorial/index.json'),
    readJSON('data/images.json')
  ]);

  const editorial = available.includes(code)
    ? await readJSON(`data/editorial/${code}.json`)
    : null;

  return {
    ...country,
    editorial,
    images: images[code] || null
  };
}

export async function loadWorld() {
  const [countries, boundaries] = await Promise.all([
    getCountries(),
    readJSON('data/boundaries.json')
  ]);

  return { countries, boundaries };
}

export function countryURL(code) {
  return `country.php?code=${encodeURIComponent(code)}`;
}
