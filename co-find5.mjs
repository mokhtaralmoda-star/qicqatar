import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
const dl = fs.readFileSync(D, 'utf8').split(/\r?\n/);
for (let i = 930; i < 952 && i < dl.length; i++) console.log(i + 1 + ': ' + dl[i]);