# Atlas & Lore

Atlas & Lore is a PHP web-app prototype about exploring the world's history, mythology, and destinations. The longer-term concept is an interactive globe and a collection of saved countries and historic or cultural sites. The repository currently provides a static homepage preview and early shared styles and PHP helpers; it is not yet a complete or production-ready application.

## What works today

- The homepage at `/` renders the Atlas & Lore brand, shared header and footer, and a globe-style visual preview.
- Shared page templates and a common stylesheet are present.
- MySQL schema scripts describe user, authentication-attempt, and saved-item tables.

## In progress / not implemented

- The homepage call to action is a placeholder; there is no interactive globe or destination browsing yet.
- `public/collection.php` and `public/api/saved.php` are empty placeholders.
- The JavaScript modules, collection and Lumi stylesheets, and JSON data files are empty placeholders. No country or editorial content is currently populated.
- The PHP API and database helpers are not connected to a working application flow. Database configuration and a complete API bootstrap are not provided.
- No automated tests, test runner, dependency manager, or front-end build process is configured.

## Technology

- **PHP 8.1+** for server-rendered pages and PHP helpers. The `never` return type used by the API helper requires PHP 8.1 or later.
- **HTML and CSS** for the page structure and visual design. `public/css/shared.css` defines monochrome design tokens, typography and spacing scales, layout helpers, buttons, cards, fields, header/footer styles, and focus/skip-link/reduced-motion helpers.
- **JavaScript** modules are planned under `public/js/`, but are currently empty.
- **MySQL and PDO** are intended for persistence. The current homepage does not use a database.
- The shared header loads Instrument Serif, Inter, and IBM Plex Mono from Google Fonts, with local/system fallbacks in the stylesheet.

There is no Composer or npm install step for the current homepage.

## Run locally

### Requirements

- Git
- PHP 8.1 or later

Clone the repository and start PHP's built-in development server from the repository root:

```sh
git clone https://github.com/FutureProofDev/AtlasFinalProject.git
cd AtlasFinalProject
php -S localhost:8000 -t public
```

Open [http://localhost:8000/](http://localhost:8000/) in a browser. The server command is for local development, not production hosting.

### Routes

| URL | Status |
| --- | --- |
| `/` | Homepage preview |
| `/collection.php` | Not implemented |
| `/api/saved.php` | Not implemented |

## Project layout

```text
AtlasFinalProject/
├── database/
│   ├── users.sql                 # Creates the atlas database, users, and auth_attempts tables
│   └── saved_items.sql           # Saved items table; references users.id
├── docs/                          # Reserved for documentation
├── includes/
│   ├── api.php                   # JSON response, request-method, and JSON-body helpers
│   ├── content.php               # Country/site lookup helpers
│   ├── database.php              # PDO connection helper
│   ├── footer.php                # Shared page footer and closing markup
│   └── header.php                # Shared document head, navigation, and opening markup
├── public/                        # Web server document root
│   ├── api/saved.php             # Empty saved-items endpoint placeholder
│   ├── assets/images/            # Reserved for image assets
│   ├── collection.php            # Empty collection page placeholder
│   ├── css/
│   │   ├── shared.css            # Shared design system and global styles
│   │   ├── collection.css        # Empty placeholder
│   │   └── lumi.css              # Empty placeholder
│   ├── data/
│   │   ├── countries.json        # Empty placeholder
│   │   ├── COUNTRIES-LICENSE.txt # Empty placeholder
│   │   └── editorial/            # Empty index and country-entry placeholders
│   ├── index.php                 # Homepage preview
│   └── js/                       # Empty api, collection, Lumi, and storage modules
├── tests/                         # Reserved for tests
└── README.md
```

`.gitkeep` files preserve otherwise-empty directories in Git; they are not application code.

## Database notes

The scripts in `database/` are MySQL DDL, not an automated migration or setup process:

- `users.sql` creates the `atlas` database, a `users` table, and an `auth_attempts` table.
- `saved_items.sql` creates `saved_items`, with a foreign key to `users.id` and a unique constraint preventing duplicate saved items per user.

The homepage can be run without MySQL. The PHP connection helper looks for a root-level `config.php`, which is intentionally excluded from Git; no sample credentials or working database configuration are supplied. Do not commit credentials or secrets.

## Tests and validation

There is currently no test suite or configured test command. The `tests/` directory is a placeholder. Run PHP's syntax check on a changed PHP file during development, for example:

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

The table below uses non-merge commits reachable from `main` at the time this README was updated. Kukuwa's single lump commit is credited as 15 underlying contributions, as reported by the team; this adjustment is included in the total and percentages. All other entries count recorded non-merge commits. Merge commits are excluded, and attribution is based on the author names recorded in Git.

| Group member | Contribution credits | Share |
| --- | ---: | ---: |
| Vladimir Noel Aduama | 0 | 0.00% |
| Natalie Rose Andzie-Mensah | 6 | 19.35% |
| Desmond Barimah | 1 | 3.23% |
| Nii Sowah Kwabla Sowah | 9 | 29.03% |
| Kukuwa Amoah | 15 | 48.39% |
| **Total** | **31** | **100.00%** |

These percentages describe only the contribution credits attributed to those names in the repository history, including the stated lump-commit adjustment. They are not a measure of time, effort, design or other work, and do not account for contributions recorded under other identities.

## Contributing

1. Create a branch for your change.
2. Keep changes focused and add tests when relevant as test infrastructure is introduced.
3. Review `git status` and your diff before committing.
4. Open a pull request with a concise summary and relevant validation details.

Update this README when setup requirements, routes, application behavior, or test commands change.
