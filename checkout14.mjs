import fs from 'node:fs';
const D = 'client/src/lib/product-controls/hotels-details.ts';
const C = 'client/src/lib/product-controls/hotels-checkout.css';
let s = fs.readFileSync(D, 'utf8');
const EOL = s.includes('\r\n') ? '\r\n' : '\n';

const css = `.hotel-checkout{width:100%;max-inline-size:1440px;margin-inline:auto;padding:28px 40px 8px;box-sizing:border-box}
.hotel-checkout__content{display:grid;grid-template-columns:minmax(0,1fr) 480px;grid-template-areas:"booking summary" "guest summary";gap:24px;align-items:start}
.hotel-checkout__card{background:#fff;border-radius:24px;padding:32px 36px}
.hotel-checkout__booking{grid-area:booking}
.hotel-checkout__guest{grid-area:guest}
.hotel-checkout__summary{grid-area:summary;position:sticky;inset-block-start:24px}
.checkout-booking{display:flex;flex-direction:column;gap:24px}
.checkout-booking__back{display:inline-flex;align-items:center;gap:12px;color:#5b5b70;text-decoration:none;align-self:flex-start;font-size:16px}
.checkout-booking__head{display:flex;flex-direction:column;gap:12px}
.checkout-booking__hotel{margin:0;font-size:36px;font-weight:600;line-height:46px;color:#1c1c28}
.checkout-booking__dates{margin:0;font-size:16px;font-weight:500;color:#1c1c28}
.checkout-booking__room{display:flex;align-items:flex-start;gap:16px}
.checkout-booking__room-info{display:flex;flex-direction:column;gap:16px;min-width:0}
.checkout-booking__room-name{margin:0;font-size:24px;font-weight:600;line-height:32px;color:#1c1c28}
.checkout-booking__room-image{width:129px;height:76px;border-radius:12px;object-fit:cover;flex:none}
.checkout-booking__chips{display:flex;flex-wrap:wrap;gap:8px}
.checkout-booking__chip{background:#f1f0fb;border-radius:8px;padding:8px 12px;font-size:14px;color:#3a3a4a}
.checkout-booking__block{display:flex;flex-direction:column;gap:10px}
.checkout-booking__block-title{display:flex;align-items:center;gap:12px;font-size:18px;font-weight:600;color:#1c1c28}
.checkout-booking__cell{display:flex;justify-content:space-between;gap:16px;padding-block:12px;font-size:16px;color:#1c1c28}
.checkout-booking__cell+.checkout-booking__cell{border-block-start:1px solid #ececf4}
.checkout-booking__cell-value{color:#5b5b70;display:inline-flex;align-items:center}
.checkout-booking__policies{display:flex;flex-direction:column;gap:10px}
.guest-details-form{display:flex;flex-direction:column;gap:20px}
.guest-details-form__head{display:flex;flex-direction:column;gap:12px}
.guest-details-form__title{margin:0;font-size:24px;font-weight:600;line-height:32px;color:#1c1c28}
.guest-details-form__subtitle{margin:0;font-size:16px;color:#1c1c28}
.guest-details-form__radios{display:grid;grid-template-columns:repeat(3,140px);gap:20px;padding-block:12px}
.guest-details-form__radio{display:flex;align-items:center;gap:10px;font-size:16px}
.guest-details-form__radio input{width:22px;height:22px;accent-color:#6568f4;margin:0}
.guest-details-form__fields{display:grid;gap:12px}
.guest-details-form__field{width:100%;height:56px;border:1px solid #e9e9f3;background:#f7f7fb;border-radius:12px;padding:0 18px;font-size:16px;font-family:inherit}
.guest-details-form__phone{display:flex;align-items:center;gap:12px;height:56px;border:1px solid #e9e9f3;background:#f7f7fb;border-radius:12px;padding:0 16px}
.guest-details-form__phone input{flex:1;border:0;background:transparent;height:100%;font-size:16px;font-family:inherit;text-align:right}
.checkout-price-summary{display:flex;flex-direction:column;gap:20px}
.checkout-price-summary__title{margin:0;font-size:20px;font-weight:600;color:#1c1c28}
.checkout-price-summary__breakdown{display:flex;flex-direction:column;background:#f4f3fb;border-radius:16px;padding:6px 18px;font-size:16px;color:#1c1c28}
.checkout-price-summary__row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding-block:12px}
.checkout-price-summary__row+.checkout-price-summary__row{border-block-start:1px solid #e4e3ef}
.checkout-price-summary__row--muted{color:#8b8ba0}
.checkout-price-summary__row--total{font-size:20px;font-weight:700}
.checkout-price-summary__label{display:inline-flex;align-items:center;gap:8px}
.checkout-price-summary__info{display:inline-flex;width:17px;height:17px;border-radius:50%;background:#dedde9;color:#6b6b80;align-items:center;justify-content:center;font-size:11px;font-weight:700}
.checkout-price-summary__submit{width:100%;height:56px;border:0;border-radius:14px;background:#6568f4;color:#fff;font-size:17px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:12px;cursor:pointer;font-family:inherit}
.checkout-price-summary__terms{margin:0;text-align:center;font-size:14px;color:#5b5b70}
.checkout-price-summary__terms-link{color:#1c1c28}
.hotel-checkout__footer-note{margin:32px 0 0;text-align:center;font-size:13px;color:#8b8ba0}
@media (max-width:1023px){.hotel-checkout{padding:16px}.hotel-checkout__content{grid-template-columns:1fr;grid-template-areas:"booking" "guest" "summary"}.hotel-checkout__card{padding:20px}.hotel-checkout__summary{position:static}}
`;
fs.writeFileSync(C, css, 'utf8');

