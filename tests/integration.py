#!/usr/bin/env python3
"""
Atlas & Lore: integration smoke test. Owner: Sowah.

Plays a visitor against a RUNNING site and checks the parts fit together.
Uses only Python's standard library, so nothing to install.

Usage (server must be running in another terminal):
    python tests/integration.py
    python tests/integration.py --base http://localhost:8000
    python tests/integration.py --skip-db      # skip the account round trip
"""
import argparse
import http.cookiejar
import json
import re
import sys
import urllib.error
import urllib.request
import uuid

passed = 0
failed = 0


def check(name, condition, detail=""):
    """Record one result. Prints PASS or FAIL with optional detail."""
    global passed, failed
    if condition:
        passed += 1
        print("  PASS  " + name)
    else:
        failed += 1
        print("  FAIL  " + name + ("  -> " + detail if detail else ""))


def section(title):
    print("\n" + title)


class Client:
    """A tiny browser: remembers cookies between requests, like a real visitor."""

    def __init__(self, base):
        self.base = base
        jar = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

    def call(self, method, path, data=None, headers=None):
        body = None
        hdrs = dict(headers or {})
        if data is not None:
            body = json.dumps(data).encode("utf-8")
            hdrs["Content-Type"] = "application/json"
        request = urllib.request.Request(self.base + path, data=body, method=method, headers=hdrs)
        try:
            with self.opener.open(request, timeout=10) as response:
                return response.status, response.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as error:       # 4xx and 5xx still give us a status
            return error.code, error.read().decode("utf-8", "replace")


def as_json(text):
    try:
        value = json.loads(text)
        return value if isinstance(value, (dict, list)) else None
    except ValueError:
        return None


# ---------------------------------------------------------------- checks

def test_homepage(client):
    section("Homepage")
    status, html = client.call("GET", "/")
    check("Homepage returns 200", status == 200, "got %s" % status)
    check("Has the globe mount point", 'id="globe"' in html)
    check("Has the search form", "data-search" in html)
    check("Links the home stylesheet", "/css/home.css" in html)
    check("Links the globe stylesheet", "/css/globe.css" in html)

    scripts = ["/js/vendor/d3.min.js", "/js/canvas-globe.js", "/js/globe.js", "/js/home.js"]
    positions = [html.find(s) for s in scripts]
    check("Loads all four globe/search scripts", all(p >= 0 for p in positions))
    check("Scripts are in dependency order",
          all(p >= 0 for p in positions) and positions == sorted(positions))

    token = re.search(r'<meta\s+name\s*=\s*"csrf-token"\s+content\s*=\s*"([0-9a-f]{64})"\s*>', html)
    check("CSRF meta tag is well formed (one pair of quotes, 64 hex characters)", token is not None)
    check("Anonymous header offers Log in", "/login.php" in html)


def test_assets(client):
    section("Static files")
    for path in ["/css/shared.css", "/css/home.css", "/css/globe.css", "/js/nav.js",
                 "/js/home.js", "/js/globe.js", "/js/canvas-globe.js", "/js/vendor/d3.min.js"]:
        status, _ = client.call("GET", path)
        check(path + " is served", status == 200, "got %s" % status)


def test_data_contract(client):
    section("Data: search list vs globe shapes")
    _, countries_text = client.call("GET", "/data/countries.json")
    _, boundaries_text = client.call("GET", "/data/boundaries.json")
    countries = as_json(countries_text)
    boundaries = as_json(boundaries_text)
    check("countries.json is valid JSON list", isinstance(countries, list) and len(countries) > 0)
    check("boundaries.json is a FeatureCollection",
          isinstance(boundaries, dict) and boundaries.get("type") == "FeatureCollection")
    if not (isinstance(countries, list) and isinstance(boundaries, dict)):
        return

    search_codes = set()
    bad = []
    for record in countries:
        code = str(record.get("code") or record.get("cca3") or "").upper()
        name = record.get("name")
        name = name.get("common") if isinstance(name, dict) else name
        if code and name:
            search_codes.add(code)
        else:
            bad.append(record)
    check("Every country has a code and a name", not bad, "%d bad records" % len(bad))

    globe_codes = {f.get("properties", {}).get("cca3") for f in boundaries.get("features", [])}
    missing = sorted(search_codes - globe_codes)
    check("Every searchable country exists on the globe", not missing, "missing: %s" % ", ".join(missing))


