import fs from 'node:fs';
const C = 'client/src/lib/product-controls/hotels-checkout.css';
const css = `.hotel-checkout{width:100%;max-inline-size:1440px;margin-inline:auto;padding:28px 40px 40px;box-sizing:border-box;background:#f4f3ff;min-block-size:100vh;border-radius:0 0 24px 24px}
.hotel-checkout__content{display:grid;grid-template-columns:minmax(0,740fr) minmax(0,480fr);grid-template-areas:"booking summary" "guest summary";gap:24px;align-items:start}
.hotel-checkout__card{background:#fff;border-radius:24px;padding:32px 36px;box-shadow:0 1px 2px rgba(20,20,60,.06)}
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
.guest-details-form__radio{display:flex;align-items:center;gap:10px;font-size:16px;cursor:pointer}
.guest-details-form__radio input{width:22px;height:22px;accent-color:#6568f4;margin:0;flex:none}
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
.checkout-price-summary__terms-link{color:#1c1c28;text-decoration:underline}
.hotel-checkout__footer-note{margin:32px 0 0;text-align:center;font-size:13px;color:#8b8ba0}
@media (max-width:1023px){.hotel-checkout{padding:16px}.hotel-checkout__content{grid-template-columns:1fr;grid-template-areas:"booking" "guest" "summary"}.hotel-checkout__card{padding:20px}.hotel-checkout__summary{position:static}}
`;
fs.writeFileSync(C, css, 'utf8');
console.log('BG', css.includes('background:#f4f3ff'));
console.log('SHADOW', css.includes('box-shadow:0 1px 2px rgba(20,20,60,.06)'));
console.log('BREAKDOWN', css.includes('__breakdown{display:flex;flex-direction:column;background:#f4f3fb'));