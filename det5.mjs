import fs from 'node:fs';
const D = 'client/public/qic-product-assets/hotels-doha/details';
const j = JSON.parse(fs.readFileSync(D + '/XN09dCPNLbNH.json', 'utf8'));
for (const k of ['address','amenities','highlights','policies','ratings','reviews','nights','checkin','rooms']) {
  console.log('### ' + k + ' = ' + JSON.stringify(j[k]).slice(0, 700));
}
const R = 'client/src/lib/product-controls/hotels-results.ts';
fs.readFileSync(R, 'utf8').split(/\r?\n/).forEach((l, i) => { if (l.includes('href') || l.includes('slugOf') || l.includes('hotelHref')) console.log('RES@' + (i + 1) + ': ' + l); });