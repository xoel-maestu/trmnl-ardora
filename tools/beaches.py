"""Build the beach list in src/settings.yml from OpenStreetMap (ODbL).

    python3 tools/beaches.py beaches.json coast.json

Both files are Overpass answers; the queries are in tools/README.md. Only named
beaches within 300 m of the coastline are kept, which leaves river beaches out.
"""
import json
import math
import re
import sys
from pathlib import Path

NEAR = 300
CELL = 0.005


def metres(a, b):
    x = math.radians(b[1] - a[1]) * math.cos(math.radians(a[0]))
    return 6371000 * math.hypot(x, math.radians(b[0] - a[0]))


def main(beaches, coast):
    grid = {}
    for way in json.loads(Path(coast).read_text())["elements"]:
        points = [(p["lat"], p["lon"]) for p in way["geometry"]]
        for a, b in zip(points, points[1:]):
            n = max(1, int(metres(a, b) // 80))
            for i in range(n + 1):
                p = a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n
                grid.setdefault((int(p[0] // CELL), int(p[1] // CELL)), []).append(p)
    found, town = {}, ""
    for e in json.loads(Path(beaches).read_text())["elements"]:
        tags = e["tags"]
        if tags.get("boundary") == "administrative":
            town = tags["name"]
            continue
        at = e.get("center", e)
        at = at["lat"], at["lon"]
        i, j = int(at[0] // CELL), int(at[1] // CELL)
        close = (p for a in (-1, 0, 1) for b in (-1, 0, 1) for p in grid.get((i + a, j + b), ()))
        if any(metres(at, p) <= NEAR for p in close):
            name = re.sub(r'\s+', " ", tags["name"]).replace('"', "'")
            found.setdefault(f"{name} ({town})", f"{at[0]:.4f},{at[1]:.4f}")
    plain = lambda s: re.sub(r"^(praia|playa|areal|a|o|as|os|de|da|do|das|dos|la|el|del)\s+", "", s.lower())
    def key(s):
        while plain(s) != s.lower():
            s = plain(s)
        return s.lower()
    lines = "".join(f'      - "{n}": "{v}"\n' for n, v in sorted(found.items(), key=lambda f: key(f[0])))
    path = Path(__file__).resolve().parent.parent / "src/settings.yml"
    text = path.read_text()
    text = re.sub(r"(    # beaches: start\n).*?(    # beaches: end\n)", lambda m: m[1] + "    options:\n" + lines + m[2], text, flags=re.S)
    path.write_text(text)
    print(len(found), "beaches,", len(text.encode()), "bytes")


main(*sys.argv[1:])
