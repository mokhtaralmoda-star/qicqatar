import fs from 'node:fs';
import path from 'node:path';
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, o); else if (/\.(ts|tsx)$/.test(e.name)) o.push(p); } return o; };
for (const f of walk('client/src')) {
  const s = fs.readFileSync(f, 'utf8');
  s.split(/\r?\n/).forEach((l, i) => {
    if (l.includes('openCarIstimaraModal')) console.log('ISTIMARA:', f + ':' + (i + 1), '|', l.trim().slice(0, 120));
    if (/qic-car-vin|qic-car-seats/i.test(l)) console.log('STORE:', f + ':' + (i + 1), '|', l.trim().slice(0, 120));
  });
}
console.log('--- PAYLOAD ---');
const C = 'client/src/lib/car-insured-observed-controls.ts';
const lines = fs.readFileSync(C, 'utf8').split(/\r?\n/);
for (let i = 705; i < 765 && i < lines.length; i += 1) console.log(String(i + 1).padStart(4), '|', lines[i]);