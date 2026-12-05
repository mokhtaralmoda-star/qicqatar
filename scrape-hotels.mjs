import fs from 'node:fs';
import path from 'node:path';

const UA = 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/158.0.0.0 Mobile Safari/537.36';
const DIR = 'client/src/lib/product-controls';
const SEED = 'https://qic.online/ar/travel/hotels/jordan/amman';
const API = 'https://api-ni.qic.online/travel/api/v1/web/hotels/list';
const CHECKIN = '2026-12-11';
const CHECKOUT = '2027-01-01';
const NIGHTS = 21;
const LIMIT = 100;
const MAX_PAGES = 60;

const jar = new Map();
const keep = r => { const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; for (const c of sc) { const p = c.split(';')[0]; const i = p.indexOf('='); if (i > 0) jar.set(p.slice(0, i), p.slice(i + 1)); } };
const cookie = () => [...jar].map(([k, v]) => k + '=' + v).join('; ');
async function harvest() {
  jar.clear();
  await fetch(SEED, { headers: { 'user-agent': UA, accept: 'text/html' } }).then(keep);
}
const H = () => ({ 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', origin: 'https://qic.online', referer: SEED, language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1', cookie: cookie() });

const baseFile = path.join(DIR, 'hotels-results-doha.json');
const base = JSON.parse(fs.readFileSync(baseFile, 'utf8'));
const ICON = new Set(Object.keys(base.icons || {}));
const chainsSet = new Set(base.chains || []);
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
const seen = new Set();
const picks = [];
for (const list of Object.values(cat.ar.keys)) {
  const rows = list.map(i => cat.ar.entries[i]).filter(Boolean);
  const c = rows.find(r => r[4] === 'city');
  if (!c || seen.has(c[0])) continue;
  seen.add(c[0]);
  picks.push({ id: c[0], name: c[1], lat: c[5], long: c[6] });
}
if (process.env.ONLY) {
  const keepIds = new Set(process.env.ONLY.split(','));
  for (let i = picks.length - 1; i >= 0; i--) if (!keepIds.has(picks[i].id)) picks.splice(i, 1);
}
console.log('DESTINATIONS', picks.length);

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function listPage(d, page, radius) {
  const body = JSON.stringify({ checkin_date: CHECKIN, checkout_date: CHECKOUT, lat: d.lat, long: d.long, occupancy: [{ adults: 2, childs: 0 }], radius: radius, sort: [{ key: 'best', order: 'asc' }] });
  const delays = [3000, 7000, 15000];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      const r = await fetch(API + '?page=' + page + '&limit=' + LIMIT, { method: 'POST', headers: H(), body });
      if (r.status === 200) return r.json();
      if (r.status === 401) { await harvest(); await sleep(1500); continue; }
      if (r.status === 400 && attempt < delays.length) { console.log('   400 retry', page, 'in', delays[attempt]); await harvest(); await sleep(delays[attempt]); continue; }
      if (r.status >= 500 && attempt < delays.length) { await sleep(delays[attempt]); continue; }
      return null;
    } catch (e) {
      if (attempt >= delays.length) return null;
      await sleep(delays[attempt]);
    }
  }
  return null;
}

function mapHotel(h, d) {
  const rate = h.rate || {};
  const nightly = Number(rate.total_rate_per_night || 0);
  if (!h.property_id || !nightly) return null;
  const big = h.image && (h.image.extra_large || h.image.large) || [];
  const imgs = big.slice(0, 3);
  const ams = (h.amenities || [])
    .slice()
    .sort((a, b) => (b.is_favorite ? 1 : 0) - (a.is_favorite ? 1 : 0))
    .slice(0, 3)
    .map(a => [a.name, ICON.has(guess(a.name)) ? guess(a.name) : 'other']);
  return {
    id: String(h.property_id),
    name: h.name,
    city: (h.address && h.address.city) || d.name,
    stars: Number(h.star_rating || 0),
    score: h.guest_rating ? Number(h.guest_rating) : null,
    reviews: h.reviews_count ? Number(h.reviews_count) : null,
    dist: Number(h.distance || 0),
    nightly,
    beforeNightly: rate.price_before_discount ? Math.round((rate.price_before_discount / NIGHTS) * 100) / 100 : null,
    discount: Number(rate.discount_percent || 0),
    imgs,
    ams,
    more: Math.max(0, big.length - imgs.length),
    chains: [],
  };
}

async function scrapeOnce(d) {
  let hotels = [];
  for (const radius of (process.env.RADIUS ? process.env.RADIUS.split(',').map(Number) : [80, 40, 20, 10])) {
    hotels = [];
    let maxPages = MAX_PAGES;
    for (let page = 1; page <= maxPages; page++) {
      if (page % 10 === 0) console.log('   page', page, '/', maxPages, d.id);
      const j = await listPage(d, page, radius);
      const rows = j && j.response && j.response.hotels;
      if (!rows || !rows.length) break;
      if (page === 1 && j.response.total) {
        maxPages = Math.min(MAX_PAGES, Math.ceil(j.response.total / LIMIT));
        console.log('   total', j.response.total, 'pages', maxPages, 'radius', radius);
      }
      for (const ch of j.response.chains || []) chainsSet.add(typeof ch === 'string' ? ch : ch.name);
      for (const h of rows) {
        const m = mapHotel(h, d);
        if (m) hotels.push(m);
      }
      if (rows.length < LIMIT) break;
      await sleep(250);
    }
    if (hotels.length) break;
    await sleep(1200);
  }
  return hotels;
}

async function scrape(d) {
  let hotels = [];
  for (let round = 0; round < 2; round++) {
    hotels = await scrapeOnce(d);
    if (hotels.length) break;
    if (round < 2) { console.log('   empty, cooling 180s', d.id); await sleep(60000); await harvest(); }
  }
  const out = { chains: [], nights: NIGHTS, icons: base.icons, svg: base.svg, hotels };
  fs.writeFileSync(path.join(DIR, 'hotels-results-' + d.id + '.json'), JSON.stringify(out), 'utf8');
  return hotels.length;
}

await harvest();
let done = 0, total = 0;
const queue = picks.slice();
async function worker() {
  while (queue.length) {
    const d = queue.shift();
    try {
      const n = await scrape(d);
      done++; total += n;
      console.log(done + '/' + picks.length, d.id, n, d.name);
    } catch (e) {
      console.log('FAIL', d.id, e.message);
    }
    await sleep(700);
  }
}
const WORKERS = Number(process.env.WORKERS || 3);
await Promise.all(Array.from({ length: WORKERS }, () => worker()));

const allChains = [...chainsSet];
for (const f of fs.readdirSync(DIR)) {
  if (!/^hotels-results-\d+\.json$/.test(f)) continue;
  const p = path.join(DIR, f);
  const j = JSON.parse(fs.readFileSync(p, 'utf8'));
  j.chains = allChains;
  fs.writeFileSync(p, JSON.stringify(j), 'utf8');
}
console.log('SUMMARY');
for (const f of fs.readdirSync(DIR).filter(f => /^hotels-results-\d+\.json$/.test(f))) {
  const j = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  console.log(f.replace('hotels-results-', '').replace('.json', ''), (j.hotels || []).length);
}
console.log('FILES', fs.readdirSync(DIR).filter(f => /^hotels-results-\d+\.json$/.test(f)).length, 'HOTELS', total);
