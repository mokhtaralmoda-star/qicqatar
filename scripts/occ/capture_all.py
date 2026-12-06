"""Capture catalogs + occupancy sets for every resolved destination.

Stage 1 (`catalog`) grabs the full 2-adult metadata for each destination so the
results page renders real hotels everywhere. Stage 2 (`occ`) grabs the party
sizes travellers actually pick, so raising the guest count changes the hotel
list and the nightly price exactly like the original site.

Resumable: existing files are skipped, so the job can be restarted at will.

Usage:
    python3 capture_all.py catalog [captureId ...]
    python3 capture_all.py occ [captureId ...]
"""
import json
import os
import sys
import time

from capture_catalog import capture as capture_catalog
from capture_targeted import write_index
from qic_api import Client, collect

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "client", "public", "qic-product-assets", "hotels-occ")
DEST = os.path.join(HERE, "destinations.json")
CHECKIN, CHECKOUT = "2026-12-11", "2026-12-25"

# Party sizes worth capturing everywhere: every adult count up to 8 (children 0)
# plus the common "2 adults + N children" family shapes.
OCCUPANCIES = [(a, 0) for a in range(3, 9)] + [(2, c) for c in range(1, 4)]


def capture_occ(client, sid, place_id, adults, children):
    folder = os.path.join(OUT, str(sid))
    os.makedirs(folder, exist_ok=True)
    target = os.path.join(folder, f"{adults}_{children}.json")
    if os.path.exists(target):
        return False
    started = time.time()
    try:
        rows, total = collect(client, place_id, CHECKIN, CHECKOUT, adults, children)
    except Exception as exc:  # noqa: BLE001 - keep the run going
        print(f"ERR {sid} {adults}_{children}: {exc}", flush=True)
        return False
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
    print(f"{sid} {adults}_{children} rows={len(rows)} total={total} "
          f"{time.time() - started:.1f}s", flush=True)
    return True


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        return
    stage = sys.argv[1]
    only = set(sys.argv[2:])
    dest = json.load(open(DEST))
    ids = [sid for sid in dest if not only or sid in only]
    ids.sort(key=lambda s: -len(json.load(open(os.path.join(
        ROOT, "client", "src", "lib", "product-controls",
        f"hotels-results-{s}.json")))["hotels"]))
    client = Client()
    if stage == "catalog":
        for sid in ids:
            started = time.time()
            try:
                capture_catalog(client, sid, dest[sid]["place_id"])
            except Exception as exc:  # noqa: BLE001 - keep the batch going
                print(f"ERR catalog {sid}: {exc}", flush=True)
                continue
            snap = json.load(open(os.path.join(
                ROOT, "client", "src", "lib", "product-controls",
                f"hotels-results-{sid}.json")))
            snap_ids = {h["id"] for h in snap["hotels"]}
            path = os.path.join(OUT, str(sid), "catalog.json")
            cat_ids = set()
            if os.path.exists(path):
                cat_ids = {h["id"] for h in json.load(open(path))["hotels"]}
            overlap = len(cat_ids & snap_ids) / max(1, len(snap_ids))
            print(f"  {sid} {time.time() - started:.1f}s catalog={len(cat_ids)} "
                  f"snapshot={len(snap_ids)} overlap={overlap:.2f}", flush=True)
        return
    if stage != "occ":
        print(__doc__)
        return
    for sid in ids:
        place = dest[sid]["place_id"]
        touched = False
        for adults, children in OCCUPANCIES:
            touched |= capture_occ(client, sid, place, adults, children)
        if touched:
            write_index(os.path.join(OUT, str(sid)))
            print(f"index {sid} written", flush=True)


if __name__ == "__main__":
    main()
