// Natalie: this is the only module that fetches country content.
// Other members call these functions instead of duplicating fetch logic.
// Fetches and normalizes country, boundary, image, and editorial data for the UI.

// Fetches a file and converts its JSON contents into JavaScript data.
// async means this function returns a Promise ( an object that stands in for a value you will get later from an asynchronous task).
async function readJSON(path) {
  const response = await fetch(path);


//a failed HTTP response like 404 causes an error
//the server message is a general suggestion
//a missing file can also cause it
  if (!response.ok) {
    throw new Error(`Unable to load ${path}. Run the project through an HTTP server.`);
  }

  return response.json();
}

// Fallback information for selected countries.
// These values are used when the main dataset does not provide them.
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

// Stores the loading Promise so repeated calls share the same request.
let countriesPromise;

// Loads the country list and gives every record the same structure.
// export makes this function available to other JavaScript modules.
export function getCountries() {
  if (!countriesPromise) {
    countriesPromise = readJSON('data/countries.json').then(records =>
      records
        .map(record => {
       // Supports both the project's simple format and REST Countries-style data.

          const code = record.code || record.cca3;
          const details = countryDetails[code] || {};

          //a name may be a string or an object with a common property (name.common)
          const name = typeof record.name === 'string'
            ? record.name
            : record.name?.common;

          // Convert multiple capital names into one displayable string.
          const capital = Array.isArray(record.capital)
            ? record.capital.join(', ')
            : record.capital;


          // Return a consistent object for the rest of the application.
          // ?? preserves valid values such as a latitude of 0.
          return {
            code,
            name,
            capital: capital || details.capital || 'Not listed',
            region: record.region || details.region || 'Not listed',
            lat: record.lat ?? record.latlng?.[0] ?? null,
            lng: record.lng ?? record.latlng?.[1] ?? null
          };
        })

        //Remove any records that do not have a usable code or name, then sort the list by name(sorted alphabetically by default)
        .filter(country => country.code && country.name)
        .sort((a, b) => a.name.localeCompare(b.name))
    );
  }

  return countriesPromise;
}

// Loads one country's basic details, editorial content and image metadata.
export async function getCountry(code) {
  const countries = await getCountries();

  // find() returns the first country whose code matches the supplied code.
  const country = countries.find(item => item.code === code);

  if (!country) {
    throw new Error('Country not found. Return to the globe and choose a country.');
  }

  // These files are independent, so load both at the same time.
  const [available, images] = await Promise.all([
    readJSON('data/editorial/index.json'),
    readJSON('data/images.json')
  ]);

  //Only request editorial content if the country code is listed in the index file. Otherwise, return null.
  const editorial = available.includes(code)
    ? await readJSON(`data/editorial/${code}.json`)
    : null;


  //Create a new object that combines the country details, editorial content, and image metadata. If no images are found for the country code, return null for the images property.
  return {
    ...country,
    editorial,
    images: images[code] || null
  };
}


//Loads the country list and boundary data for the globe view. Returns an object with two properties: countries and boundaries.
export async function loadWorld() {
  const [countries, boundaries] = await Promise.all([
    getCountries(),
    readJSON('data/boundaries.json')
  ]);

  return { countries, boundaries };
}

// Returns a URL for the country page with the supplied code as a query parameter. The encodeURIComponent function ensures that the code is properly formatted for use in a URL.
export function countryURL(code) {
  return `country.php?code=${encodeURIComponent(code)}`;
}
