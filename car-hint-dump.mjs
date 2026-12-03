import fs from 'node:fs';
const LIB = 'client/src/lib/car-hint-popup.ts';
const src = fs.readFileSync(LIB, 'utf8');
src.split(/\r?\n/).forEach((l, n) => console.log(String(n + 1).padStart(4), '|', l));
console.log('BYTES =', Buffer.byteLength(src, 'utf8'));
console.log('CRLF  =', src.includes('\r\n'));