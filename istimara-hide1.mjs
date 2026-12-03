import fs from 'node:fs';
const F = 'client/src/lib/car-istimara-modal.ts';
let src = fs.readFileSync(F, 'utf8');

const startMark = '    const host = side === "front" ? frontFields : backFields;';
const endMark = '      host.prepend(reading);\n    }\n';
const start = src.indexOf(startMark);
if (start === -1) { console.error('NO_START'); process.exit(1); }
const end = src.indexOf(endMark, start);
if (end === -1) { console.error('NO_END'); process.exit(1); }

const NEW = [
'    const host = side === "front" ? frontFields : backFields;',
'    host.hidden = true;',
'    setProgress(3);',
'    const reading = document.createElement("p");',
'    reading.className = "qic-ocr-reading";',
'    reading.style.cssText = "margin:0 0 12px;font-size:13px;line-height:18px;color:#7b7b8b;text-align:center";',
'    reading.textContent = rtl',
'      ? "\\u062c\\u0627\\u0631\\u064d \\u0642\\u0631\\u0627\\u0621\\u0629 \\u0627\\u0644\\u0635\\u0648\\u0631\\u0629..."',
'      : "Reading the photo...";',
'    error.insertAdjacentElement("beforebegin", reading);',
'',
].join('\n');

src = src.slice(0, start) + NEW + src.slice(end + endMark.length);
src = src.replace('reading?.remove();', 'reading.remove();');
fs.writeFileSync(F, src, { encoding: 'utf8' });

const v = fs.readFileSync(F, 'utf8');
console.log('VERIFY_HIDDEN   =', v.includes('host.hidden = true;'));
console.log('VERIFY_NO_PREPEND =', v.indexOf('host.prepend(reading)') === -1);
console.log('VERIFY_READING  =', v.includes('error.insertAdjacentElement("beforebegin", reading)'));
console.log('ok');