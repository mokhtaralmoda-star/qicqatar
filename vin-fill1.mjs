import fs from 'node:fs';
const F = 'client/src/lib/car-insured-observed-controls.ts';
let src = fs.readFileSync(F, 'utf8');

const old = 'vin: field(main, "vin")?.value ?? null,';
const neu = 'vin: field(main, "vin")?.value || getCarQuoteState().vin || null,';
if (src.indexOf(old) === -1) { console.error('NO_VIN_LINE'); process.exit(1); }
src = src.replace(old, neu);
fs.writeFileSync(F, src, { encoding: 'utf8' });
console.log('VERIFY =', fs.readFileSync(F, 'utf8').includes(neu));

console.log('--- SEATS IN QUOTE CONTROLS ---');
const Q = 'client/src/lib/car-quote-controls.ts';
if (fs.existsSync(Q)) {
  fs.readFileSync(Q, 'utf8').split(/\r?\n/).forEach((l, i) => {
    if (/seat|cylind/i.test(l)) console.log(String(i + 1).padStart(4), '|', l.trim().slice(0, 140));
  });
} else console.log('NO_FILE');