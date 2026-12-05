<?php
// Shared JSON API setup, request validation, and response helpers.
require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/database.php';

//tell the browser that the API  responses contain JSON data, and that the data is encoded in UTF-8.
//This ensures that the browser interprets the response correctly and displays any non-ASCII characters properly.
header('Content-Type: application/json; charset=utf-8');

//handles uncaught exceptions from endpoints that include this file. 
//It logs the error and sends a generic error message to the client, without exposing sensitive details.
set_exception_handler(function (Throwable $error): void {
    error_log((string)$error);
    json_response(['error' => 'The server could not complete this request. Check the database setup and server log.'], 500);
});


//sends a json response to the client with the given body and status code, then terminates the script.
//never return type indicates that this function will not return to the caller, as it will exit the script after sending the response.
function json_response(array $body, int $status = 200): never {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}


//rejects requests that do not use one of the allowed HTTP methods,
//and sends a 405 Method Not Allowed response with an Allow header indicating the allowed methods.
function require_method(array $methods): void {
    if (!in_array($_SERVER['REQUEST_METHOD'], $methods, true)) {
        header('Allow: ' . implode(', ', $methods));
        json_response(['error' => 'Method not allowed.'], 405);
    }
}

//reads and validates a JSON request body, returning it as an associative array.
function json_body(): array {
    //requests must have a Content-Type header of application/json, otherwise a 415 Unsupported Media Type response is sent.
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
        json_response(['error' => 'Send an application/json request.'], 415);
    }

    //read at most 8192 bytes from the request body, and reject requests that are too large with a 413 Payload Too Large response.
    $raw = file_get_contents('php://input', false, null, 0, 8193);
    if ($raw === false || strlen($raw) > 8192) json_response(['error' => 'Request is too large.'], 413);
    try { $body = json_decode($raw, true, 32, JSON_THROW_ON_ERROR); }
    catch (JsonException $error) { json_response(['error' => 'Invalid JSON.'], 400); }
    
    //rejects scalar values, arrays, and null, and sends a 400 Bad Request response if the body is not a JSON object.
    if (!is_array($body)) json_response(['error' => 'Expected a JSON object.'], 400);
    return $body;
}

//returns a requested field from a JSON request body as a string, 
//or an empty string if the field is missing or not a string.
function string_field(array $body, string $key): string {
    return isset($body[$key]) && is_string($body[$key]) ? $body[$key] : '';
}
