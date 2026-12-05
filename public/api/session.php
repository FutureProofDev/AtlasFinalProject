<?php
// Tells the browser which user is logged in, plus the CSRF token.

require_once __DIR__ . '/../../includes/api.php';

require_method(array('GET'));

json_response(array('user' => current_user(), 'csrf' => $_SESSION['csrf']));
