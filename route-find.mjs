import fs from 'node:fs';
const R = 'client/src/lib/product-controls/hotels-results.ts';
const rl = fs.readFileSync(R, 'utf8').split(/\r?\n/);
for (let i = 740; i < 760 && i < rl.length; i++) console.log(i + 1 + ': ' + rl[i]);
const P = 'client/src/lib/original-flow-pages.ts';
fs.readFileSync(P, 'utf8').split(/\r?\n/).forEach((l, i) => { if (/dohaHotelIdFromRoute|hotels\/qatar\/doha|hotel-details|hotels-details/.test(l)) console.log('PAGE@' + (i + 1) + ': ' + l); });