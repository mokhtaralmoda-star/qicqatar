import fs from 'node:fs';
const F = 'client/src/lib/product-controls/hotels-search.ts';
let src = fs.readFileSync(F, 'utf8');

const startMark = '    const isDoha =';
const endMark = '    else context.onNotice(t.unavailable);';
const s = src.indexOf(startMark);
if (s === -1) { console.error('NO_START'); process.exit(1); }
const e = src.indexOf(endMark, s);
if (e === -1) { console.error('NO_END'); process.exit(1); }

const NEW = [
'    const path = `/${locale}/travel/hotels/qatar/doha?${params.toString()}`;',
'    if (captureForPath(path)?.productId === "hotels") context.navigate(path);',
'    else context.onNotice(t.unavailable);',
].join('\n');

src = src.slice(0, s) + NEW + src.slice(e + endMark.length);
fs.writeFileSync(F, src, { encoding: 'utf8' });

const v = fs.readFileSync(F, 'utf8');
console.log('VERIFY_NO_ISDOHA =', v.indexOf('isDoha') === -1);
console.log('VERIFY_NAVIGATE  =', v.includes('context.navigate(path)'));
console.log('ok');