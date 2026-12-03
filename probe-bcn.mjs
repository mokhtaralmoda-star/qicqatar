import fs from 'node:fs';
const p = 'client/src/lib/product-controls/hotels-destinations.json';
const d = JSON.parse(fs.readFileSync(p, 'utf8'));
const rows = (d.ar.keys['برشلونة'] || []).map(i => d.ar.entries[i]).filter(Boolean);
console.log('ROWS', JSON.stringify(rows.slice(0, 6)));
const UA = 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/158.0.0.0 Mobile Safari/537.36';
const jar = new Map();
const keep = r => { const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; for (const c of sc) { const q = c.split(';')[0]; const i = q.indexOf('='); if (i > 0) jar.set(q.slice(0, i), q.slice(i + 1)); } };
await fetch('https://qic.online/ar/travel/hotels/spain/barcelona', { headers: { 'user-agent': UA, accept: 'text/html' } }).then(keep);
const H = { 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', origin: 'https://qic.online', language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1', cookie: [...jar].map(([k, v]) => k + '=' + v).join('; ') };
for (const radius of [60, 150]) {
  const body = JSON.stringify({ checkin_date: '2026-12-10', checkout_date: '2026-12-12', lat: 41.3874, long: 2.1686, occupancy: [{ adults: 2, childs: 0 }], radius, sort: [{ key: 'best', order: 'asc' }] });
  const r = await fetch('https://api-ni.qic.online/travel/api/v1/web/hotels/list?page=1&limit=20', { method: 'POST', headers: H, body });
  const t = await r.text();
  console.log('RADIUS', radius, 'STATUS', r.status, 'BODY', t.slice(0, 200));
}