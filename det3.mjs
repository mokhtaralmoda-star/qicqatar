import fs from 'node:fs';
import path from 'node:path';
const D = 'client/src/lib/product-controls/hotels-details.ts';
const dl = fs.readFileSync(D, 'utf8').split(/\r?\n/);
for (let i = 0; i < 60 && i < dl.length; i++) console.log(i + 1 + ': ' + dl[i]);
dl.forEach((l, i) => { if (l.includes('ASSETS')) console.log('ASSETS@' + (i + 1) + ': ' + l); });