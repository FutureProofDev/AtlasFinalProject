<?php
// Loads local country/editorial data and resolves valid keys for saved items.
function content_json(string $relative): array {
    $path = dirname(__DIR__) . '/public/data/' . $relative;
    return json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
}

//converts a saved item key into a record with country, type, and name
function resolve_saved_item(string $key): ?array {
    $records = content_json('countries.json');

    //accept keys of the form "country:XXX" where XXX is a 3-letter country code, and return the corresponding country record with its name.
    if (preg_match('/^country:([A-Z]{3})$/D', $key, $match)) {
        foreach ($records as $record) {
            $code = $record['code'] ?? $record['cca3'] ?? '';
                
            //a country record may have a 'name' field that is either a string or an object with a 'common' field. This code handles both cases.
                $name = is_array($record['name'] ?? null)
                    ? ($record['name']['common'] ?? '')
                    : ($record['name'] ?? '');

                if ($code === $match[1] && $name !== '') {
                    return [
                        'key' => $key,
                        'country' => $match[1],
                        'type' => 'Country',
                        'name' => $name
                    ];
}
        }
    }

    //site keys allow lowercase letters, digits, and hyphens
    if (preg_match('/^site:[a-z0-9-]{1,80}$/D', $key)) {
        foreach (content_json('editorial/index.json') as $code) {
            //validate the code before using it to load a file. It should be a 3-letter uppercase country code.
            if (!preg_match('/^[A-Z]{3}$/D', $code)) continue;
            
            //every indexed coutry has a corresponding JSON file
            //if its sites field is missing, use an empty array to avoid errors. The ?? operator provides a default value if the 'sites' key is not present.
            foreach (content_json('editorial/' . $code . '.json')['sites'] ?? [] as $site) {
                if ($key === 'site:' . $site['id']) {
                    return ['key' => $key, 'country' => $code, 'type' => 'Site', 'name' => $site['name']];
                }
            }
        }
    }

    //the function returns null if the key does not match any known country or site, indicating that the key is invalid or unrecognized. 
    return null;
}
