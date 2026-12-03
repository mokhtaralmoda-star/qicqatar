import fs from 'node:fs';
const F = 'client/src/lib/car-istimara-modal.ts';
let src = fs.readFileSync(F, 'utf8');

const a1 = '  const rows: Record<string, HTMLElement> = {};';
if (src.indexOf(a1) === -1) { console.error('NO_ROWS'); process.exit(1); }
src = src.replace(a1, a1 + '\n  const done = { front: false, back: false };');

const a2 = '    target.hidden = false;';
if (src.indexOf(a2) === -1) { console.error('NO_REVEAL'); process.exit(1); }
src = src.replace(a2, a2 + '\n    done[side] = true;\n    if (done.front && done.back) proceed.disabled = false;');

const a3 = '  proceed.addEventListener("click", () => {';
if (src.indexOf(a3) === -1) { console.error('NO_PROCEED'); process.exit(1); }
src = src.replace(a3, '  proceed.disabled = true;\n' + a3);

const a4 = '  ".qic-ocr-proceed:hover{background:#5b4be0}",';
if (src.indexOf(a4) === -1) { console.error('NO_CSS'); process.exit(1); }
src = src.replace(a4, a4 + '\n  ".qic-ocr-proceed:disabled{background:#c5c1db;cursor:not-allowed}",\n  ".qic-ocr-proceed:disabled:hover{background:#c5c1db}",');

fs.writeFileSync(F, src, { encoding: 'utf8' });

const v = fs.readFileSync(F, 'utf8');
console.log('VERIFY_DONE    =', v.includes('const done = { front: false, back: false };'));
console.log('VERIFY_ENABLE  =', v.includes('if (done.front && done.back) proceed.disabled = false;'));
console.log('VERIFY_DISABLE =', v.includes('proceed.disabled = true;'));
console.log('VERIFY_CSS     =', v.includes('qic-ocr-proceed:disabled'));
console.log('ok');