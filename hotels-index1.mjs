import fs from 'node:fs';
import path from 'node:path';
const DIR = 'client/src/lib/product-controls';
const cat = JSON.parse(fs.readFileSync(path.join(DIR, 'hotels-destinations.json'), 'utf8'));

const map = {};
for (const loc of ['ar', 'en']) {
  for (const [name, list] of Object.entries(cat[loc].keys)) {
    const rows = list.map(i => cat[loc].entries[i]).filter(Boolean);
    const city = rows.find(r => r[4] === 'city') || rows[0];
    if (city) map[name] = city[0];
  }
}
for (const loc of ['ar', 'en']) {
  const names = Object.keys(cat[loc].keys);
  for (const e of cat[loc].entries) {
    if (!e) continue;
    const n = e[1];
    if (map[n]) continue;
    for (const k of names) {
      if (n.startsWith(k + ' ') || n.startsWith(k + ' (')) { map[n] = map[k]; break; }
    }
  }
}
for (const n of Object.keys(map)) {
  if (!fs.existsSync(path.join(DIR, 'hotels-results-' + map[n] + '.json'))) delete map[n];
}
const n = Object.keys(map).length;
if (n < 60) { console.error('INDEX_TOO_SMALL', n); process.exit(1); }
fs.writeFileSync(path.join(DIR, 'hotels-results-index.json'), JSON.stringify(map), 'utf8');
console.log('INDEX_NAMES', n);
console.log('DUBAI', map['دبي'], map['دبي (المناطق المجاورة)']);

const R = path.join(DIR, 'hotels-results.ts');
let r = fs.readFileSync(R, 'utf8');
const EOL = r.includes('\r\n') ? '\r\n' : '\n';

const a = 'const SNAPSHOTS = import.meta.glob("./hotels-results-*.json");';
if (r.indexOf(a) === -1) { console.error('NO_SNAPSHOTS'); process.exit(1); }
if (r.indexOf('hotels-results-index.json') === -1) {
  r = r.replace(a, a + EOL + 'import DEST_INDEX from "./hotels-results-index.json";' + EOL + 'const INDEX = DEST_INDEX as any;');
}

const b = 'function loadData(destId = "") {';
if (r.indexOf(b) === -1) { console.error('NO_FN'); process.exit(1); }
r = r.replace(b, 'function loadData(destName = "", destId = "") {');

const c = '  const key = `./hotels-results-${destId}.json`;';
if (r.indexOf(c) === -1) { console.error('NO_KEY'); process.exit(1); }
r = r.replace(c, [
  '  const mapped = destName ? INDEX[String(destName).trim()] : "";',
  '  const id =',
  '    mapped || (destId && SNAPSHOTS[`./hotels-results-${destId}.json`] ? destId : "");',
  '  const key = id ? `./hotels-results-${id}.json` : "./hotels-results-doha.json";',
].join(EOL));

const d = '  loadData(destId)';
if (r.indexOf(d) === -1) { console.error('NO_CALL'); process.exit(1); }
r = r.replace(d, '  loadData(destCity, destId)');

fs.writeFileSync(R, r, 'utf8');
console.log('VERIFY_INDEX', r.includes('hotels-results-index.json'));
console.log('VERIFY_CALL', r.includes('loadData(destCity, destId)'));