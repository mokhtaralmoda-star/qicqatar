const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const jar = new Map();
const keep = r => { const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; for (const c of sc) { const q = c.split(';')[0]; const i = q.indexOf('='); if (i > 0) jar.set(q.slice(0, i), q.slice(i + 1)); } };
await fetch('https://qic.online/ar/travel/hotels/jordan/amman', { headers: { 'user-agent': UA, accept: 'text/html' } }).then(keep);
const H = { 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', origin: 'https://qic.online', language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1', cookie: [...jar].map(([k, v]) => k + '=' + v).join('; ') };
const base = 'https://api-ni.qic.online/travel/api/v1/web/hotels/XNMLWLXkF8fG';
const d = await (await fetch(base, { headers: H })).json();
const R = d.response;
console.log('D_KEYS', JSON.stringify(Object.keys(R)));
for (const k of ['name','star_rating','location','image','highlights','policies','ratings','property_id','guest_rating','reviews_count']) {
  console.log('## ' + k + ' = ' + JSON.stringify(R[k]).slice(0, 300));
}
const body = JSON.stringify({ checkin_date: '2026-12-10', checkout_date: '2026-12-12', occupancy: [{ adults: 2, childs: 0 }] });
const rr = await (await fetch(base + '/availableRooms', { method: 'POST', headers: H, body })).json();
const room = rr.response.rooms[0];
console.log('ROOM_KEYS', JSON.stringify(Object.keys(room)));
for (const k of Object.keys(room)) {
  if (k === 'amenities' || k === 'images') continue;
  console.log('## ' + k + ' = ' + JSON.stringify(room[k]).slice(0, 400));
}