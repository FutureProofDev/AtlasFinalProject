<?php
// Ends the session. Must be a POST with the CSRF token.

// Loading the shared API helpers and login-attempt limiter
require_once __DIR__ . '/../../includes/api.php';

require_method(array('POST'));
require_csrf();

// Logging out the user completely (empties the session as well)
$_SESSION = array();
setcookie(session_name(), '', time() - 2592000, '/');
session_destroy();

json_response(array('message' => 'Logged out.'));
