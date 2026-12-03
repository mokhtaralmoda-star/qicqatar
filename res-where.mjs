import fs from 'node:fs';
const F = 'client/src/lib/product-controls/hotels-results.ts';
fs.readFileSync(F, 'utf8').split(/\r?\n/).forEach((l, i) => { if (/totalHeading/.test(l)) console.log('USE:', (i + 1) + ' | ' + l.trim().slice(0, 140)); });
const H = 'client/src/lib/original-flows/hotels/ar-results.html';
fs.readFileSync(H, 'utf8').split(/\r?\n/).forEach((l, i) => { if (/destination-input|الدوحة/.test(l)) console.log('HTML:', (i + 1) + ' | ' + l.trim().slice(0, 180)); });