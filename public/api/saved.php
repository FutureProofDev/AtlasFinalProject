<?php
// Lists, adds, or removes the signed-in user's saved countries and sites.
require_once dirname(__DIR__, 2) . '/includes/api.php';
require_once dirname(__DIR__, 2) . '/includes/content.php';
require_method(['GET', 'POST', 'DELETE']);

//identifies the signed-in user and ensures that they are authenticated. 
//If the user is not authenticated, the require_user() function will terminate the request and return an error response.
$user = require_user();
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET') require_csrf();
$db = database();
//require a valid CSRF token for requests that modify data (POST and DELETE), to protect against cross-site request forgery attacks.
if ($method !== 'GET') {
    $body = json_body();
    $key = string_field($body, 'key');
    if ($method === 'POST') {
        //look up the real item details instead of trusting a submitted title
        $item = resolve_saved_item($key);
        if (!$item) json_response(['error' => 'That country or site is not in the content dataset.'], 422);

        //placeholders keep submitted titles from being stored in the database, which could be used to inject malicious content or spam.
        //a unique constraint on the combination of user_id and item_key ensures that each user can only save a specific country or site once, preventing duplicate entries.
        //an existing item has its stored title refreshed
        $query = $db->prepare('INSERT INTO saved_items (user_id, item_key, country_code, item_type, title)
            VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE title = VALUES(title)');
        $query->execute([$user['id'], $item['key'], $item['country'], $item['type'], $item['name']]);
    } else {
        //this branch handles DELETE requests, which remove a saved item from the user's list. It validates the key and executes a DELETE query to remove the item from the database.
        if ($key === '' || strlen($key) > 90) json_response(['error' => 'Invalid saved item key.'], 422);
        
        //both conditions are required so users can remove only their own items
        $query = $db->prepare('DELETE FROM saved_items WHERE user_id = ? AND item_key = ?');
        $query->execute([$user['id'], $key]);
    }
}

//return the current collection after reading, adding or removing
//SQL aliases match the property na,es expected by the JavaScript modules
$query = $db->prepare('SELECT item_key AS `key`, country_code AS country,
    item_type AS type, title AS name FROM saved_items WHERE user_id = ? ORDER BY id DESC');
$query->execute([$user['id']]);
json_response(['items' => $query->fetchAll()]);
