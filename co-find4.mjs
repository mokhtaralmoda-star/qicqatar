import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
fs.readFileSync(D, 'utf8').split(/\r?\n/).forEach((l, i) => { if (l.includes('data = value') || l.includes('BOUNDARY') || l.includes('render();')) console.log((i + 1) + ': ' + l); });