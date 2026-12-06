"""Capture the full hotel metadata catalog for one destination.

The per-occupancy captures only store availability + prices (id, total, before,
discount, hot). Rendering needs name, images, rating, amenities, distance... so
we capture the complete hotel objects for the reference occupancy (2 adults,
0 children) of the same stay and store them next to the occupancy files:

    client/public/qic-product-assets/hotels-occ/<captureId>/catalog.json
    {"nights": 14, "chains": [...], "hotels": [ ... ]}

Usage: python3 capture_catalog.py 153622 467211 [more pairs...]
"""
import json
import os
import sys
import time

from qic_api import Client

CHECKIN = "2026-12-11"
CHECKOUT = "2026-12-25"
ROOT = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "..", "..", "client", "public", "qic-product-assets", "hotels-occ",
)


def shape(hotel, nights):
    rate = hotel.get("rate") or {}
    total = rate.get("total_rate")
    if not isinstance(total, (int, float)):
        return None
    before = rate.get("price_before_discount")
    disc = rate.get("discount_percent")
    image = hotel.get("image") or {}
    imgs = image.get("extra_large") or image.get("large") or []
    ams = []
    for amenity in hotel.get("amenities") or []:
        if not amenity.get("is_favorite"):
            continue
        ams.append([amenity.get("name") or "", amenity.get("icon_type") or "other"])
        if len(ams) >= 3:
            break
    address = hotel.get("address") or {}
    return {
        "id": hotel["property_id"],
        "name": hotel.get("name") or "",
        "city": address.get("city") or "",
        "stars": int(hotel.get("star_rating") or 0),
        "score": hotel.get("guest_rating"),
        "reviews": hotel.get("reviews_count"),
        "dist": round(float(hotel.get("distance") or 0), 1),
        "nightly": round(float(total) / nights, 2),
        "beforeNightly": round(float(before) / nights, 2) if isinstance(before, (int, float)) else None,
        "discount": int(disc) if isinstance(disc, (int, float)) and disc > 0 else 0,
        "imgs": imgs,
        "ams": ams,
        "more": 0,
        "chains": [],
    }


def capture(client, capture_id, place_id):
    path = os.path.join(ROOT, str(capture_id), "catalog.json")
    if os.path.exists(path):
        print(f"skip {capture_id} (exists)")
        return
    hotels = []
    chains = []
    nights = 14
    page = 1
    total = None
    while True:
        resp = client.list_page(place_id, CHECKIN, CHECKOUT, 2, 0, page=page, limit=100)
        batch = resp.get("hotels") or []
        total = resp.get("total", total)
        nights = resp.get("qty_nights") or nights
        if page == 1:
            chains = resp.get("chains") or []
        for hotel in batch:
            shaped = shape(hotel, nights)
            if shaped:
                hotels.append(shaped)
        print(f"  {capture_id} page {page}: {len(batch)} hotels (total {total})", flush=True)
        if not batch or (total is not None and page * 100 >= total):
            break
        page += 1
        if page > 40:
            break
    os.makedirs(os.path.dirname(path), exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as fh:
        json.dump({"nights": nights, "chains": chains, "hotels": hotels}, fh,
                  ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp, path)
    print(f"done {capture_id}: {len(hotels)} hotels -> {path}", flush=True)


def main():
    pairs = sys.argv[1:]
    if not pairs:
        print(__doc__)
        return
    client = Client()
    for i in range(0, len(pairs), 2):
        started = time.time()
        capture(client, pairs[i], pairs[i + 1])
        print(f"  took {time.time() - started:.1f}s", flush=True)


if __name__ == "__main__":
    main()
