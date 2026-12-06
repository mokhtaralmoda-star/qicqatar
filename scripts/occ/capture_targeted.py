"""Capture a targeted list of occupancy combinations.

The full matrix is too slow for large destinations (Dubai has 1,038 hotels and
a 2-adult page takes ~3 minutes). This runner takes explicit
"captureId:placeId:adults:children" specs so we can fill in the party sizes
that matter first.

Usage:
    python3 capture_targeted.py 239450:239450:2:0 239450:239450:3:0 ...
"""
import json
import os
import sys
import time

from qic_api import Client, collect

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "client", "public", "qic-product-assets", "hotels-occ")
CHECKIN, CHECKOUT = "2026-12-11", "2026-12-25"


def write_index(folder):
    keys = sorted(
        f[:-5] for f in os.listdir(folder) if f.endswith(".json") and f not in ("index.json", "catalog.json")
    )
    json.dump(keys, open(os.path.join(folder, "index.json"), "w"))


def main():
    specs = []
    for raw in sys.argv[1:]:
        sid, place, adults, children = raw.split(":")
        specs.append((sid, place, int(adults), int(children)))
    if not specs:
        print(__doc__)
        return
    client = Client()
    touched = set()
    for sid, place, adults, children in specs:
        folder = os.path.join(OUT, sid)
        os.makedirs(folder, exist_ok=True)
        target = os.path.join(folder, f"{adults}_{children}.json")
        if os.path.exists(target):
            print(f"skip {sid} {adults}_{children}", flush=True)
            continue
        started = time.time()
        try:
            rows, total = collect(client, place, CHECKIN, CHECKOUT, adults, children)
        except Exception as exc:  # noqa: BLE001 - keep the run going
            print(f"ERR {sid} {adults}_{children}: {exc}", flush=True)
            continue
        payload = {
            "nights": 14,
            "rows": [
                [rid, round(total_rate / 14, 2),
                 round(before / 14, 2) if before else None, disc, hot]
                for rid, total_rate, before, disc, hot in rows
            ],
        }
        tmp = target + ".tmp"
        with open(tmp, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, separators=(",", ":"))
        os.replace(tmp, target)
        touched.add(sid)
        print(f"{sid} {adults}_{children} rows={len(rows)} total={total} "
              f"{time.time() - started:.1f}s", flush=True)
    for sid in touched:
        write_index(os.path.join(OUT, sid))


if __name__ == "__main__":
    main()
