const UA = 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Edg/158.0.0.0 Mobile Safari/537.36';
const H = { 'user-agent': UA, accept: 'application/json', 'content-type': 'application/json', origin: 'https://qic.online', referer: 'https://qic.online/', language: 'ar', 'qic-product-code': 'hotels', 'source-id': '1' };
const BASE = 'https://api-ni.qic.online/travel/api/v1/web/hotels';

const tries = [
  ['POST q', 'POST', BASE + '/keywordSearch?query=Amman', JSON.stringify({ query: 'Amman' })],
  ['POST body', 'POST', BASE + '/keywordSearch', JSON.stringify({ query: 'Amman' })],
  ['GET q', 'GET', BASE + '/keywordSearch?query=Amman', null],
  ['POST keyword', 'POST', BASE + '/keywordSearch?keyword=Amman', JSON.stringify({ keyword: 'Amman' })],
];

for (const [label, method, url, body] of tries) {
  try {
    const res = await fetch(url, { method, headers: H, body: method === 'GET' ? undefined : body });
    const t = await res.text();
    console.log('---', label, res.status, t.slice(0, 260).replace(/\n/g, ' '));
  } catch (e) { console.log('---', label, 'ERR', e.message); }
}