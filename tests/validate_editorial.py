#!/usr/bin/env python3
"""
Atlas & Lore: editorial content checker.

Checks every file in public/data/editorial/ against the rules the site's code
depends on, so one typo cannot break a country page or the save feature.
Uses only Python's standard library.

Usage (from the project root):
    python tests/validate_editorial.py                 check everything
    python tests/validate_editorial.py --write-index   also rebuild editorial/index.json
    python tests/validate_editorial.py --check-links   also test that source URLs open
    python tests/validate_editorial.py NGA EGY         check only these countries
"""
import argparse
import concurrent.futures
import json
import re
import sys
import urllib.error
import urllib.request
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "public" / "data"
EDITORIAL = DATA / "editorial"

CATEGORIES = {"History", "Nature", "Culture"}
TOP_KEYS = {"tagline", "intro", "history", "culture", "sites", "facts"}
PLACEHOLDER = re.compile(r"todo|lorem|xxx|\[add|add source|placeholder|\?\?\?", re.I)


def load_json(path):
    with open(path, encoding="utf-8") as handle:
        return json.load(handle)


def country_codes():
    codes = set()
    for record in load_json(DATA / "countries.json"):
        code = record.get("code") or record.get("cca3")
        if code:
            codes.add(str(code).upper())
    return codes


def check_url(value, where, errors):
    if not isinstance(value, str) or not value.startswith("https://"):
        errors.append("%s: source must be a full https:// link (got %r)" % (where, value))
        return False
    return True


def check_file(code, data, errors, warnings, urls):
    """Check one country's data. Appends to errors / warnings, collects URLs."""
    if not isinstance(data, dict):
        errors.append("file must contain a JSON object")
        return

    for key in sorted(TOP_KEYS - set(data)):
        errors.append("missing field '%s'" % key)
    for key in sorted(set(data) - TOP_KEYS):
        warnings.append("unknown field '%s' (the page ignores it)" % key)

    tagline = data.get("tagline", "")
    if not isinstance(tagline, str) or not tagline.strip():
        errors.append("tagline is empty")
    elif len(tagline) > 70:
        warnings.append("tagline is %d characters (aim for under 70)" % len(tagline))

    intro = data.get("intro", "")
    if not isinstance(intro, str) or len(intro.strip()) < 40:
        errors.append("intro is missing or very short")

    for section, extra in (("history", []), ("culture", ["tradition"])):
        block = data.get(section)
        if not isinstance(block, dict):
            if section in data:
                errors.append("%s must be an object" % section)
            continue
        for key in ["title", "text", "source", "label"] + extra:
            if not isinstance(block.get(key), str) or not block[key].strip():
                errors.append("%s.%s is missing or empty" % (section, key))
        if check_url(block.get("source"), section, errors):
            urls.append((block["source"], "%s %s" % (code, section)))

    sites = data.get("sites", [])
    if not isinstance(sites, list):
        errors.append("sites must be a list")
        sites = []
    elif len(sites) == 0:
        errors.append("sites is empty (add at least one place)")
    elif len(sites) == 1:
        warnings.append("only 1 site (2 to 3 gives a richer page)")

    for position, site in enumerate(sites, start=1):
        label = "site %d" % position
        if not isinstance(site, dict):
            errors.append("%s must be an object" % label)
            continue
        site_id = site.get("id", "")
        label = "site '%s'" % site_id if site_id else label
        if not re.fullmatch(r"[a-z0-9-]{1,80}", str(site_id)):
            errors.append("%s: id must be lowercase letters, digits and hyphens only" % label)
        elif not str(site_id).startswith(code.lower() + "-"):
            errors.append("%s: id should start with '%s-'" % (label, code.lower()))
        if site.get("category") not in CATEGORIES:
            errors.append("%s: category must be History, Nature or Culture (got %r)"
                          % (label, site.get("category")))
        for key in ("name", "text"):
            if not isinstance(site.get(key), str) or not site[key].strip():
                errors.append("%s: %s is missing or empty" % (label, key))
        lat, lng = site.get("lat"), site.get("lng")
        numeric = all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in (lat, lng))
        if not numeric:
            errors.append("%s: lat and lng must be numbers, not text" % label)
        elif not (-90 <= lat <= 90 and -180 <= lng <= 180):
            errors.append("%s: coordinates out of range (lat %s, lng %s)" % (label, lat, lng))
        elif lat == 0 and lng == 0:
            errors.append("%s: coordinates are 0, 0 (that is in the ocean)" % label)
        if check_url(site.get("source"), label, errors):
            urls.append((site["source"], "%s %s" % (code, site_id)))

    facts = data.get("facts", [])
    if not isinstance(facts, list):
        errors.append("facts must be a list")
        facts = []
    elif len(facts) < 2:
        errors.append("needs at least 2 facts (Lumi's 'Another fact' button is disabled with 1)")
    for position, fact in enumerate(facts, start=1):
        label = "fact %d" % position
        if not isinstance(fact, dict):
            errors.append("%s must be an object" % label)
            continue
        for key in ("text", "label"):
            if not isinstance(fact.get(key), str) or not fact[key].strip():
                errors.append("%s: %s is missing or empty" % (label, key))
        if check_url(fact.get("source"), label, errors):
            urls.append((fact["source"], "%s %s" % (code, label)))

    if PLACEHOLDER.search(json.dumps(data, ensure_ascii=False)):
        warnings.append("contains placeholder-looking text (TODO, XXX, [add ...])")


