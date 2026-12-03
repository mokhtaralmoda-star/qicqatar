import fs from 'node:fs';
const F = 'client/src/lib/car-istimara-modal.ts';
const src = fs.readFileSync(F, 'utf8');
src.split(/\r?\n/).forEach((l, i) => console.log(String(i + 1).padStart(4), '|', l));
console.log('LINES =', src.split(/\r?\n/).length);