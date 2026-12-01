<?php
// Login helpers
// Uses bootstrap.php (for the session) and api.php (for json_responses)

// Returns credentials of the logged in user
function current_user(){
    if (isset($_SESSION['user'])){
        return $_SESSION['user'];
    }
    return null;
}

// Stops with a 401 error unless a user is currently logged in
function require_user(){
    $user = current_user();
    if(!$user){
        json_response(array('error' => 'Please log in to access your saved places'), 401);
    }
    return $user;
}

// Stops with a 403 error unless the request carries the right CSRF token
function require_csrf(){
    $token = ' ';
    if (isset($_SERVER['HTTPS_X_XSRF_TOKEN'])){
        $token = $_SERVER['HTTPS_X_XSRF_TOKEN'];
    }
    if (!hash_equals($_SESSION['csrf'], $token)){
        json_response(array('error' => 'Your security token has expired. Reload the page and try again,', 403));
    }
}

// Calls this function after a correct password is entered
function authenticate_user($row){
    session_regenerate_id(true);
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    $_SESSION['user'] = array(
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'email' => $row['email']
    );
    return $_SESSION['user'];
}