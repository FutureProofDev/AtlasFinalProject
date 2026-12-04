-- Source schema for saved countries and sites associated with user accounts.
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