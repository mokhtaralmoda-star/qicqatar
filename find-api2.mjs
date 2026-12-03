const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const url = 'https://qic.online/ar/travel/hotels/jordan/amman/x-XNMLWLXkF8fG';
const r = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' } });
const html = await r.text();
console.log('STATUS', r.status, 'LEN', html.length);
const urls = new Set();
for (const m of html.matchAll(/(?:src|href)="([^"]+\.js[^"]*)"/g)) urls.add(m[1]);
console.log('JS_FILES', urls.size);
const found = new Set();
for (const s of [...urls].slice(0, 45)) {
  try {
    const js = await fetch(new URL(s, 'https://qic.online').href, { headers: { 'user-agent': UA } }).then(x => x.text());
    for (const m of js.matchAll(/["'`](\/travel\/api\/v1\/web\/[a-z0-9\/_-]+)["'`]/gi)) found.add(m[1]);
    for (const m of js.matchAll(/["'`]([a-z0-9\/_-]*hotels?\/[a-z0-9\/_-]+)["'`]/gi)) if (/detail|room|review|rate|property/i.test(m[1])) found.add(m[1]);
  } catch (e) {}
}
console.log('HITS', JSON.stringify([...found].slice(0, 80)));
const idx = html.indexOf('api-ni');
console.log('HTML_API_SNIP', idx > 0 ? html.slice(idx - 120, idx + 200) : 'none');