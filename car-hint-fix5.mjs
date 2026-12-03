import fs from 'node:fs';
const LIB  = 'client/src/lib/car-hint-popup.ts';
const PAGE = 'client/src/pages/OriginalFlowPage.tsx';
const read  = (p) => fs.readFileSync(p, 'utf8');
const write = (p, s) => fs.writeFileSync(p, s, { encoding: 'utf8' });

let page = read(PAGE);
const anchor = 'const cleanupCarInsured = installObservedCarInsuredCompanyControls(';

// شيل كل النداءات المعلّقة لحالها
const before = (page.match(/^[ \t]*installCarHintPopup\(\);[ \t]*\r?\n/gm) || []).length;
page = page.replace(/^[ \t]*installCarHintPopup\(\);[ \t]*\r?\n/gm, '');
console.log('REMOVED_STANDALONE_CALLS =', before);

const i = page.indexOf(anchor);
if (i === -1) { console.error('NO_ANCHOR'); process.exit(1); }
const lineStart = page.lastIndexOf('\n', i) + 1;
const indent = page.slice(lineStart, i).match(/^[ \t]*/)[0];
page = page.slice(0, lineStart) + indent + 'installCarHintPopup();\n' + page.slice(lineStart);
write(PAGE, page);
console.log('CALL_MOVED_BEFORE =', anchor);

// تحقق من السياق
const idx = page.indexOf('installCarHintPopup();');
console.log('--- CONTEXT ---');
console.log(page.slice(idx - 120, idx + 260));
console.log('--- END ---');

// تشخيص الموديول
const lib = read(LIB);
console.log('LIB_LINES =', lib.split(/\r?\n/).length);
console.log('--- LIB EXPORTS ---');
lib.split(/\r?\n/).forEach((l, n) => {
  if (/export\s/.test(l) || /installCarHintPopup/.test(l)) console.log(n + 1, '|', l.slice(0, 200));
});
console.log('--- END EXPORTS ---');
console.log('ok');