import fs from 'node:fs';
const A = 'client/src/lib/product-controls/hotels-search.ts';
const B = 'client/src/lib/product-controls/hotels-results.ts';
const a = fs.readFileSync(A, 'utf8').split(/\r?\n/);
const b = fs.readFileSync(B, 'utf8').split(/\r?\n/);
console.log('--- SEARCH 805-865 ---');
for (let i = 804; i < 865; i += 1) console.log(String(i + 1).padStart(4), '|', a[i]);
console.log('--- RESULTS 710-740 ---');
for (let i = 709; i < 740; i += 1) console.log(String(i + 1).padStart(4), '|', b[i]);