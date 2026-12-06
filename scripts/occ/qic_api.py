"""Shared helpers for capturing QIC hotel availability snapshots.

The public listing endpoint requires the analytics session cookie
(CARQICINSUREDSESSIONID) that qic.online sets on its own domain; we mint one
from the public events endpoint and reuse it for read-only POSTs.
"""
import json
import time
import urllib.request
import urllib.error
from http.cookiejar import CookieJar

API = "https://api-ni.qic.online/travel/api/v1/web/hotels/list"
EVENTS = "https://qic.online/api/v2/events/?action=pushevent"
UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


class Client:
    def __init__(self):
        self.jar = CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.jar)
        )
        self._mint()

    def _mint(self):
        req = urllib.request.Request(
            EVENTS,
            headers={"User-Agent": UA, "Origin": "https://qic.online",
                     "Referer": "https://qic.online/ar"},
        )
        with self.opener.open(req, timeout=30) as resp:
            resp.read()
        names = [c.name for c in self.jar]
        if "CARQICINSUREDSESSIONID" not in names:
            raise RuntimeError("session cookie not issued: %s" % names)

    def list_page(self, place_id, checkin, checkout, adults, children, page=1,
                  limit=100, sort="best", tries=4):
        body = json.dumps({
            "checkin_date": checkin,
            "checkout_date": checkout,
            "occupancy": [{"adults": adults, "childs": children}],
            "place_id": str(place_id),
            "sort": [{"key": sort, "order": "asc"}],
        }).encode()
        url = f"{API}?page={page}&limit={limit}"
        for attempt in range(tries):
            req = urllib.request.Request(
                url, data=body, method="POST",
                headers={
                    "Content-Type": "application/json",
                    "Source-ID": "1",
                    "Qic-Product-Code": "hotels",
                    "language": "ar",
                    "Origin": "https://qic.online",
                    "Referer": "https://qic.online/",
                    "User-Agent": UA,
                },
            )
            try:
                with self.opener.open(req, timeout=45) as resp:
                    payload = json.load(resp)
            except urllib.error.HTTPError as exc:
                if exc.code in (401, 403):
                    self._mint()
                    continue
                if exc.code == 429 or exc.code >= 500:
                    time.sleep(2.0 * (attempt + 1))
                    continue
                raise
            except (urllib.error.URLError, TimeoutError):
                time.sleep(1.5 * (attempt + 1))
                continue
            if payload.get("errorCode") == "UNAUTHORIZED":
                self._mint()
                continue
            if payload.get("errorCode") == "REQUEST_INVALID":
                raise RuntimeError(payload)
            return payload.get("response") or {}
        raise RuntimeError(f"listing failed for {place_id} {adults}_{children} p{page}")


def collect(client, place_id, checkin, checkout, adults, children, cap=3000):
    """All hotels for one occupancy, in the source 'best' order."""
    out = []
    page = 1
    total = None
    while True:
        resp = client.list_page(place_id, checkin, checkout, adults, children,
                                page=page, limit=100)
        hotels = resp.get("hotels") or []
        total = resp.get("total", total)
        for h in hotels:
            rate = h.get("rate") or {}
            total_rate = rate.get("total_rate")
            if not h.get("property_id") or not isinstance(total_rate, (int, float)):
                continue
            before = rate.get("price_before_discount")
            disc = rate.get("discount_percent")
            out.append([
                h["property_id"],
                round(float(total_rate), 2),
                round(float(before), 2) if isinstance(before, (int, float)) else None,
                int(disc) if isinstance(disc, (int, float)) and disc > 0 else None,
                bool(rate.get("is_hot_deal")),
            ])
        if not hotels or len(out) >= cap:
            break
        if total is not None and page * 100 >= total:
            break
        page += 1
        if page > 60:
            break
    return out, total
