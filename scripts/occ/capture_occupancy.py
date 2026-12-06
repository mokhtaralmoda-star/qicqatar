"""Capture per-occupancy hotel availability snapshots from the public listing.

Writes client/public/qic-product-assets/hotels-occ/<snapshotId>/<a>_<c>.json:

    {"nights": 14,
     "rows": [[property_id, nightly, before_nightly, discount_percent, hot_deal], ...]}

Nightly is rate.total_rate / qty_nights so the results page can price any stay
length. A file with an empty `rows` array means "no hotel can host this party";
a missing file means "not captured" (the page then falls back to a smaller
party). The endpoint is slow (availability aggregation), so the run is
resumable and prioritised.
"""
import json
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from qic_api import Client, collect  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "client", "public", "qic-product-assets", "hotels-occ")

CHECKIN, CHECKOUT = "2026-12-11", "2026-12-25"
NIGHTS = 14

PRIORITY = ["153622", "237027", "239450"]  # London, Dubai, Doha


def matrix(sid):
    combos = []
    if sid in PRIORITY:
        for a in range(2, 12):
            for c in range(0, 9):
                if a + c <= 12:
                    combos.append((a, c))
    else:
        for a in range(3, 9):
            combos.append((a, 0))
        for c in range(1, 5):
            combos.append((2, c))
    return combos


def write_index(folder):
    keys = sorted(
        f[:-5] for f in os.listdir(folder) if f.endswith(".json") and f != "index.json"
    )
    json.dump(keys, open(os.path.join(folder, "index.json"), "w"))


def main():
    dests = json.load(open(os.path.join(HERE, "destinations.json")))
    order = [s for s in PRIORITY if s in dests] + sorted(s for s in dests if s not in PRIORITY)
    client = Client()
    started = time.time()
    done = 0
    for sid in order:
        place = dests[sid]["place_id"]
        folder = os.path.join(OUT, sid)
        os.makedirs(folder, exist_ok=True)
        for a, c in matrix(sid):
            key = f"{a}_{c}"
            target = os.path.join(folder, f"{key}.json")
            if os.path.exists(target):
                continue
            t = time.time()
            try:
                rows, total = collect(client, place, CHECKIN, CHECKOUT, a, c)
            except Exception as exc:  # noqa: BLE001
                print(f"ERR {sid} {key}: {exc}", flush=True)
                time.sleep(3)
                continue
            payload = {
                "nights": NIGHTS,
                "rows": [
                    [rid, round(total_rate / NIGHTS, 2),
                     round(before / NIGHTS, 2) if before else None,
                     disc, hot]
                    for rid, total_rate, before, disc, hot in rows
                ],
            }
            tmp = target + ".tmp"
            json.dump(payload, open(tmp, "w"), ensure_ascii=False, separators=(",", ":"))
            os.replace(tmp, target)
            write_index(folder)
            done += 1
            print(f"{sid} {key} rows={len(payload['rows'])} total={total} "
                  f"{time.time() - t:.1f}s", flush=True)
    print(f"done {done} files in {(time.time() - started) / 60:.1f} min", flush=True)


if __name__ == "__main__":
    main()
