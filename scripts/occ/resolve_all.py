"""Resolve every snapshot capture id to the real API place_id.

Snapshot files are keyed by the site's destination id (hotels-results-<id>.json)
but the listing API wants a place_id, and the two differ (London: capture 153622,
place 467211). The destination catalog carries candidates by Arabic name, so we
probe each candidate against the live API and keep the one whose hotel ids
overlap the snapshot.

Probing is done at 8 adults first because those pages are much cheaper than the
2-adult ones (2.5-8s vs ~13s) and the snapshot holds the full 2-adult list, so a
correct city still scores ~1.0. Small destinations fall back to a 2-adult page.

Resumable: results are merged into destinations.json after every destination.

Usage: python3 resolve_all.py [captureId ...]
"""
import json
import os
import sys
import time

from qic_api import Client, collect

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PC = os.path.join(ROOT, "client", "src", "lib", "product-controls")
HERE = os.path.dirname(os.path.abspath(__file__))
DEST = os.path.join(HERE, "destinations.json")
CHECKIN, CHECKOUT = "2026-12-11", "2026-12-25"

ALIASES = {
    "ميونخ": ["ميونخ (وضا حيها)", "ميونخهاوزن", "ميونيخ"],
    "المالديف": ["جزر المالديف", "مالديف"],
}


def load():
    index = json.load(open(os.path.join(PC, "hotels-results-index.json")))
    catalog = json.load(open(os.path.join(PC, "hotels-destinations.json")))["ar"]["entries"]
    canon = {}
    for name, sid in index.items():
        if sid not in canon or len(name) < len(canon[sid]):
            canon[sid] = name
    by_name = {}
    for pid, name, country, state, typ, lat, long, icon in catalog:
        by_name.setdefault(name, []).append((pid, country, typ, lat, long))
    return canon, by_name, catalog


def candidates(name, by_name, catalog):
    """Candidate place ids for a destination name.

    `property` entries are individual hotels; the API accepts them as place_id
    and returns a small radius around that hotel, which scores well on overlap
    but is not the city listing. They are only used when no area entry exists.
    """
    names = [name] + ALIASES.get(name, [])
    out = []
    seen = set()
    for n in names:
        for row in by_name.get(n, []):
            if row[0] not in seen:
                seen.add(row[0])
                out.append(row)
    if not out:
        for pid, cname, country, state, typ, lat, long, icon in catalog:
            if name and (name in cname or cname in name) and pid not in seen:
                seen.add(pid)
                out.append((pid, country, typ, lat, long))
    areas = [row for row in out if row[2] != "property"]
    return areas or out


def probe(client, place_id, snap_ids, adults, children, cap=100):
    rows, total = collect(client, place_id, CHECKIN, CHECKOUT, adults, children, cap=cap)
    hit = sum(1 for r in rows if r[0] in snap_ids)
    return len(rows), hit, total


def resolve_one(client, sid, name, cands, snap_ids):
    scored = []
    for pid, country, typ, lat, long in cands:
        try:
            live, hit, total = probe(client, pid, snap_ids, 8, 0)
        except Exception as exc:  # noqa: BLE001
            print(f"   {sid} {pid} probe err {exc}", flush=True)
            continue
        if live < 3:
            try:
                live, hit, total = probe(client, pid, snap_ids, 2, 0)
            except Exception as exc:  # noqa: BLE001
                print(f"   {sid} {pid} probe2 err {exc}", flush=True)
                continue
        score = hit / max(1, live)
        print(f"   {sid} {name} cand={pid} {country}/{typ} live={live} hit={hit} "
              f"score={score:.2f}", flush=True)
        scored.append({"place_id": pid, "country": country, "type": typ,
                       "score": round(score, 3), "hit": hit, "live": live,
                       "total": total, "lat": lat, "long": long})
    scored.sort(key=lambda r: (r["score"], r["total"] or 0, r["hit"]), reverse=True)
    if not scored or scored[0]["score"] < 0.5:
        for cand in scored[:3]:
            try:
                live, hit, total = probe(client, cand["place_id"], snap_ids, 2, 0)
            except Exception:  # noqa: BLE001
                continue
            score = hit / max(1, live)
            print(f"   {sid} {name} retry={cand['place_id']} live={live} hit={hit} "
                  f"score={score:.2f}", flush=True)
            if (score, hit) > (cand["score"], cand["hit"]):
                cand.update(score=round(score, 3), hit=hit, live=live, total=total)
        scored.sort(key=lambda r: (r["score"], r["total"] or 0, r["hit"]), reverse=True)
    if not scored or scored[0]["score"] <= 0:
        return None
    best = scored[0]
    return {"name": name, **{k: best[k] for k in
            ("place_id", "country", "type", "score", "hit", "live")}}


def main():
    canon, by_name, catalog = load()
    done = json.load(open(DEST)) if os.path.exists(DEST) else {}
    only = set(sys.argv[1:])
    client = None
    pending = [sid for sid in sorted(canon) if sid not in done or sid in only]
    print(f"{len(canon)} capture ids, {len(pending)} to resolve", flush=True)
    for sid in pending:
        name = canon[sid]
        path = os.path.join(PC, f"hotels-results-{sid}.json")
        if not os.path.exists(path):
            print(f"!! no snapshot for {sid} {name}", flush=True)
            continue
        snap = json.load(open(path))
        snap_ids = {h["id"] for h in snap["hotels"]}
        cands = candidates(name, by_name, catalog)
        if not cands:
            print(f"!! no candidates for {sid} {name}", flush=True)
            continue
        if client is None:
            client = Client()
        started = time.time()
        print(f"== {sid} {name} ({len(cands)} candidates)", flush=True)
        try:
            found = resolve_one(client, sid, name, cands, snap_ids)
        except Exception as exc:  # noqa: BLE001
            print(f"!! {sid} failed: {exc}", flush=True)
            found = None
        if found:
            done[sid] = found
            json.dump(done, open(DEST, "w"), ensure_ascii=False, indent=1)
            print(f"OK {sid} -> {found['place_id']} score={found['score']} "
                  f"({time.time() - started:.1f}s)", flush=True)
        else:
            print(f"?? unresolved {sid} {name}", flush=True)
    print(f"resolved {len(done)}/{len(canon)}", flush=True)


if __name__ == "__main__":
    main()
