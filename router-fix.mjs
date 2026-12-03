import fs from 'node:fs';
import path from 'node:path';
const DIR = 'client/src/lib/product-controls';

const map = {};
for (const f of fs.readdirSync(DIR)) {
  if (!/^hotels-results-\d+\.json$/.test(f)) continue;
  const d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  for (const h of d.hotels || []) map[h.id] = [h.name, h.stars || 0, h.city || ''];
}
fs.writeFileSync(path.join(DIR, 'hotels-details-index.json'), JSON.stringify(map), 'utf8');
console.log('INDEX_IDS', Object.keys(map).length);

const P = 'client/src/lib/original-flow-pages.ts';
let p = fs.readFileSync(P, 'utf8');
const EOL = p.includes('\r\n') ? '\r\n' : '\n';

const i1 = 'import dohaHotelIds from "./hotels-doha-ids.json";';
if (p.indexOf(i1) === -1) { console.error('NO_IMPORT'); process.exit(1); }
if (p.indexOf('hotels-details-index.json') === -1) {
  p = p.replace(i1, i1 + EOL + 'import extraHotelIds from "./product-controls/hotels-details-index.json";');
}

const c1 = 'const dohaHotels = dohaHotelIds as unknown as Record;';
if (p.indexOf(c1) === -1) { console.error('NO_CONST'); process.exit(1); }
if (p.indexOf('extraHotels =') === -1) {
  p = p.replace(c1, c1 + EOL + 'const extraHotels = extraHotelIds as unknown as Record;');
}

const b1 = '  const id = route.match(DOHA_HOTEL_ROUTE)?.[1];' + EOL + '  return id && Object.prototype.hasOwnProperty.call(dohaHotels, id) ? id : null;';
if (p.indexOf(b1) === -1) { console.error('NO_BODY'); process.exit(1); }
p = p.replace(b1, [
  '  const id = route.match(DOHA_HOTEL_ROUTE)?.[1];',
  '  if (!id) return null;',
  '  if (Object.prototype.hasOwnProperty.call(dohaHotels, id)) return id;',
  '  return Object.prototype.hasOwnProperty.call(extraHotels, id) ? id : null;',
].join(EOL));

const t1 = '  const [name, stars] = dohaHotels[id];';
if (p.indexOf(t1) === -1) { console.error('NO_TITLE'); process.exit(1); }
p = p.replace(t1, '  const [name, stars, city] = dohaHotels[id] ?? extraHotels[id] ?? [id, 0, ""];');

const t2 = 'title: `${name} — ${starsTitle(stars)} في الدوحة | قطر للتأمين`,';
if (p.indexOf(t2) === -1) { console.error('NO_TITLE2'); process.exit(1); }
p = p.replace(t2, 'title: `${name} — ${starsTitle(stars)} في ${city || "الدوحة"} | قطر للتأمين`,');

fs.writeFileSync(P, p, 'utf8');
console.log('VERIFY_IMPORT', p.includes('hotels-details-index.json'));
console.log('VERIFY_ACCEPT', p.includes('call(extraHotels, id) ? id : null'));
console.log('VERIFY_TITLE', p.includes('extraHotels[id] ??'));