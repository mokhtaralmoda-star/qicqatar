import fs from 'node:fs';
const F = 'client/src/lib/car-vehicle-extras.ts';
fs.readFileSync(F, 'utf8').split(/\r?\n/).forEach((l, i) => console.log(String(i + 1).padStart(4), '|', l));