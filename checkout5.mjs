import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
let s = fs.readFileSync(D, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const has = t => s.indexOf(t) !== -1;

console.log('STATE isCheckout', has('isCheckout'));
console.log('STATE checkoutView', has('function checkoutView'));
console.log('STATE openCheckout', has('function openCheckout'));
console.log('STATE reloadHook', has('openCheckout(Number(query.get("room_index")'));
console.log('STATE submitNotice', has('.hotel-checkout__submit'));

if (!has('isCheckout')) {
  const re = /^[ \t]*const id = dohaHotelIdFromRoute\(routePath\);[ \t]*$/m;
  if (!re.test(s)) { console.error('NO_ID_LINE'); process.exit(1); }
  const rep = [
    '  const qs = new URLSearchParams(context.route.match(/\\?([^#]*)/)?.[1] ?? "");',
    '  const isCheckout = /travel\\/hotels\\/checkout$/.test(routePath);',
    '  const id = isCheckout ? qs.get("property_id") : dohaHotelIdFromRoute(routePath);',
  ].join(EOL);
  s = s.replace(re, rep);
}

if (!has('.hotel-checkout__submit')) {
  const anchor = '  const section = () => pageEl.querySelector';
  if (!has(anchor)) { console.error('NO_SECTION'); process.exit(1); }
  const lineEnd = s.indexOf(EOL, s.indexOf(anchor));
  const block = [
    '  on(pageEl, "click", event => {',
    '    if ((event.target as Element).closest(".hotel-checkout__submit")) context.onNotice(BOUNDARY);',
    '  });',
  ].join(EOL) + EOL;
  s = s.slice(0, lineEnd + EOL.length) + block + s.slice(lineEnd + EOL.length);
}

fs.writeFileSync(D, s, 'utf8');

console.log('VERIFY_ROUTE', has('isCheckout ?'));
console.log('VERIFY_VIEW', has('function checkoutView'));
console.log('VERIFY_SELECT', has('openCheckout(Number(cardEl'));
console.log('VERIFY_RELOAD', has('openCheckout(Number(query.get("room_index")'));
console.log('VERIFY_SUBMIT', has('.hotel-checkout__submit'));

const i = s.indexOf('const qs = new URLSearchParams');
console.log('---REGION---');
console.log(s.slice(Math.max(0, i - 500), i + 500));