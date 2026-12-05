# Setup Guide

How to run Atlas & Lore on your own computer. Follow the steps in order.

## What you need

- **PHP 8.1 or newer** (`php -v` to check)
- **MySQL or MariaDB.** On Windows, XAMPP includes one
- **Git**

## 1. Get the code

```
git clone <repository-url>
cd AtlasFinalProject
```

## 2. Switch on PHP's MySQL driver

PHP can only talk to MySQL if the `pdo_mysql` extension is on.

```
php -m | findstr /i pdo_mysql        (Windows)
php -m | grep -i pdo_mysql           (Mac / Linux)
```

If nothing prints:

1. Run `php --ini` and note the "Loaded Configuration File". If it says `(none)`, copy `php.ini-development` to `php.ini` in your PHP folder.
2. Open `php.ini`. Make sure `extension_dir = "ext"` has no `;` at the start.
3. Find `;extension=pdo_mysql` and delete the `;`.
4. Save, then run the check again.

## 3. Start the database

Start **MySQL** in the XAMPP Control Panel (or start your own MySQL service).

Only one database can use port 3306 at a time. If you have another MySQL or
MariaDB installed, stop it first (see Troubleshooting).

## 4. Create the database and tables

Import the combined schema. In phpMyAdmin: **Import** tab, choose
`database/schema.sql`, click **Import**. Or from a terminal:

```
mysql -u root < database/schema.sql
```

You should now have a database called `atlas` with three tables:
`users`, `auth_attempts` and `saved_items`.

`users.sql` and `saved_items.sql` are each owner's source copy.
`schema.sql` is the file everyone imports.

## 5. Create a limited database user

The website should not connect as `root`. Run this in phpMyAdmin's SQL tab
(choose your own password, letters and digits only):

```sql
CREATE USER 'atlas_app'@'localhost' IDENTIFIED BY 'YourPasswordHere';
GRANT SELECT, INSERT, UPDATE, DELETE ON atlas.* TO 'atlas_app'@'localhost';
FLUSH PRIVILEGES;
```

## 6. Create your private config

Copy `config.example.php` to `config.php` in the project root (next to
`README.md`), or create it with this content:

```php
<?php
return [
    'host'     => 'localhost',
    'port'     => 3306,
    'database' => 'atlas',
    'username' => 'atlas_app',
    'password' => 'YourPasswordHere',
];
```

`config.php` holds your password. It is listed in `.gitignore` and must
**never** be committed. Run `git status` and check it does not appear.

## 7. Run the site

```
php -S localhost:8000 -t public
```

Open <http://localhost:8000>. Stop the server with Ctrl + C. **Restart it
after changing `php.ini`**, because PHP only reads that file at startup.

## 8. Check it works

1. The homepage shows the globe and the search box.
2. Register at `/register.php`. You should land on the homepage with your name in the header.
3. Click **Log out**. The header should return to "Log in / Sign up".

## Troubleshooting

| Symptom | Cause and fix |
| --- | --- |
| `could not find driver` | `pdo_mysql` is off (step 2), or you did not restart the PHP server |
| `Access denied for user 'atlas_app'` | The password in `config.php` does not match the one from step 5. Reset it with `ALTER USER 'atlas_app'@'localhost' IDENTIFIED BY '...';` |
| `Unknown database 'atlas'` | The schema import (step 4) did not finish |
| `Database configuration is missing` | `config.php` is missing or in the wrong folder |
| Red "The server could not complete this request" | A database error is hidden on purpose. Read the terminal where `php -S` is running |
| phpMyAdmin says `auth_gssapi_client` or `Access denied for user 'pma'` | A second database is using port 3306. Run `netstat -ano \| findstr :3306`. If two process IDs are listening, stop the other service (admin Command Prompt: `net stop <ServiceName>`) |
| Page loads but has no styling | A stylesheet is not loading. Press F12, open the Network tab and look for a 404 |
| A shared variable "does nothing" | PHP's `??` hides typos such as `$etraCss`. Check variable spelling first |
| Log out does nothing | Check the Network tab for `logout.php`. A 403 means the CSRF token did not match. View Page Source and look at the `csrf-token` meta tag |

## Rules for everyone

- Never commit `config.php`, passwords or `.env` files.
- Do not put `declare(strict_types=1);` in files that are `required` (anything in `includes/`).
- Wrap any dynamic text printed in HTML in `e()` (PHP) or use `textContent` (JavaScript), never `innerHTML`.
- Each file has one owner (see `WHO_WORKS_ON_WHAT.txt`). Talk to them before editing it.
