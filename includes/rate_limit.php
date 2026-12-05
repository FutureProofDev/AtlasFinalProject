<?php
// Applies a per-session limit of 10 login or registration attempts per 15 minutes.

function check_attempts($action){
    $key = 'attempts_' . $action;
    $now = time();

    // Start counting, or start again once 15 minutes have passed
    if (!isset($_SESSION[$key]) || $now - $_SESSION[$key]['start'] > 15 * 60){
        $_SESSION[$key] = array('count' => 0, 'start' => $now);
    }

    $_SESSION[$key]['count']++;

    if ($_SESSION[$key]['count'] > 10){
        json_response(array('error' => 'Too many attempts. Try again in 15 minutes.'), 429);
    }
}
