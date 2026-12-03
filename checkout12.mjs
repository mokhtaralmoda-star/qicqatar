import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
let s = fs.readFileSync(D, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const old = '    const nights = span > 0 ? span : 1;';
if (s.indexOf(old) === -1) { console.error('NO_NIGHTS'); process.exit(1); }
if (s.indexOf('const checkoutNightly') === -1) {
  s = s.replace(old, old + EOL + '    const checkoutNightly = nights ? t.total / nights : t.total;');
}
s = s.replace('money(nightly)', 'money(checkoutNightly)');
fs.writeFileSync(D, s, 'utf8');
console.log('V_DEF', s.includes('const checkoutNightly = nights ?'));
console.log('V_USE', s.includes('money(checkoutNightly)'));
console.log('COUNT', s.split('const checkoutNightly').length - 1);