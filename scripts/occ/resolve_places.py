"""Resolve every snapshot destination to its real API place_id.

Snapshot files are keyed by capture id, which is not the API place_id (London's
capture is 153622 but the city is 467211). We score candidate catalog entries by
how many of their live hotel ids appear in the snapshot and keep the best.
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qic_api import Client, collect  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PC = os.path.join(ROOT, "client", "src", "lib", "product-controls")
HERE = os.path.dirname(os.path.abspath(__file__))

index = json.load(open(os.path.join(PC, "hotels-results-index.json")))
catalog = json.load(open(os.path.join(PC, "hotels-destinations.json")))["ar"]["entries"]

# Extra aliases for snapshot names that differ from the catalog spelling.
ALIASES = {
    "ميونخ": ["ميونخ (وضاحيها)", "ميونخهاوزن"],
    "المالديف": ["جزر المالديف"],
}

by_name = {}
for pid, name, country, state, typ, lat, long, icon in catalog:
    by_name.setdefault(name, []).append((pid, country, typ))

canonical = {}
for name, sid in index.items():
    if sid not in canonical or len(name) < len(canonical[sid]):
        canonical[sid] = name

CHECKIN, CHECKOUT = "2026-12-11", "2026-12-25"
client = Client()
out = {}

for sid, name in sorted(canonical.items()):
    snap = json.load(open(os.path.join(PC, f"hotels-results-{sid}.json")))
    snap_ids = {h["id"] for h in snap["hotels"]}
    names = [name] + ALIASES.get(name, [])
    cands = []
    for n in names:
        for pid, country, typ in by_name.get(n, []):
            if pid not in [c[0] for c in cands]:
                cands.append((pid, country, typ))
    if not cands:
        print(f"!! no candidates for {sid} {name}", file=sys.stderr)
        continue
    best = None
    for pid, country, typ in cands:
        try:
            rows, total = collect(client, pid, CHECKIN, CHECKOUT, 2, 0, cap=300)
        except Exception as exc:  # noqa: BLE001
            print(f"   {sid} cand {pid} error {exc}", file=sys.stderr)
            continue
        hit = sum(1 for r in rows if r[0] in snap_ids)
        score = hit / max(1, len(rows))
        print(f"{sid} {name} cand={pid} {country}/{typ} live={len(rows)} "
              f"hit={hit} score={score:.2f}", file=sys.stderr)
        if best is None or (score, hit) > (best["score"], best["hit"]):
            best = {"place_id": pid, "country": country, "type": typ,
                    "score": score, "hit": hit, "live": len(rows), "total": total}
    if best is None:
        print(f"!! unresolved {sid} {name}", file=sys.stderr)
        continue
    out[sid] = {"name": name, **best}

json.dump(out, open(os.path.join(HERE, "destinations.json"), "w"),
          ensure_ascii=False, indent=1)
print(f"resolved {len(out)}/{len(canonical)}", file=sys.stderr)
