import re
import time
import csv
import requests

INPUT_FILE = "location.txt"
OUTPUT_FILE = "datacenters_coordinates.csv"


def parse_location_file(filepath):
    with open(filepath, encoding="utf-8") as f:
        content = f.read()

    # Split on any sequence of 1+ blank lines; handles both 1-blank and 2-blank separators
    blocks = re.split(r"\n(?:[ \t]*\n)+", content)

    entries = []
    current_city = None

    for block in blocks:
        lines = [l.strip() for l in block.strip().split("\n") if l.strip()]
        if not lines:
            continue

        bedrijf_idx = next(
            (i for i, l in enumerate(lines) if l.startswith("Bedrijf:")), None
        )

        if bedrijf_idx is None:
            # City-only header block
            if len(lines) == 1:
                current_city = lines[0]
            continue

        pre_lines = lines[:bedrijf_idx]
        post_lines = lines[bedrijf_idx + 1 :]

        # If 2+ lines before "Bedrijf:", first is the city header
        if len(pre_lines) >= 2:
            current_city = pre_lines[0]
            name = pre_lines[1]
        elif len(pre_lines) == 1:
            name = pre_lines[0]
        else:
            continue

        street = None
        postal_city = None

        # Collect address lines; stop after the first postal code line
        for line in post_lines:
            if re.match(r"\d{4}", line):
                postal_city = line
                break  # postal code is always the last address line
            elif street is None:
                street = line

        entries.append(
            {
                "city": current_city or "",
                "name": name,
                "street": street or "",
                "postal_city": postal_city or "",
            }
        )

    return entries


def build_query(entry):
    """Build the best geocoding query from available address info."""
    parts = []
    if entry["street"] and not entry["street"].lower().startswith("within"):
        parts.append(entry["street"])
    if entry["postal_city"]:
        parts.append(entry["postal_city"])
    if not parts:
        # No address — fall back to name + city
        parts.append(entry["name"])
        if entry["city"]:
            parts.append(entry["city"])
        parts.append("Nederland")
    return ", ".join(parts)


def geocode_pdok(query):
    """Geocode using the Dutch PDOK Locatieserver (returns WGS84 lat/lon)."""
    url = "https://api.pdok.nl/bzk/locatieserver/search/v3_1/free"
    try:
        r = requests.get(url, params={"q": query, "rows": 1}, timeout=5)
        if r.ok:
            docs = r.json().get("response", {}).get("docs", [])
            if docs:
                centroid = docs[0].get("centroide_ll", "")
                m = re.search(r"POINT\(([0-9.]+)\s+([0-9.]+)\)", centroid)
                if m:
                    return round(float(m.group(2)), 6), round(float(m.group(1)), 6)
    except Exception as e:
        print(f"  PDOK error: {e}")
    return None, None


def geocode_osm(query):
    """Geocode using Nominatim (OpenStreetMap), returns WGS84 lat/lon."""
    url = "https://nominatim.openstreetmap.org/search"
    try:
        r = requests.get(
            url,
            params={"q": query, "format": "json", "limit": 1},
            headers={"User-Agent": "datacenter-geocoder/1.0"},
            timeout=5,
        )
        if r.ok:
            results = r.json()
            if results:
                return round(float(results[0]["lat"]), 6), round(
                    float(results[0]["lon"]), 6
                )
    except Exception as e:
        print(f"  OSM error: {e}")
    return None, None


# --- Main ---
entries = parse_location_file(INPUT_FILE)
print(f"Parsed {len(entries)} datacenter entries\n")

results = []
for i, entry in enumerate(entries):
    query = build_query(entry)
    address_display = f"{entry['street']}, {entry['postal_city']}".strip(", ")
    print(f"[{i + 1:>3}/{len(entries)}] {entry['name'][:50]:<50}  |  {query[:60]}")

    lat, lon = geocode_osm(query)
    if lat is None:
        lat, lon = geocode_pdok(query)
        if lat is not None:
            print("         -> OSM miss, PDOK hit")
        else:
            print("         !! No result found")

    results.append(
        {
            "datacenter_name": entry["name"],
            "city": entry["city"],
            "address": address_display,
            "geocode_query": query,
            "latitude": lat if lat is not None else "",
            "longitude": lon if lon is not None else "",
        }
    )

    time.sleep(0.1)

# Write output CSV
with open(OUTPUT_FILE, "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(
        f,
        fieldnames=[
            "datacenter_name",
            "city",
            "address",
            "geocode_query",
            "latitude",
            "longitude",
        ],
    )
    writer.writeheader()
    writer.writerows(results)

found = sum(1 for r in results if r["latitude"] != "")
print(f"\nDone. Geocoded {found}/{len(results)} locations.")
print(f"Output written to {OUTPUT_FILE}")
