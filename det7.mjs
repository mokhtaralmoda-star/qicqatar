import fs from 'node:fs';
const M = 'client/src/lib/product-controls/hotels-details-model.ts';
const ml = fs.readFileSync(M, 'utf8').split(/\r?\n/);
for (let i = 5; i < 65 && i < ml.length; i++) console.log(i + 1 + ': ' + ml[i]);