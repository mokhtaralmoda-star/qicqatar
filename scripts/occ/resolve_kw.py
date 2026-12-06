"""Resolve destinations by coordinate, using the site's own keyword search.

The static destination catalog is not always in the API's place-id namespace
(London's catalog id 153622 is Kentucky for the API, while the real city is
467211), and a few names are ambiguous or spelled differently. The site's
keyword search returns real place ids with coordinates, so we anchor on the
catalog coordinates of the capture id and keep the nearest area entry that also
overlaps the snapshot's hotel ids.

Usage: python3 resolve_kw.py [captureId ...]     (default: unresolved + low score)
"""
import json
import math
import os
import sys
import urllib.parse
import urllib.request

from qic_api import Client, UA, collect

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PC = os.path.join(ROOT, "client", "src", "lib", "product-controls")
HERE = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.join(HERE, "destinations.json")
KW = "https://api-ni.qic.online/travel/api/v1/web/hotels/keywordSearch?key="
CHECKIN, CHECKOUT = "2026-12-11", "2026-12-25"
AREAS = {"city", "state", "country", "region", "province"}


def keyword(client, key):
    req = urllib.request.Request(
        KW + urllib.parse.quote(key),
        headers={"Source-ID": "1", "Qic-Product-Code": "hotels", "language": "ar",
                 "Origin": "https://qic.online", "Referer": "https://qic.online/",
                 "User-Agent": UA},
    )
    with client.opener.open(req, timeout=30) as resp:
        return ((json.load(resp).get("response") or {}).get("locations")) or []


def dist(a, b, c, d):
    return math.hypot(a - c, b - d)


def score(client, place, snap_ids):
    rows, _ = collect(client, place, CHECKIN, CHECKOUT, 8, 0, cap=100)
    if len(rows) < 3:
        rows, _ = collect(client, place, CHECKIN, CHECKOUT, 2, 0, cap=100)
    hit = sum(1 for r in rows if r[0] in snap_ids)
    return hit / max(1, len(rows)), hit, len(rows)


def main():
    index = json.load(open(os.path.join(PC, "hotels-results-index.json")))
    catalog = {e[0]: e for e in
               json.load(open(os.path.join(PC, "hotels-destinations.json")))["ar"]["entries"]}
    canon = {}
    for name, sid in index.items():
        if sid not in canon or len(name) < len(canon[sid]):
            canon[sid] = name
    done = json.load(open(DEST))
    targets = sys.argv[1:] or [sid for sid in canon
                               if sid not in done or done[sid].get("score", 0) < 0.6]
    client = Client()
    for sid in targets:
        name = canon[sid]
        entry = catalog.get(sid)
        if not entry:
            print(f"!! no catalog coords for {sid} {name}", flush=True)
            continue
        lat, long = entry[5], entry[6]
        snap = json.load(open(os.path.join(PC, f"hotels-results-{sid}.json")))
        snap_ids = {h["id"] for h in snap["hotels"]}
        seen, cands = set(), []
        for key in [name] + [w for w in name.split() if len(w) > 3]:
            try:
                locs = keyword(client, key)
            except Exception as exc:  # noqa: BLE001
                print(f"   kw err {key}: {exc}", flush=True)
                continue
            for loc in locs:
                pid = str(loc.get("id"))
                if pid in seen or loc.get("location_type") not in AREAS:
                    continue
                seen.add(pid)
                cands.append((dist(lat, long, loc["location"]["lat"],
                                   loc["location"]["long"]), pid,
                              loc.get("country"), loc.get("location_type")))
        cands.sort()
        near = [c for c in cands if c[0] < 1.0][:6]
        if not near:
            print(f"?? no area match for {sid} {name} (coords {lat},{long})", flush=True)
            continue
        best = None
        for d, pid, country, typ in near:
            try:
                sc, hit, live = score(client, pid, snap_ids)
            except Exception as exc:  # noqa: BLE001
                print(f"   {sid} {pid} err {exc}", flush=True)
                continue
            print(f"   {sid} {name} {pid} {country}/{typ} d={d:.2f} "
                  f"live={live} hit={hit} score={sc:.2f}", flush=True)
            key = (sc, -d)
            if sc > 0 and (best is None or key > best[0]):
                best = (key, {"name": name, "place_id": pid, "country": country,
                              "type": typ, "score": round(sc, 3), "hit": hit,
                              "live": live})
        if best:
            done[sid] = best[1]
            json.dump(done, open(DEST, "w"), ensure_ascii=False, indent=1)
            print(f"OK {sid} -> {best[1]['place_id']} score={best[1]['score']}", flush=True)
        else:
            print(f"?? unresolved {sid} {name}", flush=True)


if __name__ == "__main__":
    main()
