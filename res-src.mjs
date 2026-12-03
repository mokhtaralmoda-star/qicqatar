import fs from 'node:fs';
const F = 'client/src/lib/product-controls/hotels-results.ts';
const lines = fs.readFileSync(F, 'utf8').split(/\r?\n/);
console.log('--- 1-40 ---');
for (let i = 0; i < 40; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);
console.log('--- 150-200 ---');
for (let i = 149; i < 200; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);
console.log('--- 295-320 ---');
for (let i = 294; i < 320; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);