import fs from 'node:fs';

const E = 'client/src/lib/car-vehicle-extras.ts';
let e = fs.readFileSync(E, 'utf8');
if (!e.includes('export function getCarVehicleExtras')) {
  const anchor = 'export function takeCarVehicleExtras(): CarVehicleExtras | null {';
  const i = e.indexOf(anchor);
  if (i === -1) { console.error('NO_TAKE'); process.exit(1); }
  const end = e.indexOf('\n}\n', i) + 3;
  e = e.slice(0, end) +
    '\nexport function getCarVehicleExtras(): CarVehicleExtras | null {\n  return pending;\n}\n' +
    e.slice(end);
  fs.writeFileSync(E, e, { encoding: 'utf8' });
  console.log('GETTER_ADDED');
}

const Q = 'client/src/lib/car-quote-controls.ts';
let q = fs.readFileSync(Q, 'utf8');

if (!q.includes('getCarVehicleExtras')) {
  const lastImport = [...q.matchAll(/^import[^\n]*\n/gm)].pop();
  if (!lastImport) { console.error('NO_IMPORT'); process.exit(1); }
  const at = lastImport.index + lastImport[0].length;
  q = q.slice(0, at) + 'import { getCarVehicleExtras } from "./car-vehicle-extras";\n' + q.slice(at);
}

const sel = '  const selection = getCarPublicVehicleSelection();';
if (q.indexOf(sel) === -1) { console.error('NO_SELECTION'); process.exit(1); }
q = q.replace(sel, sel + '\n  const extras = getCarVehicleExtras();');

const s1 = 'seats: String(input.seats ?? selection.seats?.label ?? ""),';
const s2 = 'cylinders: String(input.cylinders ?? selection.cylinders?.label ?? ""),';
if (q.indexOf(s1) === -1 || q.indexOf(s2) === -1) { console.error('NO_ROWS'); process.exit(1); }
q = q.replace(s1, 'seats: String(input.seats ?? selection.seats?.label ?? extras?.seats ?? ""),');
q = q.replace(s2, 'cylinders: String(input.cylinders ?? selection.cylinders?.label ?? extras?.cylinders ?? ""),');

fs.writeFileSync(Q, q, { encoding: 'utf8' });

const qv = fs.readFileSync(Q, 'utf8');
console.log('VERIFY_IMPORT =', qv.includes('getCarVehicleExtras'));
console.log('VERIFY_SEATS  =', qv.includes('extras?.seats'));
console.log('VERIFY_CYL    =', qv.includes('extras?.cylinders'));
console.log('VERIFY_GETTER =', fs.readFileSync(E, 'utf8').includes('export function getCarVehicleExtras'));
console.log('ok');