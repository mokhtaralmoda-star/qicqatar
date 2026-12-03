const res = await fetch('https://qic.online/ar/travel/hotels/jordan/amman', { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36', 'accept': 'text/html' } });
const t = await res.text();
console.log('STATUS =', res.status, 'LEN =', t.length);
console.log(t.slice(0, 600));