import fs from 'node:fs';

const S = 'client/src/lib/product-controls/hotels-search.ts';
let s = fs.readFileSync(S, 'utf8');
const a1 = '    const path = `/${locale}/travel/hotels/qatar/doha?${params.toString()}`;';
if (s.indexOf(a1) === -1) { console.error('NO_PATH'); process.exit(1); }
s = s.replace(a1, '    params.set("destination", destination.name);\n    params.set("country", destination.country);\n' + a1);
fs.writeFileSync(S, s, { encoding: 'utf8' });
console.log('SEARCH_PARAMS_ADDED');

const R = 'client/src/lib/product-controls/hotels-results.ts';
let r = fs.readFileSync(R, 'utf8');

const a2 = '  const base = new URLSearchParams(routeQuery);';
if (r.indexOf(a2) === -1) { console.error('NO_BASE'); process.exit(1); }
r = r.replace(a2, a2 + [
  '',
  '  const destCity = base.get("destination") || "الدوحة";',
  '  const destCountry = base.get("country") || "";',
  '  const destInput = scope.querySelector<HTMLInputElement>(',
  '    \'[data-test="hotels-search-form-destination-input"]\'',
  '  );',
  '  if (destInput && base.get("destination")) {',
  '    destInput.value = [base.get("destination"), destCountry].filter(Boolean).join(", ");',
  '  }',
].join('\n'));

const a3 = 'export function totalHeading(count: number): string {';
const a3b = 'return count > 0 ? `${count} فندق في الدوحة` : "فنادق في الدوحة";';
if (r.indexOf(a3) === -1 || r.indexOf(a3b) === -1) { console.error('NO_HEADING'); process.exit(1); }
r = r.replace(a3, 'export function totalHeading(count: number, city = "الدوحة"): string {');
r = r.replace(a3b, 'return count > 0 ? `${count} فندق في ${city}` : `فنادق في ${city}`;');

const a4 = 'heading.textContent = totalHeading(list.length);';
if (r.indexOf(a4) === -1) { console.error('NO_CALL'); process.exit(1); }
r = r.replace(a4, 'heading.textContent = totalHeading(list.length, destCity);');

fs.writeFileSync(R, r, { encoding: 'utf8' });

console.log('VERIFY_SEARCH =', fs.readFileSync(S, 'utf8').includes('params.set("destination"'));
console.log('VERIFY_CITY   =', fs.readFileSync(R, 'utf8').includes('destCity'));
console.log('VERIFY_HEAD   =', fs.readFileSync(R, 'utf8').includes('totalHeading(list.length, destCity)'));
console.log('ok');