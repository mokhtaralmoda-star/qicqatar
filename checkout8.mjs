import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
let s = fs.readFileSync(D, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const rep = (old, neu) => {
  if (s.indexOf(old) === -1) { console.error('MISS: ' + old.split(EOL)[0]); process.exit(1); }
  s = s.replace(old, neu);
};

rep([
  '    const nights = Math.max(',
  '      1,',
  '      Math.round(',
  '        (new Date(stay.checkout).getTime() -',
  '          new Date(stay.checkin).getTime()) /',
  '          86400000',
  '      ) || 1',
  '    );',
].join(EOL), [
  '    const inRaw = qs.get("checkin_date") ?? "";',
  '    const outRaw = qs.get("checkout_date") ?? "";',
  '    const span = Math.round(',
  '      (new Date(outRaw).getTime() - new Date(inRaw).getTime()) / 86400000',
  '    );',
  '    const nights = span > 0 ? span : 1;',
].join(EOL));

rep('ظهراً، ${day(stay.checkin)}', 'ظهراً، ${day(inRaw)}');
rep('ظهراً، ${day(stay.checkout)}', 'ظهراً، ${day(outRaw)}');

rep('    pageEl.innerHTML = checkoutView(roomIndex);', [
  '    try {',
  '      pageEl.innerHTML = checkoutView(roomIndex);',
  '    } catch (err) {',
  '      console.error("checkout render failed", err);',
  '      return;',
  '    }',
].join(EOL));

rep('      if (isCheckout) openCheckout(Number(query.get("room_index") ?? 0), true);',
    '      if (isCheckout) openCheckout(Number(qs.get("room_index") ?? 0), true);');

const stayAnchor = '    installStayForm(root);';
if (s.indexOf('openCheckout(Number(qs.get("room_index") ?? 0), true);\n') === -1) { /* noop */ }
if (s.split(stayAnchor).length - 1 !== 1) { console.error('STAY_ANCHOR'); process.exit(1); }
s = s.replace(stayAnchor, stayAnchor + EOL + '    if (isCheckout) openCheckout(Number(qs.get("room_index") ?? 0), true);');

fs.writeFileSync(D, s, 'utf8');
console.log('V_QS', s.includes('qs.get("checkin_date")'));
console.log('V_TRY', s.includes('checkout render failed'));
console.log('V_RENDER_HOOK', s.includes('installStayForm(root);' + EOL + '    if (isCheckout)'));
console.log('V_NO_QUERY', !s.includes('query.get("room_index")'));