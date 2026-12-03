import fs from 'node:fs';
import path from 'node:path';
const DIR = 'client/src/lib/product-controls';
const UA = 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/158.0.0.0 Mobile Safari/537.36';
const SEED = 'https://qic.online/ar/travel/hotels/jordan/amman';
const API = 'https://api-ni.qic.online/travel/api/v1/web/hotels/list';
const CHECKIN = '2026-12-10';
const CHECKOUT = '2026-12-12';
const NIGHTS = 2;

const jar = new Map();
const keep = r => { const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; for (const c of sc) { const p = c.split(';')[0]; const i = p.indexOf('='); if (i > 0) jar.set(p.slice(0, i), p.slice(i + 1)); } };
const cookie = () => [...jar].map(([k, v]) => k + '=' + v).join('; ');
const harvest = async () => { jar.clear(); await fetch(SEED, { headers: { 'user-agent': UA, accept: 'text/html' } }).then(keep); };
const H = () => ({ 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', origin: 'https://qic.online', referer: SEED, language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1', cookie: cookie() });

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
const cat = JSON.parse(fs.readFileSync(path.join(DIR, 'hotels-destinations.json'), 'utf8'));
const fileOf = id => path.join(DIR, 'hotels-results-' + id + '.json');
const isEmpty = id => !fs.existsSync(fileOf(id)) || (JSON.parse(fs.readFileSync(fileOf(id), 'utf8')).hotels || []).length === 0;

const ORDER = ['city', 'state', 'pointofinterest', 'property'];
const picks = [];
for (const list of Object.values(cat.ar.keys)) {
  const rows = list.map(i => cat.ar.entries[i]).filter(Boolean);
  let c = null;
  for (const t of ORDER) { c = rows.find(r => r[4] === t); if (c) break; }
  if (c && isEmpty(c[0])) picks.push({ id: c[0], name: c[1], lat: c[5], long: c[6] });
}
console.log('TO_FIX', picks.length, JSON.stringify(picks.map(p => p.name)));

function mapHotel(h, d) {
  const rate = h.rate || {};
  const nightly = Number(rate.total_rate_per_night || 0);
  if (!h.property_id || !nightly) return null;
  const big = (h.image && (h.image.extra_large || h.image.large)) || [];
  const imgs = big.slice(0, 3);
  const ams = (h.amenities || []).slice().sort((a, b) => (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0)).slice(0, 3)
    .map(a => [a.name, ICON.has(guess(a.name)) ? guess(a.name) : 'other']);
  return {
    id: String(h.property_id), name: h.name, city: (h.address && h.address.city) || d.name,
    stars: Number(h.star_rating || 0), score: h.guest_rating ? Number(h.guest_rating) : null,
    reviews: h.reviews_count ? Number(h.reviews_count) : null, dist: Number(h.distance || 0), nightly,
    beforeNightly: rate.price_before_discount ? Math.round((rate.price_before_discount / NIGHTS) * 100) / 100 : null,
    discount: Number(rate.discount_percent || 0), imgs, ams,
    more: Math.max(0, big.length - imgs.length), chains: [],
  };
}

const allChains = JSON.parse(fs.readFileSync(path.join(DIR, 'hotels-results-239450.json'), 'utf8')).chains || [];
await harvest();
for (const d of picks) {
  const hotels = [];
  for (let page = 1; page <= 3; page++) {
    const body = JSON.stringify({ checkin_date: CHECKIN, checkout_date: CHECKOUT, lat: d.lat, long: d.long, occupancy: [{ adults: 2, childs: 0 }], radius: 60, sort: [{ key: 'best', order: 'asc' }] });
    let j = null;
    for (let a = 0; a < 3; a++) {
      const r = await fetch(API + '?page=' + page + '&limit=20', { method: 'POST', headers: H(), body });
      if (r.status === 200) { j = await r.json(); break; }
      if (r.status === 401) { await harvest(); continue; }
      await new Promise(x => setTimeout(x, 800));
    }
    const rows = j && j.response && j.response.hotels;
    if (!rows) break;
    for (const h of rows) { const m = mapHotel(h, d); if (m) hotels.push(m); }
    if (rows.length < 20) break;
    await new Promise(x => setTimeout(x, 200));
  }
  fs.writeFileSync(fileOf(d.id), JSON.stringify({ chains: allChains, nights: NIGHTS, icons: base.icons, svg: base.svg, hotels }), 'utf8');
  console.log('FIXED', d.id, hotels.length, d.name);
  await new Promise(x => setTimeout(x, 300));
}