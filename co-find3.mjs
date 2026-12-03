import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
const dl = fs.readFileSync(D, 'utf8').split(/\r?\n/);
for (let i = 795; i < 835 && i < dl.length; i++) console.log(i + 1 + ': ' + dl[i]);
console.log('--- 176-225 ---');
for (let i = 175; i < 225 && i < dl.length; i++) console.log(i + 1 + ': ' + dl[i]);