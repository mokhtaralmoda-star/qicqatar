import fs from 'node:fs';
const F = 'client/src/lib/product-controls/hotels-results.ts';
fs.readFileSync(F, 'utf8').split(/\r?\n/).forEach((l, i) => {
  if (/فندق في|الدوحة|destination|hotels-search-form-destination/i.test(l)) console.log(String(i + 1).padStart(4), '|', l.trim().slice(0, 150));
});