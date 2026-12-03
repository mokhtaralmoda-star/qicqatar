import fs from 'node:fs';
import path from 'node:path';
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, o); else if (/\.(ts|tsx)$/.test(e.name)) o.push(p); } return o; };
for (const f of walk('client/src')) {
  const s = fs.readFileSync(f, 'utf8');
  if (s.includes('installHotelsDetails')) console.log('CALLER:', f);
  if (s.includes('data-local-room-select')) console.log('SELECT_HANDLER:', f);
}
const reg = JSON.parse(fs.readFileSync('client/src/lib/original-flow-pages.json', 'utf8'));
const hit = reg.captures.filter(c => c.route && c.route.includes('hotels/qatar/doha/'));
console.log('DETAIL_CAPTURES', hit.length);
if (hit[0]) console.log(JSON.stringify(hit[0]));