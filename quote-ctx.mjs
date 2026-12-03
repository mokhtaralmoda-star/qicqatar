import fs from 'node:fs';
const Q = 'client/src/lib/car-quote-controls.ts';
const lines = fs.readFileSync(Q, 'utf8').split(/\r?\n/);
for (let i = 95; i < 185 && i < lines.length; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);