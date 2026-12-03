import fs from 'node:fs';
const M = 'client/src/lib/product-controls/hotels-details-model.ts';
const ml = fs.readFileSync(M, 'utf8').split(/\r?\n/);
ml.forEach((l, i) => { if (/^(export )?type (Room|Rate|HotelDetails|Stay)\b/.test(l.trim()) || /^export type/.test(l.trim())) console.log(i + 1 + ': ' + l); });
const D = 'client/public/qic-product-assets/hotels-doha/details';
const j = JSON.parse(fs.readFileSync(D + '/XN09dCPNLbNH.json', 'utf8'));
console.log('ROOM0', JSON.stringify(j.rooms[0]).slice(0, 1500));