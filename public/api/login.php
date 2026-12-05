<?php
// Authenticates a POST request and starts a session for a valid account.

// Loading the shared API helpers and login-attempt limiter
require_once __DIR__ . '/../../includes/api.php';
require_once __DIR__ . '/../../includes/rate_limit.php';

require_method(array('POST'));
check_attempts('login');

if (current_user()) {
    json_response(array('error' => 'You are already logged in.'), 409);
}

$body     = json_body();
$email    = strtolower(trim(string_field($body, 'email')));
$password = string_field($body, 'password');

if( $email === '' || $password === ''){
    json_response(array('error' => 'Enter your email and password.'), 422);
}


// Verification of the users credentials with data stored in the database
$db = database();
$query = $db->prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?');
$query->execute(array($email));
$row = $query->fetch();

if (!$row || !password_verify($password, $row['password_hash'])) {
    json_response(array('error' => 'Email or password is incorrect.'), 401);
}

$user = authenticate_user($row);

json_response(array('user' => $user, 'csrf' => $_SESSION['csrf']));
