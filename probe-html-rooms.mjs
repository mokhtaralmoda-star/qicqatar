const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const a = await fetch('https://qic.online/ar/travel/hotels/x-XNMLWLXkF8fG', { headers: { 'user-agent': UA, accept: 'text/html' } });
console.log('SHORT_PATH_STATUS', a.status, 'LEN', (await a.text()).length);
const r = await fetch('https://qic.online/ar/travel/hotels/jordan/amman/x-XNMLWLXkF8fG', { headers: { 'user-agent': UA, accept: 'text/html' } });
const html = await r.text();
for (const needle of ['غرفة', 'جناح', 'rooms', 'NUXT_DATA', 'total_rate', 'sleeps']) {
  const i = html.indexOf(needle);
  console.log('### ' + needle, i, i > 0 ? JSON.stringify(html.slice(Math.max(0, i - 100), i + 200)) : '');
}