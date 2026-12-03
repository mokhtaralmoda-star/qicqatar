import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
let s = fs.readFileSync(D, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const old = '    const nights = span > 0 ? span : 1;';
if (s.indexOf(old) === -1) { console.error('NO_NIGHTS'); process.exit(1); }
if (s.indexOf('const perNight') === -1) {
  s = s.replace(old, old + EOL + '    const perNight = nights ? t.total / nights : t.total;');
}
fs.writeFileSync(D, s, 'utf8');
console.log('V_PERNIGHT', s.includes('const perNight = nights ?'));