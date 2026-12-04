-- Source schema for the application database, user accounts, and auth attempts.
CREATE DATABASE IF NOT EXISTS atlas 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

USE atlas;

-- Creating the Users Table
CREATE TABLE IF NOT EXISTS users(
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Creating the Authentication Attempts Table
CREATE TABLE IF NOT EXISTS auth_attempts (
    bucket CHAR(64) NOT NULL PRIMARY KEY,
    attempts INT UNSIGNED NOT NULL DEFAULT 0,
    window_start DATETIME NOT NULL
) ENGINE=InnoDB;