<?php
// Provides a reusable PDO connection using the private root-level database config.
function database(): PDO {

    //static presrrves the connection between calls to this function
    static $connection;
    if ($connection instanceof PDO) return $connection;
    
    //config.php is not in the web root, so it cannot be accessed directly by a visitor. 
    //It is required here to provide the database connection details.
    $path = dirname(__DIR__) . '/config.php';
    if (!is_file($path)) throw new RuntimeException('Database configuration is missing.');
    
    //the config file returns an array of database connection details
    $config = require $path;

    
    $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4',
        $config['host'], $config['port'], $config['database']);
    $connection = new PDO($dsn, $config['username'], $config['password'], [
        //database failures should throw exceptions so that they can be handled by the application
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,

        //fetched rows use column names as array keys
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,

        //use MySQL's native prepared statements instead of emulated ones for better security and performance
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);
    return $connection;
}
