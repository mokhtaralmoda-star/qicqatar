import fs from 'node:fs';

const P = 'client/src/lib/original-flow-pages.ts';
let s = fs.readFileSync(P, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const has = t => s.indexOf(t) !== -1;

if (!has('travel/hotels/checkout')) {
  const anchor = '  const id = dohaHotelIdFromRoute(route);';
  if (!has(anchor)) { console.error('NO_CAPTURE_ANCHOR'); process.exit(1); }
  const block = [
    '  if (route === "travel/hotels/checkout") {',
    '    const cachedCheckout = fallbackCaptures.get(route);',
    '    if (cachedCheckout) return cachedCheckout;',
    '    const checkoutTemplate = captures.find(',
    '      capture =>',
    '        capture.locale === "ar" &&',
    '        capture.htmlKey === "hotels/ar-saraya-details.html"',
    '    );',
    '    if (!checkoutTemplate) return null;',
    '    const checkoutCapture: OriginalFlowCapture = {',
    '      ...checkoutTemplate,',
    '      route,',
    '      previousRoute: "",',
    '      title: "إتمام الحجز | قطر للتأمين",',
    '    };',
    '    fallbackCaptures.set(route, checkoutCapture);',
    '    return checkoutCapture;',
    '  }',
  ].join(EOL) + EOL;
  s = s.replace(anchor, block + anchor);
  fs.writeFileSync(P, s, 'utf8');
}
console.log('PAGE_ROUTE', s.includes('travel/hotels/checkout'));

const H = 'client/src/lib/product-controls/hotels.ts';
let h = fs.readFileSync(H, 'utf8');
const gateOld = [
  '  if (',
  '    context.locale === "ar" &&',
  '    dohaHotelIdFromRoute(hotelRouteFromContext(context.route))',
  '  )',
].join(EOL);
const gateNew = [
  '  if (',
  '    context.locale === "ar" &&',
  '    (dohaHotelIdFromRoute(hotelRouteFromContext(context.route)) ||',
  '      hotelRouteFromContext(context.route) === "travel/hotels/checkout")',
  '  )',
].join(EOL);
if (!h.includes('travel/hotels/checkout')) {
  if (!h.includes(gateOld)) { console.error('NO_GATE'); process.exit(1); }
  h = h.replace(gateOld, gateNew);
  fs.writeFileSync(H, h, 'utf8');
}
console.log('GATE', h.includes('travel/hotels/checkout'));

const i = s.indexOf('if (route === "travel/hotels/checkout")');
console.log('---REGION---');
console.log(s.slice(Math.max(0, i - 260), i + 680));