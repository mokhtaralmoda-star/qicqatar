import sys, json
from playwright.sync_api import sync_playwright
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
cases=[("qatar/doha","153622","لندن",8),("qatar/doha","762279","باريس",8),("qatar/doha","229679","أنطاليا",2)]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path="/root/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome",args=["--no-sandbox"])
    p=b.new_context(user_agent=UA,locale="ar").new_page()
    for slug,dest,name,adults in cases:
        url=(f"http://localhost:5199/ar/travel/hotels/{slug}?checkin_date=2026-12-11&checkout_date=2026-12-25"
             f"&qty_adults={adults}&qty_children=0&destination={name}&destid={dest}")
        p.goto(url,wait_until="load",timeout=60000)
        p.wait_for_timeout(4000)
        for _ in range(6):
            p.mouse.wheel(0,20000); p.wait_for_timeout(700)
        cards=p.locator("[data-local-hotels-more]").count()
        n=p.locator(".hotel-card").count()
        head=p.locator("h1, h2").first.inner_text() if p.locator("h1, h2").count() else ""
        first=p.locator(".hotel-card").first.inner_text().replace("\n"," | ")[:120] if p.locator("article").count() else ""
        print(f"{name} {adults}g cards={n} head={head!r} first={first!r}")
    b.close()
