import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
let s = fs.readFileSync(D, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';

const a = '  const id = dohaHotelIdFromRoute(routePath);';
if (s.indexOf(a) === -1) { console.error('NO_ID'); process.exit(1); }
if (s.indexOf('isCheckout') === -1) {
  s = s.replace(a, [
    '  const qs = new URLSearchParams(context.route.match(/\\?([^#]*)/)?.[1] ?? "");',
    '  const isCheckout = /travel\\/hotels\\/checkout$/.test(routePath);',
    '  const id = isCheckout ? qs.get("property_id") : dohaHotelIdFromRoute(routePath);',
  ].join(EOL));
}

const insert = [
  '  function checkoutTotals(roomIndex: number) {',
  '    const room = rooms[roomIndex];',
  '    const state = roomStates[roomIndex];',
  '    const rate = room && state ? ratesFor(room, state.refundable)[state.rate] : undefined;',
  '    return { room, rate, base: rate ? (rate.base ?? rate.tot - rate.tax) : 0, tax: rate ? rate.tax : 0, total: rate ? rate.tot : 0 };',
  '  }',
  '',
  '  function checkoutView(roomIndex: number): string {',
  '    const d = data;',
  '    if (!d) return "";',
  '    const t = checkoutTotals(roomIndex);',
  '    const line = (label: string, value: string, style = "") => `
${label}
${value}
`;',
  '    return `',
  '  
',
  '    
العودة إلى الفندق
',
  '    
',
  '      
إتمام الحجز
',
  '      
',
  '        
',
  '          
${esc(d.name)}
',
  '          
${esc(d.address)}

',
  '          
${esc(t.room?.name ?? "")}

',
  '          
${dateRange(stay.checkin, stay.checkout)} · ${guestsLabel("ar", stay.adults + stay.children)}

',
  '          
',
  '            
الاسم الأول
',
  '            
الكنية
',
  '            
البريد الإلكتروني
',
  '            
رقم الهاتف
',
  '          
',
  '        
',
  '        
',
  '          
ملخص السعر
',
  '          ${line("سعر الغرفة", currency(Math.round(t.base)))}',
  '          ${line("الضرائب والرسوم", currency(Math.round(t.tax)))}',
  '          ${line("الإجمالي", currency(Math.round(t.total)), "border-top:1px solid #e5e7eb;margin-top:6px;padding-top:8px;font-weight:600")}',
  '          
تأكيد الحجز
',
  '        
',
  '      
',
  '    
',
  '  
`;',
  '  }',
  '',
  '  function openCheckout(roomIndex: number, initial = false) {',
  '    if (!rooms[roomIndex]) return;',
  '    if (!initial) {',
  '      const q = new URLSearchParams(query);',
  '      q.set("property_id", hotelId);',
  '      q.set("room_index", String(roomIndex));',
  '      try {',
  '        History.prototype.pushState.call(window.history, window.history.state, "", `/${context.locale}/travel/hotels/checkout?${q.toString()}`);',
  '      } catch { /* ignore */ }',
  '    }',
  '    pageEl.innerHTML = checkoutView(roomIndex);',
  '    window.scrollTo({ top: 0 });',
  '  }',
  '',
  '  // ---------- markup ----------',
].join(EOL);

const m = '  // ---------- markup ----------';
if (s.indexOf(m) === -1) { console.error('NO_MARKUP'); process.exit(1); }
s = s.replace(m, insert);

const sel = [
  '    if (target.closest("[data-local-room-select]")) {',
  '      stop();',
  '      const selBtn = target.closest("[data-local-room-select]") as HTMLElement;',
  '      const cardEl = selBtn.closest("[data-local-room]") as HTMLElement | null;',
  '      openCheckout(Number(cardEl?.dataset.localRoom ?? 0));',
  '      return;',
  '    }',
].join(EOL);
const oldSel = [
  '    if (target.closest("[data-local-room-select]")) {',
  '      stop();',
  '      context.onNotice(BOUNDARY);',
  '      return;',
  '    }',
].join(EOL);
if (s.indexOf(oldSel) === -1) { console.error('NO_SELECT'); process.exit(1); }
s = s.replace(oldSel, sel);

const anchor = '  const section = () => pageEl.querySelector';
if (s.indexOf(anchor) === -1) { console.error('NO_SECTION'); process.exit(1); }
if (s.indexOf('hotel-checkout__submit")) context.onNotice') === -1) {
  const lineEnd = s.indexOf(EOL, s.indexOf(anchor));
  s = s.slice(0, lineEnd + EOL.length) + '  on(pageEl, "click", event => {' + EOL + '    if ((event.target as Element).closest(".hotel-checkout__submit")) context.onNotice(BOUNDARY);' + EOL + '  });' + EOL + s.slice(lineEnd + EOL.length);
}

const after = '      render();';
if (s.indexOf(after) === -1) { console.error('NO_RENDER'); process.exit(1); }
s = s.replace(after, after + EOL + '      if (isCheckout) openCheckout(Number(query.get("room_index") ?? 0), true);');

fs.writeFileSync(D, s, 'utf8');
console.log('VERIFY_ROUTE', s.includes('isCheckout ?'));
console.log('VERIFY_VIEW', s.includes('function checkoutView'));
console.log('VERIFY_SELECT', s.includes('openCheckout(Number(cardEl'));
console.log('VERIFY_RELOAD', s.includes('openCheckout(Number(query.get("room_index")'));