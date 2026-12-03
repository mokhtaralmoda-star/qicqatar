const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const r = await fetch('https://qic.online/ar/travel/hotels/jordan/amman', { headers: { 'user-agent': UA, accept: 'text/html' } });
const html = await r.text();
console.log('HTML', html.length);
const srcs = [...html.matchAll(/src="([^"]+\.js[^"]*)"/g)].map(m => m[1]).slice(0, 25);
console.log('SCRIPTS', srcs.length);
const found = new Set();
for (const s of srcs) {
  try {
    const js = await fetch(new URL(s, 'https://qic.online').href, { headers: { 'user-agent': UA } }).then(x => x.text());
    for (const m of js.matchAll(/\/travel\/api\/v1\/web\/[a-z0-9\/_-]+/gi)) found.add(m[0]);
    for (const m of js.matchAll(/hotels\/[a-z0-9_-]+/gi)) if (/detail|room|review|property|rate/i.test(m[0])) found.add(m[0]);
  } catch (e) {}
}
console.log('ENDPOINTS', JSON.stringify([...found].slice(0, 60)));