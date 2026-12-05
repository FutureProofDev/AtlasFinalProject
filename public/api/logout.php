<?php
// Ends the session. Must be a POST with the CSRF token.

require_once __DIR__ . '/../../includes/api.php';

require_method(array('POST'));
require_csrf();

$_SESSION = array();
setcookie(session_name(), '', time() - 2592000, '/');
session_destroy();

json_response(array('message' => 'Logged out.'));
