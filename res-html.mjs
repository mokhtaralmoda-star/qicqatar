import fs from 'node:fs';
import path from 'node:path';
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, o); else if (/\.html$/.test(e.name)) o.push(p); } return o; };
for (const f of walk('client/src')) {
  const s = fs.readFileSync(f, 'utf8');
  if (s.includes('hotels-search-form-destination-input')) console.log('HTML:', f);
}