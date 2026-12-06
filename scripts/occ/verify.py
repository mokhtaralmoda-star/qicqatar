"""Compare the rendered results heading with the captured occupancy data."""
import json
import os
import re
import sys

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OCC = os.path.join(ROOT, "client", "public", "qic-product-assets", "hotels-occ")
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")

CASES = [
    ("153622", "لندن", 8, 0),
    ("153622", "لندن", 2, 0),
    ("237027", "دبي", 8, 0),
    ("141104", "القاهرة", 8, 0),
    ("65974", "نيويورك", 8, 0),
    ("762279", "باريس", 4, 0),
    ("229679", "أنطاليا", 2, 2),
    ("262933", "طوكيو", 6, 0),
    ("243940", "سنغافورة", 2, 0),
    ("406896", "بالي", 8, 0),
]


def fallbacks(key):
    a0, c0 = map(int, key.split("_"))
    out = []

    def push(a, c):
        if a < 1 or c < 0:
            return
        k = f"{a}_{c}"
        if k not in out:
            out.append(k)

    push(a0, c0)
    for c in range(c0 - 1, -1, -1):
        push(a0, c)
    for a in range(a0 - 1, 0, -1):
        push(a, c0)
    push(2, 0)
    return out


def expected(dest, adults, children):
    for key in fallbacks(f"{adults}_{children}"):
        path = os.path.join(OCC, dest, f"{key}.json")
        if os.path.exists(path):
            return len(json.load(open(path))["rows"]), key
    path = os.path.join(OCC, dest, "catalog.json")
    if os.path.exists(path):
        return len(json.load(open(path))["hotels"]), "catalog"
    return None, None


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path="/root/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome",
            args=["--no-sandbox", "--disable-dev-shm-usage"])
        ok = 0
        for dest, name, adults, children in CASES:
            ctx = browser.new_context(user_agent=UA, locale="ar")
            page = ctx.new_page()
            want, key = expected(dest, adults, children)
            url = (f"http://localhost:5199/ar/travel/hotels/qatar/doha?"
                   f"checkin_date=2026-12-11&checkout_date=2026-12-25"
                   f"&qty_adults={adults}&qty_children={children}"
                   f"&destination={name}&destid={dest}")
            page.goto(url, wait_until="load", timeout=60000)
            page.wait_for_timeout(3500)
            head = page.locator("h1, h2").first.inner_text()
            m = re.search(r"([\d,]+)", head)
            got = int(m.group(1).replace(",", "")) if m else -1
            first = page.locator(".hotel-card").first
            price = first.inner_text().split("\n")[0] if first.count() else ""
            flag = "OK " if got == want else "BAD"
            if got == want:
                ok += 1
            print(f"{flag} {name} {adults}+{children} file={key} want={want} got={got} "
                  f"| {head.strip()} | {price}", flush=True)
            ctx.close()
        print(f"{ok}/{len(CASES)} match", flush=True)
        browser.close()


if __name__ == "__main__":
    main()
