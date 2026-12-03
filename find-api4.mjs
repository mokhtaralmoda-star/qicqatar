const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const r = await fetch('https://qic.online/ar/travel/hotels/jordan/amman/x-XNMLWLXkF8fG', { headers: { 'user-agent': UA, accept: 'text/html' } });
const html = await r.text();
const urls = new Set();
for (const m of html.matchAll(/(?:src|href)="([^"]+\.js[^"]*)"/g)) urls.add(m[1]);
let hits = 0;
for (const s of urls) {
  let js = '';
  try { js = await fetch(new URL(s, 'https://qic.online').href, { headers: { 'user-agent': UA } }).then(x => x.text()); } catch (e) { continue; }
  for (const kw of ['hotels.get', 'hotels.post', '/details', '/rooms', '/rates', 'hotel-details']) {
    let i = -1;
    while ((i = js.indexOf(kw, i + 1)) !== -1) {
      console.log('[' + kw + ']', js.slice(Math.max(0, i - 70), i + 120).replace(/\n/g, ' '));
      hits++;
      if (hits > 60) break;
    }
    if (hits > 60) break;
  }
  if (hits > 60) break;
}
console.log('HITS', hits);