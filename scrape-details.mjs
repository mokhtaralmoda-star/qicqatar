import fs from 'node:fs';
import path from 'node:path';
const DIR = 'client/src/lib/product-controls';
const OUT = 'client/public/qic-product-assets/hotels-doha/details';
const API = 'https://api-ni.qic.online/travel/api/v1/web/hotels';
const SEED = 'https://qic.online/ar/travel/hotels/jordan/amman';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const CHECKIN = '2026-12-10';
const CHECKOUT = '2026-12-12';

const skip = new Set(Object.keys(JSON.parse(fs.readFileSync('client/src/lib/hotels-doha-ids.json', 'utf8'))));
const base = JSON.parse(fs.readFileSync(path.join(DIR, 'hotels-results-doha.json'), 'utf8'));
const ICON = new Set(Object.keys(base.icons || {}));
const guess = n => {
  if (/واي ?فاي|انترنت|إنترنت|wi-?fi/i.test(n)) return 'wifi';
  if (/غسيل|مغسلة/i.test(n)) return 'laundry';
  if (/مصعد|أسانسير/i.test(n)) return 'elevator';
  if (/استقبال|24/i.test(n)) return '24h_reception';
  if (/فطور|إفطار|افطار/i.test(n)) return 'breakfast_free';
  if (/تخزين|حقيبة|أمتعة/i.test(n)) return 'Luggage Storage';
  return 'other';
};

const ids = [];
const seen = new Set();
for (const f of fs.readdirSync(DIR)) {
  if (!/^hotels-results-\d+\.json$/.test(f)) continue;
  for (const h of JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8')).hotels || []) {
    if (skip.has(h.id) || seen.has(h.id)) continue;
    seen.add(h.id);
    ids.push(h.id);
  }
}
console.log('TO_SCRAPE', ids.length);

const jar = new Map();
const keep = r => { const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; for (const c of sc) { const q = c.split(';')[0]; const i = q.indexOf('='); if (i > 0) jar.set(q.slice(0, i), q.slice(i + 1)); } };
const harvest = async () => { jar.clear(); await fetch(SEED, { headers: { 'user-agent': UA, accept: 'text/html' } }).then(keep); };
const H = () => ({ 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', origin: 'https://qic.online', language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1', cookie: [...jar].map(([k, v]) => k + '=' + v).join('; ') });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, opts) {
  for (let a = 0; a < 4; a++) {
    const r = await fetch(url, opts);
    if (r.status === 200) return r.json();
    if (r.status === 401) { await harvest(); continue; }
    await sleep(700);
  }
  return null;
}

const rateOf = r => {
  const p = r.rates || {};
  return {
    x: r.extras || [], b: r.amenities || [],
    cp: (r.cancellation_policy || []).map(c => [c.start, c.end, c.estimate_amount, c.currency]),
    base: p.base_rate ?? null, bpn: p.base_rate_per_night ?? null, tax: p.tax_and_fees ?? 0,
    tot: p.total_rate ?? 0, before: p.price_before_discount ?? null, disc: p.discount_percent ?? null,
    hot: !!p.is_hot_deal, cur: p.currency || 'QAR', diff: r.total_rate_difference ?? 0,
  };
};

async function scrape(id) {
  const d = await get(API + '/' + encodeURIComponent(id), { headers: H() });
  const R = d && d.response;
  if (!R) return 0;
  const roomsBody = JSON.stringify({ checkin_date: CHECKIN, checkout_date: CHECKOUT, occupancy: [{ adults: 2, childs: 0 }] });
  const rooms = await get(API + '/' + encodeURIComponent(id) + '/availableRooms', { method: 'POST', headers: H(), body: roomsBody });
  const rev = await get(API + '/' + encodeURIComponent(id) + '/hotelReviews', { headers: H() });
  const ams = (R.amenities || []).slice().sort((a, b) => (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0))
    .map(a => [a.name, ICON.has(guess(a.name)) ? guess(a.name) : null]);
  const rt = R.ratings || {};
  const out = {
    id: R.property_id || id,
    name: R.name,
    stars: rt.star_rating ?? null,
    address: [R.address && R.address.line_1, R.address && R.address.city, R.address && R.address.country, R.address && R.address.postal_code].filter(Boolean).join(', '),
    lat: (R.location && R.location.lat) ?? null,
    lng: (R.location && R.location.long) ?? null,
    images: (R.images && (R.images.extra_large || R.images.large)) || [],
    amenities: ams,
    highlights: (R.highlights || []).map(h => [h.type, h.description]),
    policies: (R.policies || []).map(p => [p.type || 'check_in_instructions', p.description]),
    ratings: {
      user: rt.user_rating ?? null, count: rt.reviews_count ?? 0, amenities: rt.amenities ?? null,
      condition: rt.condition ?? null, service: rt.service ?? null, comfort: rt.comfort ?? null, cleanliness: rt.cleanliness ?? null,
    },
    reviews: ((rev && rev.response && rev.response.reviews) || []).map(v => ({
      d: v.date_submitted ?? null, r: v.rating ?? null, n: v.reviewer_name || '', t: v.text || '',
      c: v.travel_companion ?? null, p: v.title ?? null, s: v.verification_source ?? null,
      m: (v.management_responses || []).map(m => [m.date ?? null, m.text || '']),
    })),
    nights: 2,
    checkin: CHECKIN,
    rooms: ((rooms && rooms.response && rooms.response.rooms) || []).map(r => ({
      name: r.name, sleeps: r.sleeps ?? null, area: r.area_meters ?? null, avail: r.availability ?? 0,
      imgs: (r.images && (r.images.extra_large || r.images.large)) || [],
      amen: r.amenities || [],
      ref: (r.refundable_rates || []).map(rateOf),
      non: (r.non_refundable_rates || []).map(rateOf),
    })),
  };
  fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify(out), 'utf8');
  return out.rooms.length;
}

await harvest();
let done = 0, ok = 0, roomsTotal = 0;
const queue = ids.slice();
async function worker() {
  while (queue.length) {
    const id = queue.shift();
    try {
      const n = await scrape(id);
      done++; ok++; roomsTotal += n;
      if (done % 25 === 0) console.log(done + '/' + ids.length, 'rooms', roomsTotal);
    } catch (e) { done++; console.log('FAIL', id, e.message); }
    await sleep(120);
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);
console.log('DONE', ok, 'ROOMS', roomsTotal);