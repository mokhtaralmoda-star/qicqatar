import fs from 'node:fs';
const F = 'scrape-details.mjs';
let s = fs.readFileSync(F, 'utf8');
s = s.replace('lat: R.location && R.location.lat ?? null,', 'lat: (R.location && R.location.lat) ?? null,');
s = s.replace('lng: R.location && R.location.long ?? null,', 'lng: (R.location && R.location.long) ?? null,');
fs.writeFileSync(F, s, 'utf8');
console.log('FIXED', s.includes('(R.location && R.location.lat)'));