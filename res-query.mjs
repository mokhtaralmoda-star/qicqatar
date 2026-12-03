import fs from 'node:fs';
const F = 'client/src/lib/product-controls/hotels-results.ts';
const lines = fs.readFileSync(F, 'utf8').split(/\r?\n/);
console.log('--- 350-385 ---');
for (let i = 349; i < 385; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);
console.log('--- RESULTSQUERY ---');
lines.forEach((l, i) => { if (/resultsQuery/.test(l)) console.log((i + 1) + ' | ' + l.trim().slice(0, 160)); });