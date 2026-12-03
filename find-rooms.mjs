const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const r = await fetch('https://qic.online/ar/travel/hotels/jordan/amman/x-XNMLWLXkF8fG', { headers: { 'user-agent': UA, accept: 'text/html' } });
const html = await r.text();
const urls = new Set();
for (const m of html.matchAll(/(?:src|href)="([^"]+\.js[^"]*)"/g)) urls.add(m[1]);
for (const s of urls) {
  let js = '';
  try { js = await fetch(new URL(s, 'https://qic.online').href, { headers: { 'user-agent': UA } }).then(x => x.text()); } catch (e) { continue; }
  const i = js.indexOf('hotelReviews');
  if (i === -1) continue;
  console.log('FILE', s);
  console.log(js.slice(Math.max(0, i - 2400), i + 400));
  break;
}