const UA = 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/158.0.0.0 Mobile Safari/537.36';

const jar = new Map();
const keep = r => { const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : []; for (const c of sc) { const p = c.split(';')[0]; const i = p.indexOf('='); if (i > 0) jar.set(p.slice(0, i), p.slice(i + 1)); } };
const cookie = () => [...jar].map(([k, v]) => k + '=' + v).join('; ');

const page = await fetch('https://qic.online/ar/travel/hotels/jordan/amman', { headers: { 'user-agent': UA, accept: 'text/html' } });
keep(page);
console.log('PAGE', page.status, 'COOKIES', jar.size, [...jar.keys()].join(','));

const H = { 'user-agent': UA, accept: 'application/json', origin: 'https://qic.online', referer: 'https://qic.online/', language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1', cookie: cookie() };
const B = 'https://api-ni.qic.online/travel/api/v1/web/hotels';

for (const u of [B + '/keywordSearch?query=Amman', B + '/keywordSearch?query=Amman&language=ar']) {
  const r = await fetch(u, { headers: H });
  const t = await r.text();
  console.log('KW', r.status, t.slice(0, 300).replace(/\n/g, ' '));
}