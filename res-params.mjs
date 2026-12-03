import fs from 'node:fs';
const F = 'client/src/lib/product-controls/hotels-results.ts';
const lines = fs.readFileSync(F, 'utf8').split(/\r?\n/);
console.log('--- 738-775 ---');
for (let i = 737; i < 775; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);
console.log('--- STAY ---');
lines.forEach((l, i) => { if (/stay/.test(l)) console.log((i + 1) + ' | ' + l.trim().slice(0, 140)); });