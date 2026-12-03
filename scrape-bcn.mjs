import fs from 'node:fs';
import path from 'node:path';
const DIR = 'client/src/lib/product-controls';
const UA = 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/158.0.0.0 Mobile Safari/537.36';
const SEED = 'https://qic.online/ar/travel/hotels/spain/barcelona';
const API = 'https://api-ni.qic.online/travel/api/v1/web/hotels/list';
const jar = new Map();
const keep = r => { const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; for (const c of sc) { const q = c.split(';')[0]; const i = q.indexOf('='); if (i > 0) jar.set(q.slice(0, i), q.slice(i + 1)); } };
const harvest = async () => { jar.clear(); await fetch(SEED, { headers: { 'user-agent': UA, accept: 'text/html' } }).then(keep); };
const H = () => ({ 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', origin: 'https://qic.online', referer: SEED, language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1', cookie: [...jar].map(([k, v]) => k + '=' + v).join('; ') });
const sleep = ms => new Promise(r => setTimeout(r, ms));

const base = JSON.parse(fs.readFileSync(path.join(DIR, 'hotels-results-doha.json'), 'utf8'));
const ICON = new Set(Object.keys(base.icons || {}));
const chains = JSON.parse(fs.readFileSync(path.join(DIR, 'hotels-results-239450.json'), 'utf8')).chains || [];
const guess = n => {
  if (/واي ?فاي|انترنت|إنترنت|wi-?fi/i.test(n)) return 'wifi';
  if (/غسيل|مغسلة/i.test(n)) return 'laundry';
  if (/مصعد|أسانسير/i.test(n)) return 'elevator';
  if (/استقبال|24/i.test(n)) return '24h_reception';
  if (/فطور|إفطار|افطار/i.test(n)) return 'breakfast_free';
  if (/تخزين|حقيبة|أمتعة/i.test(n)) return 'Luggage Storage';
  return 'other';
};
const map = h => {
  const rate = h.rate || {};
  const nightly = Number(rate.total_rate_per_night || 0);
  if (!h.property_id || !nightly) return null;
  const big = (h.image && (h.image.extra_large || h.image.large)) || [];
  const imgs = big.slice(0, 3);
  return {
    id: String(h.property_id), name: h.name, city: (h.address && h.address.city) || 'برشلونة',
    stars: Number(h.star_rating || 0), score: h.guest_rating ? Number(h.guest_rating) : null,
    reviews: h.reviews_count ? Number(h.reviews_count) : null, dist: Number(h.distance || 0), nightly,
    beforeNightly: rate.price_before_discount ? Math.round((rate.price_before_discount / 2) * 100) / 100 : null,
    discount: Number(rate.discount_percent || 0), imgs,
    ams: (h.amenities || []).slice(0, 3).map(a => [a.name, ICON.has(guess(a.name)) ? guess(a.name) : 'other']),
    more: Math.max(0, big.length - imgs.length), chains: [],
  };
};

const hotels = [];
await harvest();
for (let page = 1; page <= 3; page++) {
  let rows = null;
  for (let a = 0; a < 8; a++) {
    const body = JSON.stringify({ checkin_date: '2026-12-10', checkout_date: '2026-12-12', lat: 41.3874, long: 2.1686, occupancy: [{ adults: 2, childs: 0 }], radius: 20, sort: [{ key: 'best', order: 'asc' }] });
    const r = await fetch(API + '?page=' + page + '&limit=20', { method: 'POST', headers: H(), body });
    if (r.status === 200) { const j = await r.json(); rows = j.response.hotels || []; break; }
    if (r.status === 401) await harvest();
    await sleep(1200);
  }
  if (!rows) { console.log('PAGE_FAIL', page); break; }
  for (const h of rows) { const m = map(h); if (m) hotels.push(m); }
  if (rows.length < 20) break;
  await sleep(400);
}
fs.writeFileSync(path.join(DIR, 'hotels-results-208202.json'), JSON.stringify({ chains, nights: 2, icons: base.icons, svg: base.svg, hotels }), 'utf8');
console.log('BCN', hotels.length);