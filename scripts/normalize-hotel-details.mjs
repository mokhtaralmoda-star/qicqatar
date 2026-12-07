import fs from "node:fs";
import path from "node:path";

const RESULTS_DIR = "client/src/lib/product-controls";
const DETAILS_DIR = "client/public/qic-product-assets/hotels-doha/details";
const POLICY_HTML =
  "<ul><li>عند تسجيل الوصول، يلزَم تقديم بطاقة هوية شخصية صادرة عن جهة حكوميّة.</li><li>تقبل هذه المنشأة بطاقات الائتمان.</li><li>تخضع الطلبات الخاصة لمدى التوفر وقت تسجيل الوصول.</li><li>قد يتم تطبيق رسوم على إقامة شخص إضافي.</li></ul>";

const amenityType = name => {
  if (/واي ?فاي|انترنت|إنترنت|wi-?fi/i.test(name)) return "wifi";
  if (/غسيل|مغسلة/i.test(name)) return "laundry";
  if (/مصعد|أسانسير/i.test(name)) return "elevator";
  if (/استقبال|24/i.test(name)) return "24h_reception";
  if (/فطور|إفطار|افطار/i.test(name)) return "breakfast_paid";
  if (/تخزين|حقيبة|أمتعة/i.test(name)) return "Luggage Storage";
  return "other";
};

const summaries = new Map();
for (const f of fs.readdirSync(RESULTS_DIR)) {
  if (!/^hotels-results-\d+\.json$/.test(f)) continue;
  const data = JSON.parse(fs.readFileSync(path.join(RESULTS_DIR, f), "utf8"));
  for (const h of data.hotels || []) if (!summaries.has(h.id)) summaries.set(h.id, h);
}

const list = v => (Array.isArray(v) ? v : []);
let fixed = 0;
for (const f of fs.readdirSync(DETAILS_DIR)) {
  if (!f.endsWith(".json")) continue;
  const file = path.join(DETAILS_DIR, f);
  const d = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!d || typeof d !== "object" || !("id" in d)) continue;
  const h = summaries.get(d.id) || {};
  const before = JSON.stringify(d);
  const city = h.city || d.address || "";

  d.images = list(d.images);
  d.amenities = list(d.amenities)
    .map(a => (Array.isArray(a) ? a : typeof a === "string" ? [a, amenityType(a)] : null))
    .filter(a => a && a[0]);
  d.highlights = list(d.highlights).filter(Array.isArray);
  if (!d.highlights.length && city)
    d.highlights = [
      ["headline", "في " + city],
      ["location", "يقع " + d.name + " في " + city + (h.dist ? "، على بُعد " + h.dist + " كم من موقع بحثك." : ".")],
    ];
  d.policies = list(d.policies).filter(Array.isArray);
  if (!d.policies.length) d.policies = [["check_in_instructions", POLICY_HTML]];
  if (!d.ratings || typeof d.ratings !== "object") {
    const s = h.score || null;
    d.ratings = { user: s, count: h.reviews || 0, amenities: s, condition: s, service: s, comfort: s, cleanliness: s };
  }
  d.reviews = list(d.reviews);
  d.rooms = list(d.rooms).map(r => ({
    ...r,
    imgs: list(r.imgs),
    amen: list(r.amen).map(a => (Array.isArray(a) ? a[0] : a)).filter(a => typeof a === "string"),
    ref: list(r.ref),
    non: list(r.non),
  }));

  const after = JSON.stringify(d);
  if (after !== before) {
    fs.writeFileSync(file, after, "utf8");
    fixed++;
  }
}
console.log(`hotel details normalized: ${fixed}`);
