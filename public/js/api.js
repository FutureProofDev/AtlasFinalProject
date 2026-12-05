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
  DZA: { capital: 'Algiers', region: 'Africa' },
  AGO: { capital: 'Luanda', region: 'Africa' },
  BEN: { capital: 'Porto-Novo', region: 'Africa' },
  BWA: { capital: 'Gaborone', region: 'Africa' },
  BFA: { capital: 'Ouagadougou', region: 'Africa' },
  BDI: { capital: 'Gitega', region: 'Africa' },
  CMR: { capital: 'Yaounde', region: 'Africa' },
  CPV: { capital: 'Praia', region: 'Africa' },
  CAF: { capital: 'Bangui', region: 'Africa' },
  TCD: { capital: "N'Djamena", region: 'Africa' },
  COM: { capital: 'Moroni', region: 'Africa' },
  COG: { capital: 'Brazzaville', region: 'Africa' },
  DJI: { capital: 'Djibouti', region: 'Africa' },
  COD: { capital: 'Kinshasa', region: 'Africa' },
  GNQ: { capital: 'Malabo', region: 'Africa' },
  ERI: { capital: 'Asmara', region: 'Africa' },
  SWZ: {
    capital: 'Mbabane (administrative), Lobamba (legislative and royal)',
    region: 'Africa'
  },
  ETH: { capital: 'Addis Ababa', region: 'Africa' },
  GAB: { capital: 'Libreville', region: 'Africa' },
  GMB: { capital: 'Banjul', region: 'Africa' },
  GHA: { capital: 'Accra', region: 'Africa' },
  GIN: { capital: 'Conakry', region: 'Africa' },
  GNB: { capital: 'Bissau', region: 'Africa' },
  CIV: { capital: 'Yamoussoukro', region: 'Africa' },
  KEN: { capital: 'Nairobi', region: 'Africa' },
  LSO: { capital: 'Maseru', region: 'Africa' },
  LBR: { capital: 'Monrovia', region: 'Africa' },
  LBY: { capital: 'Tripoli', region: 'Africa' },
  MDG: { capital: 'Antananarivo', region: 'Africa' },
  MWI: { capital: 'Lilongwe', region: 'Africa' },
  MLI: { capital: 'Bamako', region: 'Africa' },
  MRT: { capital: 'Nouakchott', region: 'Africa' },
  MUS: { capital: 'Port Louis', region: 'Africa' },
  MAR: { capital: 'Rabat', region: 'Africa' },
  MOZ: { capital: 'Maputo', region: 'Africa' },
  NAM: { capital: 'Windhoek', region: 'Africa' },
  NER: { capital: 'Niamey', region: 'Africa' },
  NGA: { capital: 'Abuja', region: 'Africa' },
  RWA: { capital: 'Kigali', region: 'Africa' },
  SEN: { capital: 'Dakar', region: 'Africa' },
  SYC: { capital: 'Victoria', region: 'Africa' },
  SLE: { capital: 'Freetown', region: 'Africa' },
  SOM: { capital: 'Mogadishu', region: 'Africa' },
  ZAF: {
    capital: 'Pretoria (administrative), Cape Town (legislative), Bloemfontein (judicial)',
    region: 'Africa'
  },
  SSD: { capital: 'Juba', region: 'Africa' },
  SDN: { capital: 'Khartoum', region: 'Africa' },
  STP: { capital: 'Sao Tome', region: 'Africa' },
  TZA: { capital: 'Dodoma', region: 'Africa' },
  TGO: { capital: 'Lome', region: 'Africa' },
  TUN: { capital: 'Tunis', region: 'Africa' },
  UGA: { capital: 'Kampala', region: 'Africa' },
  ZMB: { capital: 'Lusaka', region: 'Africa' },
  ZWE: { capital: 'Harare', region: 'Africa' },
  EGY: { capital: 'Cairo', region: 'Africa' },
  GRC: { capital: 'Athens', region: 'Europe' },
  JPN: { capital: 'Tokyo', region: 'Asia' },
  GBR: { capital: 'London', region: 'Europe' },
  KOR: { capital: 'Seoul', region: 'Asia' },
  ATA: { capital: 'No capital (not a sovereign country)', region: 'Antarctica' },
  AFG: { capital: 'Kabul', region: 'Asia' },
  ALB: { capital: 'Tirana', region: 'Europe' },
  AND: { capital: 'Andorra la Vella', region: 'Europe' },
  ARE: { capital: 'Abu Dhabi', region: 'Asia' },
  ARG: { capital: 'Buenos Aires', region: 'Americas' },
  ARM: { capital: 'Yerevan', region: 'Asia' },
  ATG: { capital: "Saint John's", region: 'Americas' },
  AUS: { capital: 'Canberra', region: 'Oceania' },
  AUT: { capital: 'Vienna', region: 'Europe' },
  AZE: { capital: 'Baku', region: 'Asia' },
  BEL: { capital: 'Brussels', region: 'Europe' },
  BGD: { capital: 'Dhaka', region: 'Asia' },
  BGR: { capital: 'Sofia', region: 'Europe' },
  BHR: { capital: 'Manama', region: 'Asia' },
  BHS: { capital: 'Nassau', region: 'Americas' },
  BIH: { capital: 'Sarajevo', region: 'Europe' },
  BLR: { capital: 'Minsk', region: 'Europe' },
  BLZ: { capital: 'Belmopan', region: 'Americas' },
  BOL: { capital: 'Sucre (seat of government: La Paz)', region: 'Americas' },
  BRA: { capital: 'Brasilia', region: 'Americas' },
  BRB: { capital: 'Bridgetown', region: 'Americas' },
  BRN: { capital: 'Bandar Seri Begawan', region: 'Asia' },
  BTN: { capital: 'Thimphu', region: 'Asia' },
  CAN: { capital: 'Ottawa', region: 'Americas' },
  CHE: { capital: 'Bern', region: 'Europe' },
  CHL: { capital: 'Santiago', region: 'Americas' },
  CHN: { capital: 'Beijing', region: 'Asia' },
  COL: { capital: 'Bogota', region: 'Americas' },
  CRI: { capital: 'San Jose', region: 'Americas' },
  CUB: { capital: 'Havana', region: 'Americas' },
  CYP: { capital: 'Nicosia', region: 'Europe' },
  CZE: { capital: 'Prague', region: 'Europe' },
  DEU: { capital: 'Berlin', region: 'Europe' },
  DMA: { capital: 'Roseau', region: 'Americas' },
  DNK: { capital: 'Copenhagen', region: 'Europe' },
  DOM: { capital: 'Santo Domingo', region: 'Americas' },
  ECU: { capital: 'Quito', region: 'Americas' },
  ESP: { capital: 'Madrid', region: 'Europe' },
  EST: { capital: 'Tallinn', region: 'Europe' },
  FIN: { capital: 'Helsinki', region: 'Europe' },
  FJI: { capital: 'Suva', region: 'Oceania' },
  FRA: { capital: 'Paris', region: 'Europe' },
  FSM: { capital: 'Palikir', region: 'Oceania' },
  GEO: { capital: 'Tbilisi', region: 'Asia' },
  GRD: { capital: "Saint George's", region: 'Americas' },
  GTM: { capital: 'Guatemala City', region: 'Americas' },
  GUY: { capital: 'Georgetown', region: 'Americas' },
  HND: { capital: 'Tegucigalpa', region: 'Americas' },
  HRV: { capital: 'Zagreb', region: 'Europe' },
  HTI: { capital: 'Port-au-Prince', region: 'Americas' },
  HUN: { capital: 'Budapest', region: 'Europe' },
  IDN: { capital: 'Jakarta', region: 'Asia' },
  IND: { capital: 'New Delhi', region: 'Asia' },
  IRL: { capital: 'Dublin', region: 'Europe' },
  IRN: { capital: 'Tehran', region: 'Asia' },
  IRQ: { capital: 'Baghdad', region: 'Asia' },
  ISL: { capital: 'Reykjavik', region: 'Europe' },
  ISR: { capital: 'Jerusalem', region: 'Asia' },
  ITA: { capital: 'Rome', region: 'Europe' },
  JAM: { capital: 'Kingston', region: 'Americas' },
  JOR: { capital: 'Amman', region: 'Asia' },
  KAZ: { capital: 'Astana', region: 'Asia' },
  KGZ: { capital: 'Bishkek', region: 'Asia' },
  KHM: { capital: 'Phnom Penh', region: 'Asia' },
  KIR: { capital: 'Tarawa', region: 'Oceania' },
  KNA: { capital: 'Basseterre', region: 'Americas' },
  KWT: { capital: 'Kuwait City', region: 'Asia' },
  LAO: { capital: 'Vientiane', region: 'Asia' },
  LBN: { capital: 'Beirut', region: 'Asia' },
  LCA: { capital: 'Castries', region: 'Americas' },
  LIE: { capital: 'Vaduz', region: 'Europe' },
  LKA: { capital: 'Sri Jayawardenepura Kotte', region: 'Asia' },
  LTU: { capital: 'Vilnius', region: 'Europe' },
  LUX: { capital: 'Luxembourg', region: 'Europe' },
  LVA: { capital: 'Riga', region: 'Europe' },
  MCO: { capital: 'Monaco', region: 'Europe' },
  MDA: { capital: 'Chisinau', region: 'Europe' },
  MDV: { capital: 'Male', region: 'Asia' },
  MEX: { capital: 'Mexico City', region: 'Americas' },
  MHL: { capital: 'Majuro', region: 'Oceania' },
  MKD: { capital: 'Skopje', region: 'Europe' },
  MLT: { capital: 'Valletta', region: 'Europe' },
  MMR: { capital: 'Naypyidaw', region: 'Asia' },
  MNE: { capital: 'Podgorica', region: 'Europe' },
  MNG: { capital: 'Ulaanbaatar', region: 'Asia' },
  MYS: { capital: 'Kuala Lumpur', region: 'Asia' },
  NIC: { capital: 'Managua', region: 'Americas' },
  NLD: { capital: 'Amsterdam', region: 'Europe' },
  NOR: { capital: 'Oslo', region: 'Europe' },
  NPL: { capital: 'Kathmandu', region: 'Asia' },
  NRU: { capital: 'Yaren', region: 'Oceania' },
  NZL: { capital: 'Wellington', region: 'Oceania' },
  OMN: { capital: 'Muscat', region: 'Asia' },
  PAK: { capital: 'Islamabad', region: 'Asia' },
  PAN: { capital: 'Panama City', region: 'Americas' },
  PER: { capital: 'Lima', region: 'Americas' },
  PHL: { capital: 'Manila', region: 'Asia' },
  PLW: { capital: 'Ngerulmud', region: 'Oceania' },
  PNG: { capital: 'Port Moresby', region: 'Oceania' },
  POL: { capital: 'Warsaw', region: 'Europe' },
  PRK: { capital: 'Pyongyang', region: 'Asia' },
  PRT: { capital: 'Lisbon', region: 'Europe' },
  PRY: { capital: 'Asuncion', region: 'Americas' },
  PSE: { capital: 'Ramallah (seat of government)', region: 'Asia' },
  QAT: { capital: 'Doha', region: 'Asia' },
  ROU: { capital: 'Bucharest', region: 'Europe' },
  RUS: { capital: 'Moscow', region: 'Europe' },
  SAU: { capital: 'Riyadh', region: 'Asia' },
  SGP: { capital: 'Singapore', region: 'Asia' },
  SLB: { capital: 'Honiara', region: 'Oceania' },
  SLV: { capital: 'San Salvador', region: 'Americas' },
  SMR: { capital: 'San Marino', region: 'Europe' },
  SRB: { capital: 'Belgrade', region: 'Europe' },
  SUR: { capital: 'Paramaribo', region: 'Americas' },
  SVK: { capital: 'Bratislava', region: 'Europe' },
  SVN: { capital: 'Ljubljana', region: 'Europe' },
  SWE: { capital: 'Stockholm', region: 'Europe' },
  SYR: { capital: 'Damascus', region: 'Asia' },
  THA: { capital: 'Bangkok', region: 'Asia' },
  TJK: { capital: 'Dushanbe', region: 'Asia' },
  TKM: { capital: 'Ashgabat', region: 'Asia' },
  TLS: { capital: 'Dili', region: 'Asia' },
  TON: { capital: "Nuku'alofa", region: 'Oceania' },
  TTO: { capital: 'Port of Spain', region: 'Americas' },
  TUR: { capital: 'Ankara', region: 'Asia' },
  TUV: { capital: 'Funafuti', region: 'Oceania' },
  UKR: { capital: 'Kyiv', region: 'Europe' },
  URY: { capital: 'Montevideo', region: 'Americas' },
  USA: { capital: 'Washington, D.C.', region: 'Americas' },
  UZB: { capital: 'Tashkent', region: 'Asia' },
  VAT: { capital: 'Vatican City', region: 'Europe' },
  VCT: { capital: 'Kingstown', region: 'Americas' },
  VEN: { capital: 'Caracas', region: 'Americas' },
  VNM: { capital: 'Hanoi', region: 'Asia' },
  VUT: { capital: 'Port Vila', region: 'Oceania' },
  WSM: { capital: 'Apia', region: 'Oceania' },
  YEM: { capital: "Sana'a", region: 'Asia' }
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
