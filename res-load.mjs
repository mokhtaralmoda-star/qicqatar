import fs from 'node:fs';
const S = 'client/src/lib/product-controls/hotels-results.ts';
const lines = fs.readFileSync(S, 'utf8').split(/\r?\n/);
console.log('TOTAL_LINES', lines.length);
lines.forEach((l, i) => { if (l.includes('loadData') || l.includes('let data') || l.includes('data =')) console.log(i + 1 + ': ' + l); });
console.log('--- 820-870 ---');
for (let i = 819; i < 870 && i < lines.length; i++) console.log(i + 1 + ': ' + lines[i]);