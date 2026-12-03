import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
const dl = fs.readFileSync(D, 'utf8').split(/\r?\n/);
console.log('DETAILS_LINES', dl.length);
dl.forEach((l, i) => { if (/hotels-results|dohaHotelIdFromRoute|import |slug|location\.pathname|dataPromise|function /.test(l)) console.log(i + 1 + ': ' + l); });
const R = 'client/src/lib/product-controls/hotels-results.ts';
const rl = fs.readFileSync(R, 'utf8').split(/\r?\n/);
console.log('--- RESULTS 715-735 ---');
for (let i = 714; i < 735 && i < rl.length; i++) console.log(i + 1 + ': ' + rl[i]);