def probe(entry):
    """Try to open one URL. Returns (url, where, verdict, detail)."""
    url, where = entry
    headers = {"User-Agent": "Mozilla/5.0 (AtlasLore link check)"}
    try:
        request = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(request, timeout=15) as response:
            return url, where, "ok", str(response.status)
    except urllib.error.HTTPError as error:
        if error.code in (401, 403, 405, 429, 999):
            return url, where, "unsure", "HTTP %d (site may block scripts; open it yourself)" % error.code
        return url, where, "broken", "HTTP %d" % error.code
    except Exception as error:  # DNS failure, timeout, bad certificate...
        return url, where, "broken", type(error).__name__


def main():
    parser = argparse.ArgumentParser(description="Atlas & Lore editorial checker")
    parser.add_argument("codes", nargs="*", help="only check these country codes")
    parser.add_argument("--write-index", action="store_true",
                        help="rebuild editorial/index.json from the valid files")
    parser.add_argument("--check-links", action="store_true",
                        help="also test that every source URL opens (needs internet)")
    args = parser.parse_args()

    known = country_codes()
    paths = sorted(p for p in EDITORIAL.glob("*.json") if p.name != "index.json")
    wanted = {c.upper() for c in args.codes}
    if wanted:
        paths = [p for p in paths if p.stem in wanted]

    results = {}
    all_urls = []
    ids_seen = {}
    for path in paths:
        code = path.stem
        errors, warnings, urls = [], [], []
        if code not in known:
            errors.append("'%s' is not a code in countries.json" % code)
        try:
            data = load_json(path)
        except ValueError as error:
            errors.append("INVALID JSON: %s (look for a trailing comma or missing quote)" % error)
            data = None
        if data is not None:
            check_file(code, data, errors, warnings, urls)
            for site in data.get("sites", []) if isinstance(data, dict) else []:
                if isinstance(site, dict) and site.get("id"):
                    if site["id"] in ids_seen:
                        errors.append("site id '%s' is also used in %s" % (site["id"], ids_seen[site["id"]]))
                    else:
                        ids_seen[site["id"]] = code
        results[code] = (errors, warnings)
        all_urls.extend(urls)

    # ---- report ----
    clean = 0
    for code in sorted(results):
        errors, warnings = results[code]
        if not errors and not warnings:
            clean += 1
            continue
        print(code)
        for line in errors:
            print("  ERROR  " + line)
        for line in warnings:
            print("  warn   " + line)

    # ---- index consistency ----
    index_path = EDITORIAL / "index.json"
    listed = []
    if index_path.exists():
        try:
            listed = load_json(index_path)
        except ValueError as error:
            print("\nindex.json: INVALID JSON: %s" % error)
    on_disk = {p.stem for p in EDITORIAL.glob("*.json") if p.name != "index.json"}
    missing_files = sorted(set(listed) - on_disk)
    unlisted = sorted(on_disk - set(listed))
    index_errors = 0
    if missing_files and not wanted:
        index_errors += 1
        print("\nindex.json lists %d countries that have NO file (their pages will show an error):"
              % len(missing_files))
        print("  " + " ".join(missing_files))
    if unlisted and not wanted:
        print("\nFiles not listed in index.json (the page will not load them): " + " ".join(unlisted))

    # ---- optional link check ----
    broken = 0
    if args.check_links:
        unique = {}
        for url, where in all_urls:
            unique.setdefault(url, where)
        print("\nChecking %d links..." % len(unique))
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            for url, where, verdict, detail in pool.map(probe, unique.items()):
                if verdict == "broken":
                    broken += 1
                    print("  BROKEN  %s  (%s)  %s" % (where, detail, url))
                elif verdict == "unsure":
                    print("  unsure  %s  (%s)  %s" % (where, detail, url))

    # ---- summary ----
    error_count = sum(len(e) for e, _ in results.values())
    bad_files = [c for c, (e, _) in results.items() if e]
    print("\n%d files checked: %d clean, %d with errors, %d warnings"
          % (len(results), clean, len(bad_files), sum(len(w) for _, w in results.values())))
    counts = Counter(url for url, _ in all_urls)
    repeated = [(u, n) for u, n in counts.items() if n >= 4]
    for url, n in sorted(repeated, key=lambda item: -item[1]):
        print("  note: the same source is used %d times: %s" % (n, url))

    # ---- optional index rebuild ----
    if args.write_index:
        if wanted:
            print("\n--write-index needs a full run (no country codes given).")
        else:
            good = sorted(c for c, (e, _) in results.items() if not e)
            with open(index_path, "w", encoding="utf-8") as handle:
                json.dump(good, handle, indent=2)
                handle.write("\n")
            print("\nWrote index.json with %d countries (files with errors were left out)." % len(good))
            if bad_files:
                print("Left out: " + " ".join(sorted(bad_files)))
            return 0 if not broken else 1

    return 1 if (error_count or index_errors or broken) else 0


if __name__ == "__main__":
    sys.exit(main())