def test_privacy(client):
    section("Private files stay private")
    for path in ["/includes/header.php", "/config.php", "/database/schema.sql", "/tests/integration.py"]:
        status, _ = client.call("GET", path)
        check(path + " is not served", status in (403, 404), "got %s" % status)


def test_api_basics(client):
    section("API basics")
    status, text = client.call("GET", "/api/session.php")
    body = as_json(text)
    check("session.php returns 200 JSON", status == 200 and isinstance(body, dict), "got %s" % status)
    if not isinstance(body, dict):
        return
    check("Anonymous session has no user", body.get("user") is None)
    csrf = body.get("csrf", "")
    check("Session provides a CSRF token", bool(re.fullmatch(r"[0-9a-f]{64}", str(csrf))))

    status, _ = client.call("POST", "/api/logout.php", data={}, headers={})
    check("Logout WITHOUT a token is a real 403", status == 403, "got %s" % status)
    status, _ = client.call("POST", "/api/logout.php", data={}, headers={"X-CSRF-Token": "wrong"})
    check("Logout with a WRONG token is a real 403", status == 403, "got %s" % status)
    status, _ = client.call("GET", "/api/logout.php")
    check("Logout rejects GET", status == 405, "got %s" % status)


def test_account_round_trip(client):
    section("Account round trip (needs the database)")
    email = "itest-%s@example.test" % uuid.uuid4().hex[:10]
    password = "Itest-pass-2026"
    name = "Integration Test"

    status, text = client.call("POST", "/api/register.php", data={
        "name": name, "email": email, "password": password, "confirmation": password})
    body = as_json(text) or {}
    check("Register returns 201", status == 201, "got %s: %s" % (status, text[:120]))
    if status != 201:
        print("        (Is MySQL running and config.php correct? Re-run with --skip-db to skip this part.)")
        return
    check("Register response never contains a password", "password" not in text.lower())

    _, text = client.call("GET", "/api/session.php")
    session = as_json(text) or {}
    check("Session now shows the new user", (session.get("user") or {}).get("email") == email)

    token = body.get("csrf") or session.get("csrf") or ""
    status, _ = client.call("POST", "/api/logout.php", data={}, headers={"X-CSRF-Token": token})
    check("Logout with the right token returns 200", status == 200, "got %s" % status)

    _, text = client.call("GET", "/api/session.php")
    session = as_json(text) or {}
    check("Session is really empty after logout", session.get("user") is None)

    status, text = client.call("POST", "/api/login.php", data={"email": email, "password": "wrong-password"})
    check("Wrong password is rejected with 401", status == 401, "got %s" % status)

    status, text = client.call("POST", "/api/login.php", data={"email": email, "password": password})
    check("Correct password logs in", status == 200, "got %s: %s" % (status, text[:120]))

    token = (as_json(text) or {}).get("csrf", "")
    client.call("POST", "/api/logout.php", data={}, headers={"X-CSRF-Token": token})
    print("  (test account left in the database: %s)" % email)


# ---------------------------------------------------------------- main

def main():
    parser = argparse.ArgumentParser(description="Atlas & Lore integration smoke test")
    parser.add_argument("--base", default="http://localhost:8000", help="site address")
    parser.add_argument("--skip-db", action="store_true", help="skip tests that need MySQL")
    args = parser.parse_args()
    base = args.base.rstrip("/")

    print("Atlas & Lore integration test against " + base)
    client = Client(base)
    try:
        client.call("GET", "/")
    except urllib.error.URLError as error:
        print("\nCould not reach %s (%s)." % (base, error.reason))
        print("Start the site first:  php -S localhost:8000 -t public")
        return 2

    test_homepage(client)
    test_assets(client)
    test_data_contract(client)
    test_privacy(client)
    test_api_basics(Client(base))
    if not args.skip_db:
        test_account_round_trip(Client(base))

    print("\n%d passed, %d failed" % (passed, failed))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())