import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
let s = fs.readFileSync(D, 'utf8');

const start = s.indexOf('  function checkoutTotals(roomIndex: number) {');
const end = s.indexOf('  // ---------- markup ----------');
if (start === -1 || end === -1 || end < start) { console.error('NO_BLOCK'); process.exit(1); }

const block = s.slice(start, end);
s = s.slice(0, start) + s.slice(end);

const anchor = '  function breadcrumbs(d: HotelDetails): string {';
if (s.indexOf(anchor) === -1) { console.error('NO_ANCHOR'); process.exit(1); }
s = s.replace(anchor, block + anchor);

fs.writeFileSync(D, s, 'utf8');

const iInstall = s.indexOf('export function installHotelsDetails');
const iTotals = s.indexOf('function checkoutTotals');
const iView = s.indexOf('function checkoutView');
const iOpen = s.indexOf('function openCheckout');
console.log('COUNT_VIEW', s.split('function checkoutView').length - 1);
console.log('COUNT_OPEN', s.split('function openCheckout').length - 1);
console.log('INSIDE', iTotals > iInstall, iView > iInstall, iOpen > iInstall);
const j = s.indexOf('function checkoutTotals');
console.log('---CTX---');
console.log(s.slice(Math.max(0, j - 320), j + 120));