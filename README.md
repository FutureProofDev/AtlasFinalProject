# Atlas & Lore

Atlas & Lore is a PHP web-app prototype for exploring places through history, mythology, and destination stories. It includes an interactive globe, searchable country data, editorial content for selected countries, account pages and authentication APIs, and saved-item persistence scaffolding.

## Current status

- The homepage is available at `/`. Its globe supports rotation, zoom, country selection, and keyboard interaction; the country search supports matching and keyboard navigation.
- Country detail pages are implemented at `/country.php?code=XXX`, including editorial sections, recommended sites, pictures, Lumi facts, and saved-item controls.
- Login, registration, logout, session, and saved-item API endpoints are implemented. Saved items require the MySQL setup described in [SETUP.md](SETUP.md).
- The account collection page lists saved countries and sites and allows them to be removed.
- Editorial JSON files provide content for selected countries. Image attributions and source links should be checked before release.
- There is no package-manager dependency or front-end build process. Python standard-library scripts provide data and integration checks.

## Technology

- PHP 8.1 or later for the server-rendered pages and API helpers.
- HTML, CSS, and browser JavaScript; no Node.js install or build step is currently needed.
- MySQL with PDO is used for accounts and saved-item persistence. The homepage and country search can be explored without configuring the database.

## Run locally

Install Git and PHP 8.1+, then start PHP's built-in development server from the repository root:

```sh
git clone https://github.com/FutureProofDev/AtlasFinalProject.git
cd AtlasFinalProject
php -S localhost:8000 -t public
```

Open [http://localhost:8000/](http://localhost:8000/). This server is for local development, not production hosting.

### Optional database setup

Follow [SETUP.md](SETUP.md) to create the MySQL database, configure a restricted database user, and make a private `config.php`. Import `database/schema.sql` for the combined schema; `database/users.sql` and `database/saved_items.sql` are the individual table source files. `config.php` is ignored by Git and must not be committed.

## Routes

| URL | Status |
| --- | --- |
| `/` | Interactive globe, country search, and story cards |
| `/login.php` | Login form |
| `/register.php` | Account registration form |
| `/collection.php` | Logged-in saved-items and collection page |
| `/country.php?code=GHA` | Country detail page |
| `/api/login.php` | Login endpoint (POST) |
| `/api/register.php` | Registration endpoint (POST) |
| `/api/logout.php` | Logout endpoint (POST; requires CSRF token) |
| `/api/session.php` | Current session endpoint (GET) |
| `/api/saved.php` | Saved-items endpoint (GET, POST, DELETE; requires login) |

## Project layout

```text
AtlasFinalProject/
├── database/
│   ├── schema.sql                 # Combined database and table schema
│   ├── users.sql                  # User and authentication-attempt tables
│   └── saved_items.sql            # Saved-items table
├── docs/
│   └── globe-notes.md             # Globe integration notes
├── includes/
│   ├── api.php                    # JSON response and request helpers
│   ├── auth.php                   # Session authentication helpers
│   ├── bootstrap.php              # Session and CSRF initialization
│   ├── content.php                # Country data and saved-item lookup
│   ├── database.php               # PDO connection helper
│   ├── footer.php                 # Shared footer and script loading
│   ├── header.php                 # Shared page head and navigation
│   └── rate_limit.php             # Session-based login and registration limits
├── public/                         # Web server document root
│   ├── api/                       # Authentication and saved-item endpoints
│   ├── assets/images/             # Destination imagery
│   ├── css/                       # Shared and page-specific styles
│   ├── data/                      # Country, boundary, image, and editorial data
│   ├── js/                        # Globe, search, authentication, and collection scripts
│   ├── collection.php             # Saved-items collection page
│   ├── country.php                # Reusable country detail page
│   └── index.php                  # Homepage
├── config.php                     # Private, Git-ignored database config
└── tests/                          # Python validation and integration scripts
```

## Tests

Run the standard-library checks from the project root:

```sh
python tests/validate_editorial.py
python tests/validate_country_media.py
python tests/integration.py --skip-db
php -l public/index.php
```

The country media check verifies three separately attributed landmark photos
in the gallery for each African country covered by the project.

Database-backed account checks require a running PHP server and local MySQL setup:

```sh
python tests/integration.py
```

## Team

- Vladimir Noel Aduama
- Natalie Rose Andzie-Mensah
- Desmond Barimah
- Nii Sowah Kwabla Sowah
- Kukuwa Amoah

### Commit contribution estimate

The table counts non-merge commits reachable from the current `main` branch and groups `dbbarimah` with Desmond Barimah and `FutureProofDev` with Vladimir Noel Aduama. Merge commits are excluded, and identity credits do not include uncommitted, other-identity, or non-code contributions.

| Group member | Contribution credits | Share |
| --- | ---: | ---: |
| Vladimir Noel Aduama | 9 | 9.38% |
| Natalie Rose Andzie-Mensah | 32 | 33.33% |
| Desmond Barimah | 14 | 14.58% |
| Nii Sowah Kwabla Sowah | 38 | 39.58% |
| Kukuwa Amoah | 3 | 3.13% |
| **Total** | **96** | **100.00%** |

These percentages describe only contribution credits attributed through the stated Git identities. They are not a measure of time, effort, design, testing, documentation, or other work.

## Contributing

1. Create a branch for your change.
2. Keep changes focused, add tests when relevant, and use concise file- or section-level comments to explain non-obvious responsibilities.
3. Review `git status` and your diff before committing.
4. Open a pull request with a concise summary and relevant validation details.

Update this README when setup requirements, routes, application behavior, or test commands change.
