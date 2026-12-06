"""Build a catalog for a destination whose 2-adult listing the API refuses.

Bali has ~3,900 hotels at two adults and the listing endpoint answers 503 for
that query, so the full 2-adult catalog cannot be captured. The bundled snapshot
already carries metadata for the destination, and the party-size views take
their prices from the occupancy rows, so metadata is all that is missing for the
hotels that only appear at larger party sizes. This merges an 8-adult capture
into the snapshot metadata.

Usage: python3 build_catalog_union.py 406896 343131
"""
import json
import os
import sys

from capture_catalog import shape
from qic_api import Client

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PC = os.path.join(ROOT, "client", "src", "lib", "product-controls")
OUT = os.path.join(ROOT, "client", "public", "qic-product-assets", "hotels-occ")
CHECKIN, CHECKOUT = "2026-12-11", "2026-12-25"


def main():
    sid, place = sys.argv[1], sys.argv[2]
    base = json.load(open(os.path.join(PC, f"hotels-results-{sid}.json")))
    hotels = list(base["hotels"])
    have = {h["id"] for h in hotels}
    client = Client()
    page, total, nights = 1, None, 14
    added = 0
    while True:
        resp = client.list_page(place, CHECKIN, CHECKOUT, 8, 0, page=page, limit=100)
        batch = resp.get("hotels") or []
        total = resp.get("total", total)
        nights = resp.get("qty_nights") or nights
        for hotel in batch:
            shaped = shape(hotel, nights)
            if shaped and shaped["id"] not in have:
                hotels.append(shaped)
                have.add(shaped["id"])
                added += 1
        print(f"page {page}: {len(batch)} (total {total}) added={added}", flush=True)
        if not batch or (total is not None and page * 100 >= total):
            break
        page += 1
    path = os.path.join(OUT, str(sid), "catalog.json")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump({"nights": 14, "chains": base.get("chains") or [], "hotels": hotels},
                  fh, ensure_ascii=False, separators=(",", ":"))
    print(f"wrote {len(hotels)} hotels (+{added}) -> {path}", flush=True)


if __name__ == "__main__":
    main()
