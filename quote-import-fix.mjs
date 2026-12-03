import fs from 'node:fs';
const Q = 'client/src/lib/car-quote-controls.ts';
let lines = fs.readFileSync(Q, 'utf8').split('\n');

const bad = 'import { getCarVehicleExtras } from "./car-vehicle-extras";';
const at = lines.findIndex(l => l.trim() === bad);
if (at === -1) { console.error('NO_BAD_LINE'); process.exit(1); }
lines.splice(at, 1);

let last = -1;
lines.forEach((l, i) => { if (/^import /.test(l) || /^\} from /.test(l)) last = i; });
if (last === -1) { console.error('NO_IMPORT_BLOCK'); process.exit(1); }
lines.splice(last + 1, 0, bad);

fs.writeFileSync(Q, lines.join('\n'), { encoding: 'utf8' });

const out = fs.readFileSync(Q, 'utf8').split('\n');
console.log('--- HEAD 18 ---');
out.slice(0, 18).forEach((l, i) => console.log(String(i + 1).padStart(3), '|', l));
console.log('ok');