#!/usr/bin/env python3
"""Check African and Antarctic country metadata and image attribution."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
DATA = PUBLIC / "data"

AFRICAN_CODES = {
    "DZA", "AGO", "BEN", "BWA", "BFA", "BDI", "CMR", "CPV", "CAF", "TCD",
    "COM", "COG", "DJI", "COD", "EGY", "GNQ", "ERI", "SWZ", "ETH", "GAB",
    "GMB", "GIN", "GNB", "CIV", "KEN", "LSO", "LBR", "LBY", "MDG", "MWI",
    "MLI", "MRT", "MUS", "MAR", "MOZ", "NAM", "NER", "NGA", "RWA", "SEN",
    "SYC", "SLE", "SOM", "ZAF", "SSD", "SDN", "STP", "TZA", "TGO", "TUN",
    "UGA", "ZMB", "ZWE",
}
IMAGE_CODES = AFRICAN_CODES | {"ATA"}


def load_json(path):
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def country_details():
    source = (PUBLIC / "js" / "api.js").read_text(encoding="utf-8")
    block = re.search(r"const countryDetails = \{(.*?)\n\};", source, re.S)
    if not block:
        raise ValueError("countryDetails map was not found in public/js/api.js")

    details = {}
    for code, fields in re.findall(r"([A-Z]{3}):\s*\{([^{}]*)\}", block.group(1), re.S):
        capital = re.search(r"\bcapital:\s*(['\"])(.*?)\1", fields, re.S)
        region = re.search(r"\bregion:\s*(['\"])(.*?)\1", fields, re.S)
        if capital and region:
            details[code] = (capital.group(2), region.group(2))
    return details


def main():
    countries = load_json(DATA / "countries.json")
    known_codes = {item.get("code") or item.get("cca3") for item in countries}
    images = load_json(DATA / "images.json")
    details = country_details()
    errors = []

    missing_countries = sorted(IMAGE_CODES - known_codes)
    if missing_countries:
        errors.append("countries.json is missing: " + ", ".join(missing_countries))

    african_metadata = {
        code for code, (_, region) in details.items() if region == "Africa"
    }
    if african_metadata != AFRICAN_CODES | {"GHA"}:
        errors.append(
            "Africa capital/region metadata mismatch: missing %s; unexpected %s"
            % (
                ", ".join(sorted((AFRICAN_CODES | {"GHA"}) - african_metadata)),
                ", ".join(sorted(african_metadata - (AFRICAN_CODES | {"GHA"}))),
            )
        )
    for code in AFRICAN_CODES:
        capital = details.get(code, ("", ""))[0]
        if not capital.strip() or capital == "Not listed":
            errors.append("%s has no capital" % code)

    antarctica = details.get("ATA", ("", ""))
    if antarctica[1] != "Antarctica" or not antarctica[0].startswith("No capital"):
        errors.append("ATA should have Antarctica as its region and no capital")

    missing_images = sorted(IMAGE_CODES - set(images))
    if missing_images:
        errors.append("images.json is missing: " + ", ".join(missing_images))

    public_root = PUBLIC.resolve()
    for code in sorted(IMAGE_CODES & set(images)):
        hero = images[code].get("hero", {})
        for field in ("src", "alt", "caption", "credit", "license", "source"):
            if not isinstance(hero.get(field), str) or not hero[field].strip():
                errors.append("%s hero is missing %s" % (code, field))

        src = hero.get("src", "")
        if not src.startswith("assets/images/places/"):
            errors.append("%s hero is not a local country image" % code)
        else:
            path = (PUBLIC / src).resolve()
            if public_root not in path.parents or not path.is_file():
                errors.append("%s hero file is missing or outside public/" % code)

        if not hero.get("source", "").startswith(
            "https://commons.wikimedia.org/wiki/File:"
        ):
            errors.append("%s hero source is not a Wikimedia Commons file page" % code)
        if hero.get("license") and hero["license"] not in hero.get("credit", ""):
            errors.append("%s hero credit does not include its license" % code)

    if errors:
        print("\n".join("ERROR  " + error for error in errors))
        return 1

    print(
        "Validated capitals and regions for 53 African countries and local, "
        "attributed hero images for those countries plus Antarctica."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
