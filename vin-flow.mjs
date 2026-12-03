import fs from 'node:fs';
const A = 'client/src/lib/car-more-details-controls.ts';
const B = 'client/src/lib/car-vehicle-controls.ts';
const a = fs.readFileSync(A, 'utf8').split(/\r?\n/);
const b = fs.readFileSync(B, 'utf8').split(/\r?\n/);
console.log('--- MORE DETAILS 600-700 ---');
for (let i = 600; i < 700 && i < a.length; i += 1) console.log(String(i + 1).padStart(4), '|', a[i]);
console.log('--- VEHICLE 2320-2400 ---');
for (let i = 2320; i < 2400 && i < b.length; i += 1) console.log(String(i + 1).padStart(4), '|', b[i]);