import fs from 'node:fs';
const F = 'client/src/lib/car-more-details-controls.ts';
const lines = fs.readFileSync(F, 'utf8').split(/\r?\n/);
console.log('--- 455-490 ---');
for (let i = 454; i < 490; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);
console.log('--- 860-950 ---');
for (let i = 859; i < 950; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);