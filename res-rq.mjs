import fs from 'node:fs';
const F = 'client/src/lib/product-controls/hotels-results.ts';
const lines = fs.readFileSync(F, 'utf8').split(/\r?\n/);
for (let i = 92; i < 120; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);