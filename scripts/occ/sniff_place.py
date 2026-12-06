"""Read the place_id the original site itself sends for a destination page.

The site's own listing call carries the resolved place_id, so opening the
destination URL in a real browser and logging the POST body is the ground truth
for destinations whose catalog id does not match the API namespace.

Usage: python3 sniff_place.py <destid> <country-slug> <city-slug> [more triples]
"""
import json
import sys

from playwright.sync_api import sync_playwright

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")


def sniff(page, destid, country, city):
    bodies = []
    page.on("request", lambda req: bodies.append(req.post_data)
            if "hotels/list" in req.url and req.method == "POST" else None)
    url = (f"https://qic.online/ar/travel/hotels/{country}/{city}?destid={destid}"
           "&checkin_date=2026-12-11&checkout_date=2026-12-25"
           "&qty_adults=2&qty_children=0")
    page.goto(url, wait_until="domcontentloaded", timeout=60000)
    page.wait_for_timeout(9000)
    for body in bodies:
        try:
            data = json.loads(body)
        except Exception:  # noqa: BLE001
            continue
        if data.get("place_id"):
            return data["place_id"]
    return None


def main():
    args = sys.argv[1:]
    out = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path="/root/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome",
            args=["--no-sandbox"])
        ctx = browser.new_context(user_agent=UA, locale="ar")
        page = ctx.new_page()
        for i in range(0, len(args), 3):
            destid, country, city = args[i], args[i + 1], args[i + 2]
            try:
                place = sniff(page, destid, country, city)
            except Exception as exc:  # noqa: BLE001
                print(f"{destid} ERR {exc}", flush=True)
                continue
            print(f"{destid} -> {place}", flush=True)
            if place:
                out[destid] = place
        browser.close()
    json.dump(out, open("sniffed.json", "w"), indent=1)


if __name__ == "__main__":
    main()
