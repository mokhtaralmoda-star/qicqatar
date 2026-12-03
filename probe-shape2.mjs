const UA = 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/158.0.0.0 Mobile Safari/537.36';
const jar = new Map();
const keep = r => { const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; for (const c of sc) { const p = c.split(';')[0]; const i = p.indexOf('='); if (i > 0) jar.set(p.slice(0, i), p.slice(i + 1)); } };
const cookie = () => [...jar].map(([k, v]) => k + '=' + v).join('; ');
await fetch('https://qic.online/ar/travel/hotels/jordan/amman', { headers: { 'user-agent': UA, accept: 'text/html' } }).then(keep);
const H = { 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', origin: 'https://qic.online', language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1', cookie: cookie() };
const body = JSON.stringify({ checkin_date: '2026-12-04', checkout_date: '2026-12-05', lat: 31.945363, long: 35.928379, occupancy: [{ adults: 2, childs: 0 }], radius: 20, sort: [{ key: 'best', order: 'asc' }] });
const r = await fetch('https://api-ni.qic.online/travel/api/v1/web/hotels/list?page=1&limit=2', { method: 'POST', headers: H, body });
const j = await r.json();
const h = j.response.hotels[0];
for (const k of ['property_id','name','star_rating','guest_rating','reviews_count','distance','location','image','rate']) {
  console.log('###', k, '=', JSON.stringify(h[k]).slice(0, 500));
}
console.log('### chains_of_hotel =', JSON.stringify(h.chains));