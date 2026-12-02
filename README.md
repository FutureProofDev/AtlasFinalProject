# Atlas & Lore

Atlas & Lore is a PHP web-app prototype for exploring places through history, mythology, and destination stories. The project includes a styled homepage, shared navigation, country-search UI, country and image data, and early authentication and saved-item API scaffolding.

## Current status

- The homepage is available at `/`. The globe is still a visual placeholder; it is not interactive.
- The homepage includes country-search UI and story cards, but the search JavaScript is unfinished. Country detail pages are not implemented yet, so the story links do not lead to working pages.
- `public/collection.php` and `public/api/saved.php` are empty placeholders.
- Login, registration, logout, and session API scripts are present but are unfinished and should not be treated as a working authentication flow.
- `public/data/countries.json` contains a small country list. Editorial JSON files are empty, and image-credit fields still need real attribution before release.
- There is no configured test suite, dependency manager, or front-end build process.

## Technology

- PHP 8.1 or later for the server-rendered pages and API helpers.
- HTML, CSS, and browser JavaScript; no Node.js install or build step is currently needed.
- MySQL with PDO is planned for account and saved-item persistence. The homepage itself does not require a database.

## Run locally

Install Git and PHP 8.1+, then start PHP's built-in development server from the repository root:

```sh
git clone https://github.com/FutureProofDev/AtlasFinalProject.git
cd AtlasFinalProject
php -S localhost:8000 -t public
```

Open [http://localhost:8000/](http://localhost:8000/). This server is for local development, not production hosting.

### Optional database setup

The database scripts are MySQL DDL, not an automated migration process. Run `database/users.sql` first, followed by `database/saved_items.sql`. The PHP database helper expects a root-level `config.php` that returns an array with `host`, `port`, `database`, `username`, and `password` keys. This file is ignored by Git; do not commit database credentials. Database-backed endpoints are incomplete and are not ready for application use.

## Routes

| URL | Status |
| --- | --- |
| `/` | Homepage prototype |
| `/collection.php` | Empty placeholder |
| `/country.php?code=GHA` | Not implemented; linked from homepage |
| `/api/login.php` | Unfinished authentication endpoint |
| `/api/register.php` | Unfinished authentication endpoint |
| `/api/logout.php` | Unfinished authentication endpoint |
| `/api/session.php` | Unfinished session endpoint |
| `/api/saved.php` | Empty placeholder |

## Project layout

```text
AtlasFinalProject/
├── database/
│   ├── users.sql                  # Database, users, and auth_attempts tables
│   └── saved_items.sql            # Saved-items table
├── docs/                           # Reserved for documentation
├── includes/
│   ├── api.php                    # JSON response and request helpers
│   ├── auth.php                   # Session authentication helpers
│   ├── bootstrap.php              # Session and CSRF initialization
│   ├── content.php                # Country and saved-item lookup helpers
│   ├── database.php               # PDO connection helper
│   ├── footer.php                 # Shared footer and script loading
│   └── header.php                 # Shared page head and navigation
├── public/                         # Web server document root
│   ├── api/                       # Authentication and saved-item endpoints
│   ├── assets/images/             # Destination imagery
│   ├── css/                       # Shared, homepage, country, and placeholder styles
│   ├── data/                      # Country list, image metadata, editorial data
│   ├── js/                        # Navigation, homepage, and placeholder modules
│   ├── collection.php             # Collection-page placeholder
│   └── index.php                  # Homepage
└── tests/                          # Test directory placeholder
```

## Tests

No test runner or automated tests are configured yet. PHP files can be syntax-checked individually during development, for example:

```sh
php -l public/index.php
```

## Team

- Vladimir Noel Aduama
- Natalie Rose Andzie-Mensah
- Desmond Barimah
- Nii Sowah Kwabla Sowah
- Kukuwa Amoah

### Commit contribution estimate


| Group member | Contribution credits | Share |
| --- | ---: | ---: |
| Vladimir Noel Aduama | 0 | 0.00% |
| Natalie Rose Andzie-Mensah | 6 | 13.33% |
| Desmond Barimah | 6 | 13.33% |
| Nii Sowah Kwabla Sowah | 18 | 40.00% |
| Kukuwa Amoah | 15 | 33.33% |
| **Total** | **45** | **100.00%** |

These percentages describe only the contribution credits attributed to those team members in the repository history, including the stated alias grouping and lump-commit adjustment. They are not a measure of time, effort, design or other work, and do not account for contributions recorded under other identities.

## Contributing

1. Create a branch for your change.
2. Keep changes focused and add tests when relevant as test infrastructure is introduced.
3. Review `git status` and your diff before committing.
4. Open a pull request with a concise summary and relevant validation details.

Update this README when setup requirements, routes, application behavior, or test commands change.
