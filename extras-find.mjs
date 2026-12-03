import fs from 'node:fs';
import path from 'node:path';
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, o); else if (/\.ts$/.test(e.name)) o.push(p); } return o; };
for (const f of walk('client/src/lib')) {
  const s = fs.readFileSync(f, 'utf8');
  if (s.includes('setCarVehicleExtras')) {
    console.log('FILE:', f);
    s.split(/\r?\n/).forEach((l, i) => { if (/^export /.test(l)) console.log('  ' + (i + 1) + ' | ' + l.trim().slice(0, 120)); });
  }
}