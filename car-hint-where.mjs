import fs from 'node:fs';
import path from 'node:path';

const walk = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'node_modules') walk(p, out); }
    else if (/\.(ts|tsx|js|jsx)$/.test(e.name)) out.push(p);
  }
  return out;
};

const files = walk('client/src');
const hits = { 'car-flow-insured-info': [], installCarHintPopup: [], OriginalFlowPage: [], openCarHintPopup: [] };

for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  for (const k of Object.keys(hits)) {
    if (s.includes(k)) s.split(/\r?\n/).forEach((l, i) => { if (l.includes(k)) hits[k].push(f + ':' + (i + 1) + ' | ' + l.trim().slice(0, 120)); });
  }
}

for (const [k, v] of Object.entries(hits)) {
  console.log('=== ' + k + ' (' + v.length + ') ===');
  v.slice(0, 20).forEach(x => console.log('  ' + x));
}
console.log('SRC_FILES =', files.length);