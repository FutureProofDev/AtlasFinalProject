<?php
// Lists, adds, or removes the signed-in user's saved countries and sites.
require_once dirname(__DIR__, 2) . '/includes/api.php';
require_once dirname(__DIR__, 2) . '/includes/content.php';
require_method(['GET', 'POST', 'DELETE']);
$user = require_user();
$method = $_SERVER['REQUEST_METHOD'];
if ($method !== 'GET') require_csrf();
$db = database();
if ($method !== 'GET') {
    $body = json_body();
    $key = string_field($body, 'key');
    if ($method === 'POST') {
        $item = resolve_saved_item($key);
        if (!$item) json_response(['error' => 'That country or site is not in the content dataset.'], 422);
        $query = $db->prepare('INSERT INTO saved_items (user_id, item_key, country_code, item_type, title)
            VALUES (?, ?, ?, ?, ?) ON DUPLICATE KEY UPDATE title = VALUES(title)');
        $query->execute([$user['id'], $item['key'], $item['country'], $item['type'], $item['name']]);
    } else {
        if ($key === '' || strlen($key) > 90) json_response(['error' => 'Invalid saved item key.'], 422);
        $query = $db->prepare('DELETE FROM saved_items WHERE user_id = ? AND item_key = ?');
        $query->execute([$user['id'], $key]);
    }
}
$query = $db->prepare('SELECT item_key AS `key`, country_code AS country,
    item_type AS type, title AS name FROM saved_items WHERE user_id = ? ORDER BY id DESC');
$query->execute([$user['id']]);
json_response(['items' => $query->fetchAll()]);
