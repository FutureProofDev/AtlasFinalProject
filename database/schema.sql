-- Combined MySQL schema for a fresh Atlas & Lore database setup.
CREATE DATABASE IF NOT EXISTS atlas
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE atlas;

-- 1. users (Desmond) 
CREATE TABLE IF NOT EXISTS users (
    id            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(200)    NOT NULL,
    email         VARCHAR(254)    NOT NULL UNIQUE,
    password_hash VARCHAR(255)    NOT NULL,
    created_at    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. auth_attempts (Desmond): slows down password guessing 
CREATE TABLE IF NOT EXISTS auth_attempts (
    bucket       CHAR(64)     NOT NULL PRIMARY KEY,
    attempts     INT UNSIGNED NOT NULL DEFAULT 0,
    window_start DATETIME     NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
--
-- 3. saved_items (Natalie): what each user has saved 
-- Columns match public/api/saved.php.
CREATE TABLE IF NOT EXISTS saved_items (
    id           BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT UNSIGNED NOT NULL,
    item_key     VARCHAR(90)     NOT NULL,              -- 'country:GHA' or 'site:cape-coast-castle'
    country_code CHAR(3)         NOT NULL,
    item_type    ENUM('Country', 'Site') NOT NULL,
    title        VARCHAR(200)    NOT NULL,
    created_at   TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY user_item (user_id, item_key),
    CONSTRAINT saved_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Development only: if you imported an OLDER saved_items table, run this
-- line once (it deletes saved data!), then import again.
-- DROP TABLE IF EXISTS saved_items;