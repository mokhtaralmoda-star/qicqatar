"""Resolve snapshot id -> live API place_id (fast probe variant).

For each destination we first probe the snapshot id itself with an 8-guest
query (small, quick). If any live hotel id appears in the snapshot we accept it;
otherwise we probe the other catalog entries that share the city name and keep
the best overlap.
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

ALIASES = {
    "ميونخ": ["ميونخ (وضاحيها)", "ميونخهاوزن"],
    "المالديف": ["جزر المالديف"],
}

by_name = {}
for pid, name, country, state, typ, lat, long, icon in catalog:
    if typ not in ("city", "state"):
        continue
    by_name.setdefault(name, []).append((pid, country, typ))

canonical = {}
for name, sid in index.items():
    if sid not in canonical or len(name) < len(canonical[sid]):
        canonical[sid] = name

CHECKIN, CHECKOUT = "2026-12-11", "2026-12-25"
client = Client()
out = {}
path = os.path.join(HERE, "destinations.json")
if os.path.exists(path):
    out = json.load(open(path))

for sid, name in sorted(canonical.items()):
    if sid in out:
        continue
    snap = json.load(open(os.path.join(PC, f"hotels-results-{sid}.json")))
    snap_ids = {h["id"] for h in snap["hotels"]}
    names = [name] + ALIASES.get(name, [])
    cands = []
    for n in names:
        for pid, country, typ in by_name.get(n, []):
            if pid not in [c[0] for c in cands]:
                cands.append((pid, country, typ))
    # snapshot id first, then the rest
    cands.sort(key=lambda c: 0 if c[0] == sid else 1)
    if not cands:
        print(f"!! no candidates {sid} {name}", flush=True)
        continue
    best = None
    for pid, country, typ in cands:
        try:
            rows, total = collect(client, pid, CHECKIN, CHECKOUT, 8, 0, cap=200)
        except Exception as exc:  # noqa: BLE001
            print(f"   {sid} cand {pid} error {exc}", flush=True)
            continue
        hit = sum(1 for r in rows if r[0] in snap_ids)
        score = hit / max(1, len(rows))
        print(f"{sid} {name} cand={pid} {country}/{typ} live={len(rows)} "
              f"hit={hit} score={score:.2f}", flush=True)
        if best is None or (score, hit) > (best["score"], best["hit"]):
            best = {"place_id": pid, "country": country, "type": typ,
                    "score": round(score, 3), "hit": hit, "live": len(rows)}
        if score >= 0.5:
            break
    if best is None:
        continue
    out[sid] = {"name": name, **best}
    json.dump(out, open(path, "w"), ensure_ascii=False, indent=1)
    print(f"  -> {sid} = {best['place_id']} ({best['score']})", flush=True)

print(f"resolved {len(out)}/{len(canonical)}", flush=True)
