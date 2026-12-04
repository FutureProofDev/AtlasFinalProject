# Verification Checklist

Run through this before every demo or submission. Tick each box only after
you have seen the result yourself.

Verified by: ____________   Date: ____________   Commit: ____________

## Setup

- [ ] `php -S localhost:8000 -t public` starts with no errors
- [ ] XAMPP MySQL is the only program on port 3306 (`netstat -ano | findstr :3306`)
- [ ] `config.php` exists locally and does **not** appear in `git status`

## Homepage and globe

- [ ] The real globe appears (the grey placeholder fades out)
- [ ] Drag rotates it, and it drifts slightly after release
- [ ] Scroll zooms when the pointer is over the globe; at default zoom, scrolling moves the page
- [ ] Hovering a country shows a name tooltip
- [ ] Clicking a country opens `/country.php?code=XXX` with the right code
- [ ] On a wide window the headline is left and the globe is right, with no overlap
- [ ] Below 900px wide, the headline stacks above the globe

## Search

- [ ] `gh` lists Ghana first
- [ ] `cote` finds Côte d'Ivoire (accents ignored)
- [ ] `xyz` shows "No countries match"
- [ ] Arrow keys move through results, and the globe turns to the highlighted country
- [ ] Enter opens the highlighted country
- [ ] Escape and clicking outside close the list

## Accounts

- [ ] Register a new account, land on the homepage with your name in the header
- [ ] In phpMyAdmin, `users.password_hash` starts with `$2y$` (not the real password)
- [ ] Registering the same email again shows an error
- [ ] A wrong password shows "Email or password is incorrect."
- [ ] Your name stays in the header across pages
- [ ] Log out returns the header to "Log in / Sign up" (Network tab: `logout.php` is 200)

## Navigation and layout

- [ ] Hamburger menu opens, closes with Escape, and closes on outside click
- [ ] Header gains a dark blurred background after scrolling
- [ ] Tab key reveals the "Skip to main content" link first

## Security and cleanliness

- [ ] `http://localhost:8000/includes/header.php` does **not** show PHP source (404)
- [ ] `http://localhost:8000/config.php` is not served
- [ ] View Source shows `csrf-token` with a single set of quotes and a value
- [ ] No `dbtest.php`, `globe-stub.js`, `countries.test.json` or other temporary files remain
- [ ] Browser console shows no red errors on `/`
- [ ] No passwords or keys appear in any committed file

## Accessibility

- [ ] The whole site can be used with the keyboard only
- [ ] Focus outlines are visible on every control
- [ ] Text is readable at 200% browser zoom

## Cross-team (update as parts land)

- [ ] Country page loads for GHA, GRC and JPN
- [ ] Save and unsave an item; it persists after refresh
- [ ] Collection page lists saved items
