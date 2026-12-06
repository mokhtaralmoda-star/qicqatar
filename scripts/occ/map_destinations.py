"""Derive snapshot-id -> API place_id for every hotel results destination.

The static snapshots are keyed by a capture id (hotels-results-<id>.json), while
the public API wants a place_id. The destination catalog captured from the
search autocomplete carries the real place ids, so we join on the Arabic city
name (the canonical, shortest alias for each snapshot id).
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PC = os.path.join(ROOT, "client", "src", "lib", "product-controls")

index = json.load(open(os.path.join(PC, "hotels-results-index.json")))
catalog = json.load(open(os.path.join(PC, "hotels-destinations.json")))["ar"]["entries"]

by_name = {}
for pid, name, country, state, typ, lat, long, icon in catalog:
    by_name.setdefault(name, []).append((pid, typ, lat, long))

canonical = {}
for name, sid in index.items():
    if sid not in canonical or len(name) < len(canonical[sid]):
        canonical[sid] = name

out = {}
missing = []
for sid, name in sorted(canonical.items()):
    rows = by_name.get(name, [])
    rows = sorted(rows, key=lambda r: {"city": 0, "state": 1}.get(r[1], 2))
    if not rows:
        missing.append((sid, name))
        continue
    out[sid] = {
        "name": name,
        "place_id": rows[0][0],
        "type": rows[0][1],
        "lat": rows[0][2],
        "long": rows[0][3],
    }

json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "destinations.json"), "w"),
          ensure_ascii=False, indent=1)
print("MAPPED", len(out), "MISSING", missing, file=sys.stderr)
for sid, v in out.items():
    print(sid, v["place_id"], v["type"], v["name"])
