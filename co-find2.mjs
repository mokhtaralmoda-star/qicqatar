import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
const dl = fs.readFileSync(D, 'utf8').split(/\r?\n/);
dl.forEach((l, i) => { if (l.includes('data-local-room-select') || l.includes('room-select')) console.log('D@' + (i + 1) + ': ' + l); });
const H = 'client/src/lib/product-controls/hotels.ts';
fs.readFileSync(H, 'utf8').split(/\r?\n/).forEach((l, i) => { if (l.includes('installHotelsDetails') || l.includes('checkout')) console.log('H@' + (i + 1) + ': ' + l); });