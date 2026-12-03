import fs from 'node:fs';
import path from 'node:path';
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, o); else if (/\.(ts|tsx)$/.test(e.name)) o.push(p); } return o; };
for (const f of walk('client/src')) {
  const s = fs.readFileSync(f, 'utf8');
  s.split(/\r?\n/).forEach((l, i) => {
    if (/patchCarQuoteState|function applyIstimara|const applyIstimara/.test(l)) console.log(f + ':' + (i + 1), '|', l.trim().slice(0, 140));
  });
}