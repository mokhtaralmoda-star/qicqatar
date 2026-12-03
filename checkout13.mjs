import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
let s = fs.readFileSync(D, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';
const LT = String.fromCharCode(60);
const GT = String.fromCharCode(62);

const a = s.indexOf('  function checkoutView(roomIndex: number): string {');
const b = s.indexOf('  function openCheckout(');
if (a === -1 || b === -1 || b < a) { console.error('NO_RANGE'); process.exit(1); }

let fn = [
  '  function checkoutView(roomIndex: number): string {',
  '    const d = data;',
  '    if (!d) return "";',
  '    const t = checkoutTotals(roomIndex);',
  '    const inRaw = qs.get("checkin_date") ?? "";',
  '    const outRaw = qs.get("checkout_date") ?? "";',
  '    const span = Math.round(',
  '      (new Date(outRaw).getTime() - new Date(inRaw).getTime()) / 86400000',
  '    );',
  '    const nights = span > 0 ? span : 1;',
  '    const checkoutNightly = nights ? t.total / nights : t.total;',
  '    const money = (n: number) =>',
  '      `QAR ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;',
  '    const day = (v: string) => {',
  '      const dt = new Date(v);',
  '      return isNaN(dt.getTime())',
  '        ? v',
  '        : dt.toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long" });',
  '    };',
  '    const hair = "height:1px;background:#eceaf6;margin:6px 0";',
  '    const priceRow = (label: string, value: string, extra = "") =>',
  '      `«div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;${extra}"»«span»${label}«/span»«span»${value}«/span»«/div»`;',
  '    const chipStyle = "background:#f1f0fb;border-radius:8px;padding:6px 12px;font-size:14px;color:#3a3a4a";',
  '    const thumb = t.room?.imgs?.[0] ?? d.imgs?.[0] ?? "";',
  '    const beds = (t.rate?.b ?? []).filter(Boolean).join(" · ");',
  '    return `',
  '  «div data-test="hotel-checkout" style="background:#f4f3ff;padding:24px 16px 40px;min-height:70vh"»',
  '    «div style="max-width:1560px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr) 520px;gap:20px;align-items:start"»',
  '      «div»',
  '        «div style="background:#fff;border-radius:24px;padding:28px 30px;box-shadow:0 1px 2px rgba(20,20,60,.04)"»',
  '          «div style="display:flex;justify-content:flex-start"»',
  '            «a href="/${context.locale}/travel/hotels/qatar/doha/${hotelId}${stayQuery()}" style="display:inline-flex;align-items:center;gap:8px;color:#2b2b3a;font-size:16px;text-decoration:none"»عودة «span style="font-size:18px"»→«/span»«/a»',
  '          «/div»',
  '          «h1 dir="auto" style="margin:18px 0 0;font-size:30px;font-weight:800;line-height:1.3"»${esc(d.name)}«/h1»',
  '          «p style="margin:12px 0 0;font-size:16px;font-weight:600"»${day(inRaw)} – ${day(outRaw)} · ${nights} ليلة«/p»',
  '          «div style="display:flex;align-items:flex-start;justify-content:space-between;gap:20px;margin-top:26px"»',
  '            «div style="min-width:0"»',
  '              «p dir="auto" style="margin:0;font-size:21px;font-weight:700;line-height:1.4"»${esc(t.room?.name ?? "")}«/p»',
  '              «div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px"»',
  '                ${beds ? `«span style="${chipStyle}"»${esc(beds)}«/span»` : ""}',
  '                «span style="${chipStyle}"»${stay.adults + stay.children} الضيوف«/span»',
  '              «/div»',
  '            «/div»',
  '            ${thumb ? `«img src="${thumb}" alt="" style="width:150px;height:92px;object-fit:cover;border-radius:14px;flex:none" /»` : ""}',
  '          «/div»',
  '          «div style="margin-top:34px"»',
  '            «div style="display:flex;align-items:center;gap:10px;font-size:18px;font-weight:700"»',
  '              «span style="display:inline-flex;width:22px;height:22px;border-radius:50%;background:#eeedf8;color:#5a5cf0;align-items:center;justify-content:center;font-size:13px;font-weight:700"»!«/span»',
  '              «span»إقامتك في الفندق بالتوقيت المحلي«/span»',
  '            «/div»',
  '            «div style="display:grid;gap:14px;margin-top:16px;font-size:16px;color:#3a3a4a"»',
  '              «div style="display:flex;justify-content:space-between;gap:16px"»«span»تسجيل الوصول من«/span»«span»3 م، ${day(inRaw)}«/span»«/div»',
  '              «div style="display:flex;justify-content:space-between;gap:16px"»«span»تسجيل المغادرة حتى«/span»«span»12 م، ${day(outRaw)}«/span»«/div»',
  '            «/div»',
  '            «div style="display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:16px;font-size:17px;font-weight:700"»',
  '              «span»غير قابل للاسترداد«/span»',
  '              «span style="width:18px;height:18px;border-radius:5px;background:#c9c8dc;display:inline-block"»«/span»',
  '            «/div»',
  '          «/div»',
  '        «/div»',
  '        «div style="background:#fff;border-radius:24px;padding:28px 30px;margin-top:20px;box-shadow:0 1px 2px rgba(20,20,60,.04)"»',
  '          «h2 style="margin:0;font-size:26px;font-weight:800"»من سيقوم بتسجيل الوصول؟«/h2»',
  '          «p style="margin:10px 0 0;font-size:15px;color:#6b6b80"»يرجى إدخال بيانات الهوية باستخدام الأحرف الإنجليزية«/p»',
  '          «div style="display:flex;gap:34px;margin-top:22px;justify-content:flex-end"»',
  '            «label style="display:inline-flex;align-items:center;gap:9px;font-size:16px"»«span»السيد«/span»«input type="radio" name="checkout-title" value="mr" style="width:22px;height:22px;accent-color:#5a5cf0" /»«/label»',
  '            «label style="display:inline-flex;align-items:center;gap:9px;font-size:16px"»«span»السيدة«/span»«input type="radio" name="checkout-title" value="mrs" style="width:22px;height:22px;accent-color:#5a5cf0" /»«/label»',
  '            «label style="display:inline-flex;align-items:center;gap:9px;font-size:16px"»«span»الآنسة«/span»«input type="radio" name="checkout-title" value="ms" style="width:22px;height:22px;accent-color:#5a5cf0" /»«/label»',
  '          «/div»',
  '          «div style="display:grid;gap:14px;margin-top:24px"»',
  '            «input style="width:100%;height:56px;border:1px solid #ececf5;background:#f8f8fc;border-radius:12px;padding:0 18px;font-size:16px" data-test="checkout-first-name" placeholder="الاسم الأول" /»',
  '            «input style="width:100%;height:56px;border:1px solid #ececf5;background:#f8f8fc;border-radius:12px;padding:0 18px;font-size:16px" data-test="checkout-last-name" placeholder="اسم العائلة" /»',
  '            «input style="width:100%;height:56px;border:1px solid #ececf5;background:#f8f8fc;border-radius:12px;padding:0 18px;font-size:16px" type="email" dir="ltr" data-test="checkout-email" placeholder="البريد الإلكتروني" /»',
  '            «div style="display:flex;align-items:center;gap:12px;height:56px;border:1px solid #ececf5;background:#f8f8fc;border-radius:12px;padding:0 16px"»',
  '              «input style="flex:1;border:0;background:transparent;height:100%;font-size:16px;text-align:right" type="tel" dir="ltr" data-test="checkout-phone" placeholder="0000 0000" /»',
  '              «span style="font-size:16px;color:#3a3a4a"»974+«/span»',
  '              «span style="width:30px;height:22px;border-radius:3px;background:#8a1538;display:inline-block"»«/span»',
  '            «/div»',
  '          «/div»',
  '        «/div»',
  '      «/div»',
  '      «aside»',
  '        «div style="background:#fff;border-radius:24px;padding:28px;position:sticky;top:16px;box-shadow:0 1px 2px rgba(20,20,60,.04)"»',
  '          «h2 style="margin:0 0 18px;font-size:24px;font-weight:800"»تفاصيل السعر«/h2»',
  '          «div style="background:#f4f3fb;border-radius:16px;padding:6px 18px;font-size:16px;color:#2b2b3a"»',
  '            ${priceRow(`${nights} ليلة`, `${money(checkoutNightly)} لكل ليلة`)}',
  '            «div style="${hair}"»«/div»',
  '            ${priceRow("المجموع الفرعي", money(t.base))}',
  '            «div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;color:#8b8ba0"»«span style="display:inline-flex;align-items:center;gap:7px"»الضرائب والرسوم«span style="display:inline-flex;width:17px;height:17px;border-radius:50%;background:#dedde9;color:#6b6b80;align-items:center;justify-content:center;font-size:11px;font-weight:700"»i«/span»«/span»«span»${money(t.tax)}«/span»«/div»',
  '            «div style="${hair}"»«/div»',
  '            ${priceRow("المجموع", money(t.total), "font-size:21px;font-weight:800")}',
  '          «/div»',
  '          «button type="button" class="hotel-checkout__submit" style="width:100%;height:60px;margin-top:20px;border:0;border-radius:14px;background:#5a5cf0;color:#fff;font-size:19px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:14px;cursor:pointer"»«span style="font-size:22px"»←«/span»«span»دفع ${money(t.total)}«/span»«/button»',
  '          «p style="margin:16px 0 0;text-align:center;font-size:14px;color:#6b6b80"»بمتابعتك فإنك توافق على أحكام وسياسة الدفع«/p»',
  '        «/div»',
  '      «/aside»',
  '    «/div»',
  '    «p style="margin:32px 0 0;text-align:center;font-size:13px;color:#9b9bb0"»All payments are protected by SSL. This site is protected by reCAPTCHA«/p»',
  '  «/div»`;',
  '  }',
  '',
].join(EOL);

fn = fn.split('«').join(LT).split('»').join(GT);
s = s.slice(0, a) + fn + s.slice(b);
fs.writeFileSync(D, s, 'utf8');

console.log('V_HEAD', s.includes('عودة «'));
console.log('V_CHIP', s.includes('الضيوف«'));
console.log('V_HAIR', s.includes('const hair ='));
console.log('V_TAXICON', s.includes('الضرائب والرسوم«span'));
console.log('V_THUMB', s.includes('const thumb ='));
const i = s.indexOf('function checkoutView');
console.log('---HEAD---');
console.log(s.slice(i, i + 600));