import fs from 'node:fs';
const F = 'client/src/lib/car-insured-observed-controls.ts';
let src = fs.readFileSync(F, 'utf8');

const oldLine = 'const vinValid = validateVin(vin, locale);';
const newLine = 'const vinValid = !vin.value ? true : validateVin(vin, locale);';
if (src.indexOf(oldLine) === -1) { console.error('NO_VIN_VALID_LINE'); process.exit(1); }
src = src.replace(oldLine, newLine);
fs.writeFileSync(F, src, { encoding: 'utf8' });

const v = fs.readFileSync(F, 'utf8');
console.log('VERIFY =', v.includes(newLine));
console.log('ok');