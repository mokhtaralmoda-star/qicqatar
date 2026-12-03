import fs from 'node:fs';
import path from 'node:path';
const P = 'client/src/lib/original-flow-pages.ts';
const pl = fs.readFileSync(P, 'utf8').split(/\r?\n/);
for (let i = 0; i < 56 && i < pl.length; i++) console.log(i + 1 + ': ' + pl[i]);

const DIR = 'client/src/lib/product-controls';
const map = {};
for (const f of fs.readdirSync(DIR)) {
  if (!/^hotels-results-\d+\.json$/.test(f)) continue;
  const d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  for (const h of d.hotels || []) map[h.id] = [h.name, h.stars || 0];
}
fs.writeFileSync(path.join(DIR, 'hotels-details-index.json'), JSON.stringify(map), 'utf8');
console.log('INDEX_IDS', Object.keys(map).length);