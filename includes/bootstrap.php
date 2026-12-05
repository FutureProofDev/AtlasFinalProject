<?php
// Initializes session state and its CSRF token before loading authentication helpers.

ini_set('session.use_only_cookies', 1);
session_start();

if (!isset($_SESSION['initiated'])){
    session_regenerate_id();
    $_SESSION['initiated'] = 1;
}

if (!isset($_SESSION['csrf'])){
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

require_once __DIR__ . '/auth.php';

// Allows user text to print safely inside HTML
function escape($text){
    return htmlspecialchars($text, ENT_QUOTES, 'UTF-8');
}
