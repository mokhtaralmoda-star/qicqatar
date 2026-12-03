import fs from 'node:fs';
const P = 'client/src/lib/original-flow-pages.ts';
const pl = fs.readFileSync(P, 'utf8').split(/\r?\n/);
for (let i = 55; i < 100 && i < pl.length; i++) console.log(i + 1 + ': ' + pl[i]);
console.log('--- ROUTE TABLE ---');
pl.forEach((l, i) => { if (/doha\/:|\/:hotel|:slug|:id|hotel-details|ar-hotel-details/.test(l)) console.log('R@' + (i + 1) + ': ' + l); });