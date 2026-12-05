<?php
// Creates a new account and logs the user in

// Loading the shared API helpers and login-attempt limiter
require_once __DIR__ . '/../../includes/api.php';
require_once __DIR__ . '/../../includes/rate_limit.php';

require_method(array('POST'));
check_attempts('register');

// Prevents a use from creating a new account if they are logged in
if (current_user()){
    json_response(array('error' => 'Log out before creating a new account.'), 409);
}

// Reads the data sent by the form
$body = json_body();
$name = trim(string_field($body, 'name'));
$email = strtolower(trim(string_field($body, 'email')));
$password = string_field($body, 'password');
$confirmation = string_field($body, 'confirmation');

// Verification of user input
if ($name === '' || strlen($name) > 80) {
    json_response(array('error' => 'Enter a name of at most 80 characters.'), 422);
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 254){
    json_response(array('error' => 'Enter a valid email address.'), 422);
}
if (strlen($password) < 8  || strlen($password) > 72){
    json_response(array('error' => 'Use a password between 8 and 72 characters.'), 422);
}
if ($password !== $confirmation){
    json_response(array('error' => 'The passwords do not match.'), 422);
}

$db = database();

// Checking whether the email is already registered
$query = $db -> prepare('SELECT id FROM users WHERE email = ?');
$query -> execute(array($email));
if ($query->fetch()){
    json_response(array('error' => 'This email has already been registered. Please log in instead.'), 409);
}

// Saves the hash of the user and leaves out the password itself
$query = $db -> prepare('INSERT INTO users (name, email, password_hash) VALUES (?,?,?)');
$query -> execute(array($name, $email, password_hash($password, PASSWORD_DEFAULT)));

// Logs them in right after letting them create a new account
$user = authenticate_user(
    array('id' => $db->lastInsertId(),
         'name' => $name,
        'email' => $email
    )
);

json_response(array('user' => $user, 'csrf' => $_SESSION['csrf']), 201);