const imp = 'import { dohaHotelIdFromRoute } from "../original-flow-pages";';
if (s.indexOf(imp) === -1) { console.error('NO_IMPORT'); process.exit(1); }
if (s.indexOf('hotels-checkout.css') === -1) {
  s = s.replace(imp, imp + EOL + 'import "./hotels-checkout.css";');
}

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
  '    const svg = (path: string) =>',
  '      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;',
  '    const backIcon = svg(`<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>`);',
  '    const payIcon = svg(`<path d="M19 12H5"/><path d="M11 18l-6-6 6-6"/>`);',
  '    const infoIcon = svg(`<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>`);',
  '    const tagIcon =',
  '      `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2A2 2 0 0 1 3 12V5a2 2 0 0 1 2-2h7a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 0 2.6Z"/><circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none"/></svg>`;',
  '    const thumb = t.room?.imgs?.[0] ?? d.imgs?.[0] ?? "";',
  '    const beds = (t.rate?.b ?? []).filter(Boolean).join(" · ");',
  '    return `',
  '  «div class="hotel-checkout" data-test="hotel-checkout"»',
  '    «div class="hotel-checkout__content"»',
  '      «div class="hotel-checkout__card hotel-checkout__booking"»',
  '        «div class="checkout-booking"»',
  '          «a class="checkout-booking__back" href="/${context.locale}/travel/hotels/qatar/doha/${hotelId}${stayQuery()}"»${backIcon}«span»عودة«/span»«/a»',
  '          «div class="checkout-booking__head"»',
  '            «h1 class="checkout-booking__hotel" dir="auto"»${esc(d.name)}«/h1»',
  '            «p class="checkout-booking__dates"»${day(inRaw)} – ${day(outRaw)} · ${nights} ليلة«/p»',
  '          «/div»',
  '          «div class="checkout-booking__room"»',
  '            «div class="checkout-booking__room-info"»',
  '              «p class="checkout-booking__room-name" dir="auto"»${esc(t.room?.name ?? "")}«/p»',
  '              «div class="checkout-booking__chips"»',
  '                ${beds ? `«span class="checkout-booking__chip"»${esc(beds)}«/span»` : ""}',
  '                «span class="checkout-booking__chip"»${stay.adults + stay.children} الضيوف«/span»',
  '              «/div»',
  '            «/div»',
  '            ${thumb ? `«img class="checkout-booking__room-image" src="${thumb}" alt="" /»` : ""}',
  '          «/div»',
  '          «div class="checkout-booking__block"»',
  '            «div class="checkout-booking__block-title"»${infoIcon}«span»إقامتك في الفندق بالتوقيت المحلي«/span»«/div»',
  '            «div»',
  '              «div class="checkout-booking__cell"»«span»تسجيل الوصول من«/span»«span class="checkout-booking__cell-value"»3 م، ${day(inRaw)}«/span»«/div»',
  '              «div class="checkout-booking__cell"»«span»تسجيل المغادرة حتى«/span»«span class="checkout-booking__cell-value"»12 م، ${day(outRaw)}«/span»«/div»',
  '            «/div»',
  '          «/div»',
  '          «div class="checkout-booking__policies"»',
  '            «div class="checkout-booking__cell"»«span»غير قابل للاسترداد«/span»«span class="checkout-booking__cell-value"»${tagIcon}«/span»«/div»',
  '          «/div»',
  '        «/div»',
  '      «/div»',
  '      «div class="hotel-checkout__card hotel-checkout__guest"»',
  '        «div class="guest-details-form"»',
  '          «div class="guest-details-form__head"»',
  '            «h2 class="guest-details-form__title"»من سيقوم بتسجيل الوصول؟«/h2»',
  '            «p class="guest-details-form__subtitle"»يرجى إدخال بيانات الهوية باستخدام الأحرف الإنجليزية«/p»',
  '          «/div»',
  '          «div class="guest-details-form__radios"»',
  '            «label class="guest-details-form__radio"»«input type="radio" name="checkout-title" value="mr" /»«span»السيد«/span»«/label»',
  '            «label class="guest-details-form__radio"»«input type="radio" name="checkout-title" value="mrs" /»«span»السيدة«/span»«/label»',
  '            «label class="guest-details-form__radio"»«input type="radio" name="checkout-title" value="ms" /»«span»الآنسة«/span»«/label»',
  '          «/div»',
  '          «div class="guest-details-form__fields"»',
  '            «input class="guest-details-form__field" data-test="checkout-first-name" placeholder="الاسم الأول" /»',
  '            «input class="guest-details-form__field" data-test="checkout-last-name" placeholder="اسم العائلة" /»',
  '            «input class="guest-details-form__field" type="email" dir="ltr" data-test="checkout-email" placeholder="البريد الإلكتروني" /»',
  '            «div class="guest-details-form__phone"»',
  '              «input type="tel" dir="ltr" data-test="checkout-phone" placeholder="0000 0000" /»',
  '              «span style="font-size:16px;color:#3a3a4a"»974+«/span»',
  '              «span style="width:30px;height:22px;border-radius:3px;background:#8a1538;display:inline-block"»«/span»',
  '            «/div»',
  '          «/div»',
  '        «/div»',
  '      «/div»',
  '      «div class="hotel-checkout__card hotel-checkout__summary"»',
  '        «div class="checkout-price-summary"»',
  '          «h2 class="checkout-price-summary__title"»تفاصيل السعر«/h2»',
  '          «div class="checkout-price-summary__breakdown"»',
  '            «div class="checkout-price-summary__row"»«span»${nights} ليلة«/span»«span»${money(checkoutNightly)} لكل ليلة«/span»«/div»',
  '            «div class="checkout-price-summary__row"»«span»المجموع الفرعي«/span»«span»${money(t.base)}«/span»«/div»',
  '            «div class="checkout-price-summary__row checkout-price-summary__row--muted"»«span class="checkout-price-summary__label"»الضرائب والرسوم«span class="checkout-price-summary__info"»i«/span»«/span»«span»${money(t.tax)}«/span»«/div»',
  '            «div class="checkout-price-summary__row checkout-price-summary__row--total"»«span»المجموع«/span»«span»${money(t.total)}«/span»«/div»',
  '          «/div»',
  '          «div class="checkout-price-summary__actions"»',
  '            «button type="button" class="checkout-price-summary__submit hotel-checkout__submit"»${payIcon}«span»دفع ${money(t.total)}«/span»«/button»',
  '            «p class="checkout-price-summary__terms"»بمتابعتك فإنك توافق على «a class="checkout-price-summary__terms-link" href="#"»أحكام وسياسة الدفع«/a»«/p»',
  '          «/div»',
  '        «/div»',
  '      «/div»',
  '    «/div»',
  '    «p class="hotel-checkout__footer-note"»All payments are protected by SSL. This site is protected by reCAPTCHA«/p»',
  '  «/div»`;',
  '  }',
  '',
].join(EOL);

fn = fn.split('«').join(LT).split('»').join(GT);
s = s.slice(0, a) + fn + s.slice(b);
fs.writeFileSync(D, s, 'utf8');

console.log('CSS', fs.existsSync(C));
console.log('IMPORT', s.includes('hotels-checkout.css'));
console.log('CLASS', s.includes('hotel-checkout__content'));
console.log('SUBMIT', s.includes('hotel-checkout__submit'));