import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
let s = fs.readFileSync(D, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const LT = String.fromCharCode(60);
const GT = String.fromCharCode(62);

const oldTotals = '    return { room, rate, base: rate ? (rate.base ?? rate.tot - rate.tax) : 0, tax: rate ? rate.tax : 0, total: rate ? rate.tot : 0 };';
if (s.indexOf(oldTotals) === -1) { console.error('NO_TOTALS'); process.exit(1); }
s = s.replace(oldTotals, [
  '    const total = rate ? rate.tot : 0;',
  '    const base = rate ? (rate.base ?? Math.max(0, rate.tot - (rate.tax ?? 0))) : 0;',
  '    const tax = rate ? (rate.tax ?? Math.max(0, total - base)) : 0;',
  '    return { room, rate, base, tax, total };',
].join(EOL));

const a = s.indexOf('  function checkoutView(roomIndex: number): string {');
const b = s.indexOf('  function openCheckout(');
if (a === -1 || b === -1 || b < a) { console.error('NO_VIEW_RANGE'); process.exit(1); }

let fn = [
  '  function checkoutView(roomIndex: number): string {',
  '    const d = data;',
  '    if (!d) return "";',
  '    const t = checkoutTotals(roomIndex);',
  '    const nights = Math.max(',
  '      1,',
  '      Math.round(',
  '        (new Date(stay.checkout).getTime() -',
  '          new Date(stay.checkin).getTime()) /',
  '          86400000',
  '      ) || 1',
  '    );',
  '    const money = (n: number) =>',
  '      `QAR ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;',
  '    const day = (v: string) => {',
  '      const dt = new Date(v);',
  '      return isNaN(dt.getTime())',
  '        ? v',
  '        : dt.toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long" });',
  '    };',
  '    const row = (label: string, value: string, style = "") =>',
  '      `«div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:7px 0;${style}"»«span»${label}«/span»«span»${value}«/span»«/div»`;',
  '    return `',
  '  «div data-test="hotel-checkout" style="background:#f5f4ff;padding:24px 16px 56px;min-height:60vh"»',
  '    «div style="max-width:1180px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:20px;align-items:start"»',
  '      «div»',
  '        «div style="background:#fff;border-radius:20px;padding:24px;margin-bottom:20px;box-shadow:0 1px 2px rgba(20,20,60,.04)"»',
  '          «div style="display:flex;align-items:center;justify-content:space-between;gap:12px"»',
  '            «h2 style="margin:0;font-size:20px;font-weight:700"»إقامتك في الفندق بالتوقيت المحلي«/h2»',
  '            «span style="display:inline-flex;width:22px;height:22px;border-radius:50%;background:#e9e8f6;color:#5a5cf0;align-items:center;justify-content:center;font-size:13px;font-weight:700"»!«/span»',
  '          «/div»',
  '          «div style="margin-top:16px;display:grid;gap:12px;color:#3a3a4a;font-size:15px"»',
  '            «div style="display:flex;justify-content:space-between;gap:12px"»«span»تسجيل الوصول من«/span»«span»ظهراً، ${day(stay.checkin)}«/span»«/div»',
  '            «div style="display:flex;justify-content:space-between;gap:12px"»«span»تسجيل المغادرة حتى«/span»«span»ظهراً، ${day(stay.checkout)}«/span»«/div»',
  '          «/div»',
  '          «div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:14px;font-weight:700;font-size:15px"»«span»غير قابل للاسترداد«/span»«span style="width:15px;height:15px;border-radius:4px;background:#c9c8dc;display:inline-block"»«/span»«/div»',
  '        «/div»',
  '        «div style="background:#fff;border-radius:20px;padding:24px;box-shadow:0 1px 2px rgba(20,20,60,.04)"»',
  '          «h2 style="margin:0;font-size:22px;font-weight:700"»من سيقوم بتسجيل الوصول؟«/h2»',
  '          «p style="margin:8px 0 0;font-size:14px;color:#6b6b80"»يرجى إدخال بيانات الهوية باستخدام الأحرف الإنجليزية«/p»',
  '          «div style="display:flex;gap:22px;margin-top:16px;justify-content:flex-end"»',
  '            «label style="display:inline-flex;align-items:center;gap:8px;font-size:15px"»«span»السيد«/span»«input type="radio" name="checkout-title" value="mr" style="width:22px;height:22px;accent-color:#5a5cf0" /»«/label»',
  '            «label style="display:inline-flex;align-items:center;gap:8px;font-size:15px"»«span»السيدة«/span»«input type="radio" name="checkout-title" value="mrs" style="width:22px;height:22px;accent-color:#5a5cf0" /»«/label»',
  '            «label style="display:inline-flex;align-items:center;gap:8px;font-size:15px"»«span»الآنسة«/span»«input type="radio" name="checkout-title" value="ms" style="width:22px;height:22px;accent-color:#5a5cf0" /»«/label»',
  '          «/div»',
  '          «div style="display:grid;gap:12px;margin-top:18px"»',
  '            «input style="width:100%;height:54px;border:1px solid #e7e7f0;background:#f8f8fc;border-radius:12px;padding:0 16px;font-size:15px" data-test="checkout-first-name" placeholder="الاسم الأول" /»',
  '            «input style="width:100%;height:54px;border:1px solid #e7e7f0;background:#f8f8fc;border-radius:12px;padding:0 16px;font-size:15px" data-test="checkout-last-name" placeholder="اسم العائلة" /»',
  '            «input style="width:100%;height:54px;border:1px solid #e7e7f0;background:#f8f8fc;border-radius:12px;padding:0 16px;font-size:15px" type="email" dir="ltr" data-test="checkout-email" placeholder="البريد الإلكتروني" /»',
  '            «div style="display:flex;align-items:center;gap:10px;height:54px;border:1px solid #e7e7f0;background:#f8f8fc;border-radius:12px;padding:0 14px"»',
  '              «span style="font-size:15px;color:#3a3a4a"»+974«/span»',
  '              «input style="flex:1;border:0;background:transparent;height:100%;font-size:15px;text-align:right" type="tel" dir="ltr" data-test="checkout-phone" placeholder="0000 0000" /»',
  '              «span style="width:26px;height:20px;border-radius:3px;background:#8a1538;display:inline-block"»«/span»',
  '            «/div»',
  '          «/div»',
  '        «/div»',
  '      «/div»',
  '      «aside»',
  '        «div style="background:#fff;border-radius:20px;padding:24px;position:sticky;top:16px;box-shadow:0 1px 2px rgba(20,20,60,.04)"»',
  '          «h2 style="margin:0 0 16px;font-size:20px;font-weight:700"»تفاصيل السعر«/h2»',
  '          «div style="background:#f4f3fb;border-radius:14px;padding:16px;font-size:15px;color:#2b2b3a"»',
  '            ${row(`${nights} ليلة`, `${money(perNight)} لكل ليلة`)}',
  '            ${row("المجموع الفرعي", money(t.base))}',
  '            ${row("الضرائب والرسوم", money(t.tax), "color:#8b8ba0")}',
  '            «div style="height:1px;background:#e2e1ee;margin:10px 0"»«/div»',
  '            ${row("المجموع", money(t.total), "font-size:19px;font-weight:700")}',
  '          «/div»',
  '          «button type="button" class="hotel-checkout__submit" style="width:100%;height:56px;margin-top:18px;border:0;border-radius:12px;background:#5a5cf0;color:#fff;font-size:17px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:12px;cursor:pointer"»«span style="font-size:20px"»←«/span»«span»دفع ${money(t.total)}«/span»«/button»',
  '          «p style="margin:14px 0 0;text-align:center;font-size:13px;color:#6b6b80"»بمتابعتك فإنك توافق على أحكام وسياسة الدفع«/p»',
  '        «/div»',
  '      «/aside»',
  '    «/div»',
  '    «p style="margin:36px 0 0;text-align:center;font-size:12px;color:#9b9bb0"»All payments are protected by SSL. This site is protected by reCAPTCHA«/p»',
  '  «/div»`;',
  '  }',
  '',
].join(EOL);

fn = fn.split('«').join(LT).split('»').join(GT);

s = s.slice(0, a) + fn + s.slice(b);
fs.writeFileSync(D, s, 'utf8');

console.log('V_BG', s.includes('background:#f5f4ff'));
console.log('V_PRICE', s.includes('تفاصيل السعر'));
console.log('V_PAY', s.includes('دفع ${money(t.total)}'));
console.log('V_REFUND', s.includes('غير قابل للاسترداد'));
console.log('V_TAX', s.includes('const tax = rate ?'));
const i = s.indexOf('function checkoutView');
console.log('---HEAD---');
console.log(s.slice(i, i + 700));