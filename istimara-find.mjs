import fs from 'node:fs';
import path from 'node:path';
const walk = (d, o = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, o); else if (/\.(ts|tsx)$/.test(e.name)) o.push(p); } return o; };
const keys = ['جاري قراءة الصورة', 'تحميل الجانب الأمامي', 'رقم اللوحة'];
for (const f of walk('client/src')) {
  const s = fs.readFileSync(f, 'utf8');
  const hit = keys.filter(k => s.includes(k));
  if (hit.length) { console.log('FILE:', f, '->', hit.join(' , ')); }
}