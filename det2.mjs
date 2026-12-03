import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
const dl = fs.readFileSync(D, 'utf8').split(/\r?\n/);
for (let i = 100; i < 150 && i < dl.length; i++) console.log(i + 1 + ': ' + dl[i]);
const J = 'client/src/lib/product-controls/hotels-details-doha.json';
if (!fs.existsSync(J)) { console.log('NO_DETAILS_JSON'); process.exit(0); }
const d = JSON.parse(fs.readFileSync(J, 'utf8'));
console.log('TOP', Object.keys(d));
const k = Object.keys(d)[0];
console.log('KEY0', k);
console.log('ENTRY0', JSON.stringify(d[k]).slice(0, 1200));