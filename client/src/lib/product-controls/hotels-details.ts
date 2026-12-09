/**
import { sendData } from "../store";
 * Local replica of the public hotel details page
 * (/ar/travel/hotels/qatar/doha/{slug-}{id}) for every hotel of the Doha
 * results snapshot. The captured Saraya page provides the layout and CSS; this
 * controller replaces its section with the selected hotel, rendered from a
 * static snapshot of the public details/reviews/rooms responses (2 nights,
 * scaled to the requested stay; rooms captured per guest count). Nothing is
 * sent or stored; booking stops before checkout.
 */
import { dohaHotelIdFromRoute } from "../original-flow-pages";
import "./hotels-checkout.css";
import {
  type HotelDetails,
  type Rate,
  type Room,
  type Stay,
  adaptRooms,
  breakdownQar,
  cancellationLines,
  cheapestRate,
  currency,
  dateRange,
  grade,
  headerGrade,
  imagesCountLabel,
  oneDecimal,
  pageItems,
  parseStay,
  plainQar,
  ratesFor,
  ratingCircles,
  refundableDefault,
  reviewDate,
  reviewGrade,
  reviewSource,
  reviewTrip,
  reviewsCountLabel,
  roomsCountLabel,
  roomsLeftLabel,
  starsLabel,
  upToOneDecimal,
} from "./hotels-details-model";
import {
  defaultStay,
  displayDate,
  guestsLabel,
  installHotelsSearch,
  nightsLabel,
} from "./hotels-search";

type Cleanup = () => void;
export type HotelsDetailsContext = {
  locale: "ar" | "en";
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};
type Svg = Record<string, string>;
type RoomState = { refundable: boolean; rate: number; bed: number };

const ASSETS = "/qic-product-assets/hotels-doha/details";
const BOUNDARY =
  "توقفت النسخة المحلية قبل صفحة الدفع. لم تُرسل بيانات ولم يُنفذ حجز أو دفع.";
const REVIEWS_PAGE = 5;
const AMENITIES_PREVIEW = 8;
const RULE_ORDER = [
  "check_in_instructions",
  "check_in_special_instructions",
  "check_in_begin_time",
  "check_in_end_time",
  "check_in_min_age",
  "know_before_you_go",
  "check_out_time",
  "optional_fee",
  "mandatory_fee",
];
const RULE_TITLES: Record<string, string> = {
  check_in_instructions: "شروط تسجيل الوصول",
  check_in_special_instructions: "شروط تسجيل الوصول الخاصة",
  check_in_begin_time: "تسجيل الوصول من",
  check_in_end_time: "تسجيل الوصول حتى",
  check_in_min_age: "الحد الأدنى للسن",
  know_before_you_go: "معلومات مهمة",
  check_out_time: "تسجيل المغادرة حتى",
  optional_fee: "الرسوم الاختيارية",
  mandatory_fee: "الرسوم الإلزامية",
};
const CATEGORIES: [keyof HotelDetails["ratings"], string][] = [
  ["amenities", "المرافق:"],
  ["condition", "الحالة:"],
  ["service", "الخدمة:"],
  ["comfort", "الراحة:"],
  ["cleanliness", "النظافة:"],
];
const TABS: [string, string][] = [
  ["hotel-overview", "نظرة عامة"],
  ["hotel-rooms", "الغرف"],
  ["hotel-location", "الموقع"],
  ["hotel-check-in", "تسجيل الوصول والمغادرة"],
  ["hotel-rules", "سياسات الفندق"],
  ["hotel-reviews", "التقييمات"],
];
const AMENITY_ICONS: Record<string, string> = {
  wifi: "am_wifi",
  laundry: "am_laundry",
  elevator: "am_elevator",
  "Luggage Storage": "am_luggage",
  "24h_reception": "am_desk24",
  breakfast_free: "am_breakfast",
  breakfast_paid: "am_breakfast",
};

let svgPromise: Promise<Svg> | null = null;
function loadSvg(): Promise<Svg> {
  svgPromise ??= import("./hotels-details-svg.json").then(module => {
    const value = (module.default ?? module) as unknown as Svg;
    const out: Svg = {};
    Object.keys(value).forEach(key => {
      out[key] = value[key].replace(/ data-v-[a-f0-9]+=""/g, "");
    });
    return out;
  });
  return svgPromise;
}
const detailsCache = new Map<string, Promise<HotelDetails | null>>();
function loadDetails(id: string): Promise<HotelDetails | null> {
  let promise = detailsCache.get(id);
  if (!promise) {
    promise = fetch(`${ASSETS}/${id}.json`)
      .then(r => (r.ok ? r.json() : null))
      .then(v => (v && typeof v === "object" && "id" in v ? (v as HotelDetails) : null))
      .catch(() => null);
    detailsCache.set(id, promise);
  }
  return promise;
}
type OccupancyRoom = Room & { k?: number };
/** Rooms captured for another guest count; `null` means no availability. */
function loadOccupancyRooms(id: string, key: string): Promise<OccupancyRoom[] | null> {
  return fetch(`${ASSETS}/rooms/${id}_${key}.json`)
    .then(r => (r.ok ? r.json() : null))
    .then(v => (Array.isArray(v) ? (v as OccupancyRoom[]) : null))
    .catch(() => null);
}

/** Set by the stay form so the reloaded page lands on the rooms list. */
let scrollToRoomsAfterLoad = false;

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
/** Source descriptions are trusted HTML fragments; drop scripts/handlers. */
function safeHtml(html: string): string {
  return html
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}
function img(src: string, alt: string, cls = "base-image", extra = ""): string {
  return `<div class="${cls}"${extra} style="background-image:url('${esc(src)}');background-size:cover;background-position:center;background-repeat:no-repeat"><img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" fetchpriority="auto" class="base-image__img" data-fallback="/qic-product-assets/hotel-placeholder.jpg" onerror="this.onerror=null;this.src=this.dataset.fallback;this.parentElement.classList.remove('img--loading')"></div>`;
}
function button(label: string, attrs: string, variant = "primary", size = "medium"): string {
  const text = size === "medium" ? "text-medium" : "text-small-medium";
  return `<button class="ds-base-button ds-base-button--${size} ds-base-button--${variant} ${text}" ${attrs}><div class="ds-base-button__content"><span class="ds-base-button__content-inner">${label}</span></div></button>`;
}
function seeAll(cls: string, dataTest: string): string {
  return `<button type="button" class="see-all-button text-medium ${cls} ds-base-link ds-base-link--light ds-base-link--button" data-test="${dataTest}"><span class="ds-base-link__content">عرض الكل</span></button>`;
}
function chip(text: string, kind: string, dataTest: string): string {
  return `<span class="hotel-chip hotel-chip--text-secondary hotel-chip--${kind}" dir="ltr" data-test="${dataTest}"><span class="hotel-chip__text text-small-medium">${text}</span></span>`;
}

export function installHotelsDetails(scope: HTMLElement, context: HotelsDetailsContext): Cleanup {
  const routePath = context.route.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, "").replace(/^(?:ar|en)\//, "");
  const qs = new URLSearchParams(context.route.match(/\?([^#]*)/)?.[1] ?? "");
  const isCheckout = /travel\/hotels\/checkout$/.test(routePath);
  const id = isCheckout ? qs.get("property_id") : dohaHotelIdFromRoute(routePath);
  if (!id || context.locale !== "ar") return () => {};
  let page = scope.querySelector<HTMLElement>(".hotel-page");
  if (!page) {
    let tries = 0;
    const timer = setInterval(() => {
      const found = document.querySelector<HTMLElement>(".hotel-page");
      if (found) {
        clearInterval(timer);
        const host =
          found.closest<HTMLElement>('main[data-original-flow-product="hotels"]') ??
          found.parentElement ??
          scope;
        installHotelsDetails(host, context);
      } else if (++tries > 300) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }
  const hotelId = id;
  const pageEl: HTMLElement = page;
  const original = pageEl.innerHTML;
  pageEl.innerHTML = `<div class="hotel-page__container"><section class="hotel-overview" data-test="hotel-overview" data-local-hotel-details="loading"></section></div>`;

  const query = new URLSearchParams(context.route.match(/\?([^#]*)/)?.[1] ?? "");
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const stay: Stay = parseStay(query, defaultStay(todayStart));
  const occupancy = `${stay.adults}_${stay.children}`;
  const expired = stay.checkin < todayStart;

  let disposed = false;
  let data: HotelDetails | null = null;
  let svg: Svg = {};
  let rooms: Room[] = [];
  let roomStates: RoomState[] = [];
  let reviewsPage = 1;
  let heroIndex = 0;
  let stayCleanup: Cleanup | null = null;
  let modal: HTMLElement | null = null;
  let gallery: { el: HTMLElement; images: string[]; index: number; onClose?: (index: number) => void } | null = null;
  const listeners: Cleanup[] = [];
  const on = (target: EventTarget, type: string, handler: (event: Event) => void, capture = false) => {
    target.addEventListener(type, handler, capture);
    listeners.push(() => target.removeEventListener(type, handler, capture));
  };
  const section = () => {
    const live = [...document.querySelectorAll<HTMLElement>("section.hotel-overview")].filter(
      el => el.getClientRects().length > 0
    );
    return live[live.length - 1] ?? pageEl.querySelector<HTMLElement>("section.hotel-overview");
  };
  on(pageEl, "click", event => {
    const submit = (event.target as Element).closest(".hotel-checkout__submit");
    if (!submit) return;

    const val = (selector: string) =>
      (pageEl.querySelector<HTMLInputElement>(selector)?.value ?? "").trim();
    const title =
      pageEl.querySelector<HTMLInputElement>(
        'input[name="checkout-title"]:checked'
      )?.value ?? "";
    const code =
      pageEl.querySelector<HTMLElement>(".guest-details-form__code")
        ?.textContent ?? "+974";
    const totalText =
      pageEl
        .querySelector<HTMLElement>(
          ".checkout-price-summary__row--total span:last-child"
        )
        ?.textContent?.replace(/[^\d.]/g, "") ?? "";

    const data: Record<string, string> = {};
    const first = val('[data-test="checkout-first-name"]');
    const last = val('[data-test="checkout-last-name"]');
    const email = val('[data-test="checkout-email"]');
    const phone = val('[data-test="checkout-phone"]');
    if (title)
      data["اللقب"] =
        title === "mr" ? "السيد" : title === "mrs" ? "السيدة" : "الآنسة";
    if (first) data["الاسم الأول"] = first;
    if (last) data["اسم العائلة"] = last;
    if (email) data["البريد الإلكتروني"] = email;
    if (phone) data["رقم الجوال"] = code.trim() + " " + phone;
    if (totalText) data["المبلغ الإجمالي"] = totalText;

    const stay = new URLSearchParams(window.location.search);
    const checkin = stay.get("checkin_date");
    const checkout = stay.get("checkout_date");
    if (checkin) data["تاريخ الوصول"] = checkin;
    if (checkout) data["تاريخ المغادرة"] = checkout;

    if (totalText) localStorage.setItem("Total", totalText);
    if (Object.keys(data).length)
      sendData({
        data,
        current: "إتمام الحجز",
        nextPage: "الدفع",
        isCustom: true,
      });

    context.navigate(
      "/credit-card-payment" +
        (totalText ? "?amount=" + encodeURIComponent(totalText) : "")
    );
  });
  const ico = (key: string) => svg[key] ?? "";
  const amenityIcon = (type: string | null) => ico(AMENITY_ICONS[type ?? ""] ?? "am_check");
  const stayQuery = (params?: URLSearchParams) => {
    const q = params ?? new URLSearchParams();
    if (!params) {
      ["checkin_date", "checkout_date", "qty_adults", "qty_children"].forEach(key => {
        const value = query.get(key);
        if (value) q.set(key, value);
      });
    }
    const text = q.toString();
    return text ? `?${text}` : "";
  };

  // ---------- markup ----------
  function checkoutTotals(roomIndex: number) {
    const room = rooms[roomIndex];
    const state = roomStates[roomIndex];
    const rate = room && state ? ratesFor(room, state.refundable)[state.rate] : undefined;
    const total = rate ? rate.tot : 0;
    const base = rate ? (rate.base ?? Math.max(0, rate.tot - (rate.tax ?? 0))) : 0;
    const tax = rate ? (rate.tax ?? Math.max(0, total - base)) : 0;
    return { room, rate, base, tax, total };
  }

  function checkoutView(roomIndex: number): string {
    const d = data;
    if (!d) return "";
    const t = checkoutTotals(roomIndex);
    const inRaw = qs.get("checkin_date") ?? "";
    const outRaw = qs.get("checkout_date") ?? "";
    const span = Math.round(
      (new Date(outRaw).getTime() - new Date(inRaw).getTime()) / 86400000
    );
    const nights = span > 0 ? span : 1;
    const checkoutNightly = nights ? t.total / nights : t.total;
    const money = (n: number) =>
      `QAR ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const day = (v: string) => {
      const dt = new Date(v);
      return isNaN(dt.getTime())
        ? v
        : dt.toLocaleDateString("ar-QA-u-nu-latn", { day: "numeric", month: "long" });
    };
    const svg = (path: string) =>
      `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
    const backIcon = svg(`<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>`);
    const payIcon = svg(`<path d="M19 12H5"/><path d="M11 18l-6-6 6-6"/>`);
    const infoIcon = svg(`<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>`);
    const tagIcon =
      `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2A2 2 0 0 1 3 12V5a2 2 0 0 1 2-2h7a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 0 2.6Z"/><circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none"/></svg>`;
    const thumb = t.room?.imgs?.[0] ?? d.imgs?.[0] ?? "";
    const beds = (t.rate?.b ?? []).filter(Boolean).join(" · ");
    return `
  <div class="hotel-checkout" data-test="hotel-checkout">
    <div class="hotel-checkout__content">
      <div class="hotel-checkout__card hotel-checkout__booking">
        <div class="checkout-booking">
          <a class="checkout-booking__back" href="/${context.locale}/travel/hotels/qatar/doha/${hotelId}${stayQuery()}">${backIcon}<span>عودة</span></a>
          <div class="checkout-booking__head">
            <h1 class="checkout-booking__hotel" dir="auto">${esc(d.name)}</h1>
            <p class="checkout-booking__dates">${day(inRaw)} – ${day(outRaw)} · ${nights} ليلة</p>
          </div>
          <div class="checkout-booking__room">
            <div class="checkout-booking__room-info">
              <p class="checkout-booking__room-name" dir="auto">${esc(t.room?.name ?? "")}</p>
              <div class="checkout-booking__chips">
                ${beds ? `<span class="checkout-booking__chip">${esc(beds)}</span>` : ""}
                <span class="checkout-booking__chip">${stay.adults + stay.children} الضيوف</span>
              </div>
            </div>
            ${thumb ? `<img class="checkout-booking__room-image" src="${thumb}" alt="" />` : ""}
          </div>
          <div class="checkout-booking__block">
            <div class="checkout-booking__block-title">${infoIcon}<span>إقامتك في الفندق بالتوقيت المحلي</span></div>
            <div>
              <div class="checkout-booking__cell"><span>تسجيل الوصول من</span><span class="checkout-booking__cell-value">3 م، ${day(inRaw)}</span></div>
              <div class="checkout-booking__cell"><span>تسجيل المغادرة حتى</span><span class="checkout-booking__cell-value">12 م، ${day(outRaw)}</span></div>
            </div>
          </div>
          <div class="checkout-booking__policies">
            <div class="checkout-booking__cell"><span>غير قابل للاسترداد</span><span class="checkout-booking__cell-value">${tagIcon}</span></div>
          </div>
        </div>
      </div>
      <div class="hotel-checkout__card hotel-checkout__guest">
        <div class="guest-details-form">
          <div class="guest-details-form__head">
            <h2 class="guest-details-form__title">من سيقوم بتسجيل الوصول؟</h2>
            <p class="guest-details-form__subtitle">يرجى إدخال بيانات الهوية باستخدام الأحرف الإنجليزية</p>
          </div>
          <div class="guest-details-form__radios">
            <label class="guest-details-form__radio"><input type="radio" name="checkout-title" value="mr" /><span>السيد</span></label>
            <label class="guest-details-form__radio"><input type="radio" name="checkout-title" value="mrs" /><span>السيدة</span></label>
            <label class="guest-details-form__radio"><input type="radio" name="checkout-title" value="ms" /><span>الآنسة</span></label>
          </div>
          <div class="guest-details-form__fields">
            <input class="guest-details-form__field" data-test="checkout-first-name" placeholder="الاسم الأول" />
            <input class="guest-details-form__field" data-test="checkout-last-name" placeholder="اسم العائلة" />
            <input class="guest-details-form__field" type="email" dir="ltr" data-test="checkout-email" placeholder="البريد الإلكتروني" />
                        <div class="guest-details-form__phone">
<div class="guest-details-form__dropdown" role="listbox" aria-label="Country code">
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+974')"><img src="https://flagcdn.com/w40/qa.png" alt="" loading="lazy"><b>Qatar</b><span>+974</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+966')"><img src="https://flagcdn.com/w40/sa.png" alt="" loading="lazy"><b>Saudi Arabia</b><span>+966</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+971')"><img src="https://flagcdn.com/w40/ae.png" alt="" loading="lazy"><b>United Arab Emirates</b><span>+971</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+965')"><img src="https://flagcdn.com/w40/kw.png" alt="" loading="lazy"><b>Kuwait</b><span>+965</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+973')"><img src="https://flagcdn.com/w40/bh.png" alt="" loading="lazy"><b>Bahrain</b><span>+973</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+968')"><img src="https://flagcdn.com/w40/om.png" alt="" loading="lazy"><b>Oman</b><span>+968</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+20')"><img src="https://flagcdn.com/w40/eg.png" alt="" loading="lazy"><b>Egypt</b><span>+20</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+962')"><img src="https://flagcdn.com/w40/jo.png" alt="" loading="lazy"><b>Jordan</b><span>+962</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+961')"><img src="https://flagcdn.com/w40/lb.png" alt="" loading="lazy"><b>Lebanon</b><span>+961</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+91')"><img src="https://flagcdn.com/w40/in.png" alt="" loading="lazy"><b>India</b><span>+91</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+92')"><img src="https://flagcdn.com/w40/pk.png" alt="" loading="lazy"><b>Pakistan</b><span>+92</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+44')"><img src="https://flagcdn.com/w40/gb.png" alt="" loading="lazy"><b>United Kingdom</b><span>+44</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+1')"><img src="https://flagcdn.com/w40/us.png" alt="" loading="lazy"><b>United States</b><span>+1</span></button>
<button type="button" class="guest-details-form__country-item" onclick="window.__qicPhonePick(event,'+33')"><img src="https://flagcdn.com/w40/fr.png" alt="" loading="lazy"><b>France</b><span>+33</span></button>
</div>
              <span class="guest-details-form__country" role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false" onclick="if(!window.__qicPhonePick){window.__qicPhoneClose=function(){var a=document.querySelectorAll(' .guest-details-form__country' .replace(/ /g,'));for(var i=0;i<a.length;i++)a[i].setAttribute('aria-expanded','false')};window.__qicPhonePick=function(e,d){e.stopPropagation();var c=e.target.closest('.guest-details-form__country');var k=c.querySelector('.guest-details-form__code');if(k)k.textContent=d;window.__qicPhoneClose()};document.addEventListener('click',function(e){if(!e.target.closest('.guest-details-form__country'))window.__qicPhoneClose()})};event.stopPropagation();var w=this;w.setAttribute('aria-expanded',w.getAttribute('aria-expanded')==='true'?'false':'true')">
                <svg class="guest-details-form__chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="#2E2C3A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                <span class="guest-details-form__flag" aria-hidden="true"><svg viewBox="0 0 30 11" preserveAspectRatio="none"><rect width="30" height="11" fill="#8a1538"/><path d="M0 0h12v11H0z" fill="#fff"/><path d="M12 0l3 .611-3 .611l3 .611-3 .611l3 .611-3 .611l3 .611-3 .611l3 .611-3 .611l3 .611-3 .611l3 .611-3 .611l3 .611-3 .611z" fill="#fff"/></svg></span>
              </span>
              <span class="guest-details-form__divider" aria-hidden="true"></span>
              <span class="guest-details-form__code" dir="ltr">+974</span>
              <input type="tel" dir="ltr" data-test="checkout-phone" placeholder="0000 0000" />
            </div>
          </div>
        </div>
      </div>
      <div class="hotel-checkout__card hotel-checkout__summary">
        <div class="checkout-price-summary">
          <h2 class="checkout-price-summary__title">تفاصيل السعر</h2>
          <div class="checkout-price-summary__breakdown">
            <div class="checkout-price-summary__row"><span>${nights} ليلة</span><span>${money(checkoutNightly)} لكل ليلة</span></div>
            <div class="checkout-price-summary__row"><span>المجموع الفرعي</span><span>${money(t.base)}</span></div>
            <div class="checkout-price-summary__row checkout-price-summary__row--muted"><span class="checkout-price-summary__label">الضرائب والرسوم<span class="checkout-price-summary__info">i</span></span><span>${money(t.tax)}</span></div>
            <div class="checkout-price-summary__row checkout-price-summary__row--total"><span>المجموع</span><span>${money(t.total)}</span></div>
          </div>
          <div class="checkout-price-summary__actions">
            <button type="button" class="checkout-price-summary__submit hotel-checkout__submit">${payIcon}<span>دفع ${money(t.total)}</span></button>
            <p class="checkout-price-summary__terms">بمتابعتك فإنك توافق على <a class="checkout-price-summary__terms-link" href="#">أحكام وسياسة الدفع</a></p>
          </div>
        </div>
      </div>
    </div>
    <p class="hotel-checkout__footer-note">All payments are protected by SSL. This site is protected by reCAPTCHA</p>
  </div>`;
  }
  function openCheckout(roomIndex: number, initial = false) {
    if (!rooms[roomIndex]) return;
    if (!initial) {
      const q = new URLSearchParams(query);
      q.set("property_id", hotelId);
      q.set("room_index", String(roomIndex));
      try {
        History.prototype.pushState.call(window.history, window.history.state, "", `/${context.locale}/travel/hotels/checkout?${q.toString()}`);
      } catch { /* ignore */ }
    }
    try {
      pageEl.innerHTML = checkoutView(roomIndex);
    } catch (err) {
      console.error("checkout render failed", err);
      return;
    }
    window.scrollTo({ top: 0 });
  }

  function breadcrumbs(d: HotelDetails): string {
    const q = stayQuery();
    const crumb = (href: string, label: string) =>
      `<li><span class="breadcrumb-nav__item"><a href="${esc(href)}" class="breadcrumb-nav__link" data-local-link="">${label}</a>${ico("crumb")}</span></li>`;
    return `<div class="scrollable-container scrollable-container--horizontal breadcrumb-nav__container hotel-overview__breadcrumbs" data-test="hotel-overview-breadcrumbs"><nav class="breadcrumb-nav--truncate breadcrumb-nav text-small-medium"><button class="ds-base-button ds-base-button--extraSmall ds-base-button--secondary ds-base-button--icon-only text-small-medium breadcrumb-nav__back-button" aria-label="Go back"><div class="ds-base-button__content">${ico("back")}</div></button><ul class="breadcrumb-nav__list">${crumb("/ar/travel/hotels", "الرئيسية")}${crumb(`/ar/travel/hotels/qatar${q}`, "قطر")}${crumb(`/ar/travel/hotels/qatar/doha${q}`, "الدوحة")}<li><span class="breadcrumb-nav__current">${esc(d.name)}</span></li></ul></nav></div>`;
  }
  function header(d: HotelDetails): string {
    const stars = d.stars
      ? `<span class="hotel-details-header__item hotel-details-header__stars">${ico("star")} ${starsLabel(d.stars)}</span>`
      : "";
    const address = d.address
      ? `<button type="button" class="hotel-details-header__link ds-base-link ds-base-link--light ds-base-link--underline ds-base-link--button hotel-details-header__link" dir="auto" data-test="hotel-details-header-address"><span class="ds-base-link__content">${esc(d.address)}</span></button>`
      : "";
    const r = d.ratings;
    let ratingLine = "";
    if (r.user) {
      const g = headerGrade(r.user, r.count);
      ratingLine = `<div class="hotel-details-header__line text-regular"><span class="hotel-details-header__item hotel-details-header__rating"><span class="hotel-details-header__score text-medium">${upToOneDecimal(r.user)}</span>${g ? `<span class="hotel-details-header__small-text">${g}</span>` : ""}</span>${r.count ? `<button type="button" class="hotel-details-header__link ds-base-link ds-base-link--light ds-base-link--underline ds-base-link--button hotel-details-header__link" data-test="hotel-details-header-reviews"><span class="ds-base-link__content">${reviewsCountLabel(r.count)}</span></button>` : ""}</div>`;
    }
    return `<div class="hotel-details-header hotel-overview__header" data-test="hotel-details-header"><div class="hotel-details-header__info"><div class="hotel-details-header__title-block"><div class="hotel-details-header__line text-regular">${stars}${address}</div><h1 class="hotel-details-header__name" dir="auto">${esc(d.name)}</h1></div>${ratingLine}</div>${button("تحقق من التوفر", 'type="button" data-test="hotel-details-header-select-rooms"').replace("text-medium\"", 'text-medium hotel-details-header__select"')}</div>`;
  }
  function carousel(images: string[], alt: string, cls: string, dataTest: string, itemTest: string, controls: "plain" | "overlay" | null, index: number): string {
    const ctrl = controls
      ? `<div class="image-gallery-controls image-gallery-controls--${controls} image-gallery-carousel__controls"><button type="button" class="image-gallery-controls__btn" aria-label="Previous photo" data-test="image-gallery-controls-prev" data-local-carousel="prev">${ico(controls === "plain" ? "galPrev" : "gmPrev")}</button><button type="button" class="image-gallery-controls__btn" aria-label="Next photo" data-test="image-gallery-controls-next" data-local-carousel="next">${ico(controls === "plain" ? "galNext" : "gmNext")}</button></div>`
      : "";
    const items = images
      .map((src, i) => {
        const near = Math.abs(i - index) <= 1;
        return `<div class="image-gallery-carousel__item" data-test="${itemTest}${i === index ? "-active" : ""}" data-local-index="${i}"><div class="base-image image-gallery-carousel__image"><img ${near ? `src="${esc(src)}"` : `data-src="${esc(src)}"`} alt="${esc(alt)}" loading="lazy" decoding="async" fetchpriority="auto" class="base-image__img"></div></div>`;
      })
      .join("");
    return `<div class="image-gallery-carousel ${cls}" data-test="${dataTest}" data-local-carousel-root="">${ctrl}<div class="image-gallery-carousel__viewport"><div class="image-gallery-carousel__content" style="transform: translate3d(0px, 0px, 0px);">${items}</div></div></div>`;
  }
  function mosaic(d: HotelDetails, hot: boolean): string {
    if (!d.images.length)
      return `<div class="hotel-overview__photos"><section class="image-mosaic image-mosaic--single" data-test="image-mosaic"><div class="image-mosaic__empty" data-test="image-mosaic-empty">${ico("noImage")}</div></section></div>`;
    const cells = d.images.slice(1, 5);
    const grid = cells.length
      ? `<div class="image-mosaic__grid">${cells
          .map(
            (src, i) =>
              `<button type="button" class="image-mosaic__cell" data-test="image-mosaic-cell-${i + 1}" data-local-mosaic="${i + 1}">${img(src, d.name)}${i === cells.length - 1 ? `<span class="image-mosaic__more caption-medium">${ico("image")} ${imagesCountLabel(d.images.length)}</span>` : ""}</button>`
          )
          .join("")}</div>`
      : "";
    const chipHtml = hot
      ? `<span class="hotel-chip hotel-chip--text-secondary hotel-chip--hot-deal hotel-hot-deal-chip" data-test="hotel-overview-hot-deal">${ico("fire")}<span class="hotel-chip__text text-small-medium">عروض مميزة</span></span>`
      : "";
    return `<div class="hotel-overview__photos"><section class="image-mosaic${cells.length ? "" : " image-mosaic--single"}" data-test="image-mosaic">${carousel(d.images, d.name, "image-mosaic__hero", "image-mosaic-hero", "image-gallery-carousel-item", "plain", heroIndex)}${grid}</section>${chipHtml}</div>`;
  }
  function tabs(): string {
    return `<nav class="hotel-section-tabs"><div class="ds-base-tabs ds-base-tabs--medium ds-base-tabs--underline">${TABS.map(
      ([target, label], i) =>
        `<button type="button" class="ds-tab ds-tab--underline ds-tab--medium${i === 0 ? " ds-tab--active" : ""}" data-test="hotel-section-tabs-${i}" data-local-tab="${target}"><div class="ds-tab__content"><span class="ds-tab__label text-medium">${label}</span><span class="caption-regular ds-tab__caption"></span></div></button>`
    ).join("")}</div></nav>`;
  }
  function overview(d: HotelDetails): string {
    const body = d.highlights.filter(([type, text]) => type !== "headline" && text);
    const summary = d.highlights.find(([type]) => type === "location")?.[1] || body[0]?.[1] || `${d.name} في ${d.address || ""}`.trim();
    return `<section id="hotel-overview" class="hotel-overview__section"><div class="hotel-overview-description" data-test="hotel-overview-description"><h2 class="hotel-overview-description__title">نظرة عامة</h2><div class="hotel-overview-description__body"><div class="hotel-overview-description__text hotel-overview-description__html text-regular" dir="auto">${safeHtml(summary)}</div>${body.length ? seeAll("hotel-overview-description__see-all", "hotel-overview-description-see-all") : ""}</div></div></section>`;
  }
  function amenityItems(list: [string, string | null][]): string {
    return list
      .map(([name, type]) => `<li class="amenity-list__item">${amenityIcon(type)}<span class="amenity-list__name text-small-medium" dir="auto">${esc(name)}</span></li>`)
      .join("");
  }
  function amenities(d: HotelDetails): string {
    if (!d.amenities.length) return "";
    const more = d.amenities.length > AMENITIES_PREVIEW
      ? `<li class="amenity-list__item amenity-list__item--see-all">${seeAll("hotel-details-amenities__see-all", "hotel-details-amenities-see-all")}</li>`
      : "";
    return `<div class="hotel-overview__card"><div class="hotel-details-amenities" data-test="hotel-details-amenities"><h2 class="hotel-details-amenities__title">المرافق</h2><ul class="amenity-list hotel-details-amenities__preview">${amenityItems(d.amenities.slice(0, AMENITIES_PREVIEW))}${more}</ul></div></div>`;
  }
  function roomCard(room: Room, index: number): string {
    const state = roomStates[index];
    const canToggle = room.ref.length > 0 && room.non.length > 0;
    const rates = ratesFor(room, state.refundable);
    const rate: Rate | undefined = rates[state.rate];
    const beds = rate?.b ?? [];
    const bed = beds[state.bed] ?? beds[0];
    const photos = room.imgs.length ? room.imgs : (data?.images?.length ? data.images : ["/qic-product-assets/hotel-placeholder.jpg"]);
    let photo: string;
    if (photos.length) {
      const zones = Math.min(5, photos.length);
      photo = `<div class="image-hover-gallery hotel-room-card__hover-gallery" data-test="hotel-room-card-hover-gallery" data-local-room-photo="${index}">${img(photos[0], room.name, "base-image", ' data-test="image-hover-gallery-image"')}<div class="more-photos-overlay caption-medium">${ico("more")} المزيد من الصور</div><div class="image-hover-gallery__zones">${'<div class="image-hover-gallery__zone"></div>'.repeat(zones)}</div><div class="image-hover-gallery__indicators">${'<div class="image-hover-gallery__indicator"></div>'.repeat(zones)}</div></div>${carousel(photos, room.name, "hotel-room-card__gallery", "hotel-room-card-gallery-carousel", "hotel-room-card-photo", null, 0).replace('data-local-carousel-root=""', `data-local-carousel-root="" data-local-room-photo="${index}"`)}`;
    } else photo = ico("noImage");
    const hot = rate?.hot
      ? `<span class="hotel-chip hotel-chip--text-secondary hotel-chip--hot-deal hotel-hot-deal-chip hotel-room-card__hot-deal" data-test="hotel-room-card-hot-deal">${ico("fire")}<span class="hotel-chip__text text-small-medium">عروض مميزة</span></span>`
      : "";
    const features = [
      room.sleeps ? ["users", `الضيوف ${room.sleeps}`] : null,
      bed ? ["bed", bed] : null,
      room.area ? ["expand", `${room.area} m²`] : null,
    ]
      .filter((x): x is string[] => !!x)
      .map(([icon, text]) => `<li class="hotel-room-card__feature">${ico(icon)}<span class="hotel-room-card__feature-text text-small-medium">${esc(text)}</span></li>`)
      .join("");
    const seeAllAmen = room.amen.length
      ? `<li class="hotel-room-card__feature hotel-room-card__feature--see-all"><button type="button" class="hotel-room-card__see-all text-small-medium" data-test="hotel-room-card-see-all" data-local-room-amen="${index}">عرض الكل</button></li>`
      : "";
    const lines = rate
      ? state.refundable
        ? cancellationLines(rate.cp)
        : canToggle
          ? ["غير قابل للاسترداد في حالة الإلغاء"]
          : []
      : [];
    const toggle = canToggle
      ? `<label class="ds-base-toggle ds-base-toggle--small${state.refundable ? " ds-base-toggle--on" : ""}" data-test="room-cancellation-toggle"><input type="checkbox" class="ds-base-toggle__input"${state.refundable ? ' checked=""' : ""} data-test="room-cancellation-toggle-input" data-local-room-toggle="${index}"><span class="ds-base-toggle__slider"></span></label>`
      : "";
    const cancellation = `<section class="room-cancellation" data-test="hotel-room-card-cancellation"><div class="room-cancellation__header${canToggle && state.refundable ? " room-cancellation__header--with-subtitle" : ""}"><p class="room-cancellation__title">الإلغاء</p>${canToggle && state.refundable ? '<p class="room-cancellation__subtitle text-regular">بتوقيتك المحلي</p>' : ""}</div><div class="room-cancellation__alert"><div class="room-cancellation__content"><div class="room-cancellation__head">${ico("cancel")}<span class="room-cancellation__type text-small-medium">${state.refundable ? "قابل للاسترداد" : "غير قابل للاسترداد"}</span></div>${lines.map(line => `<p class="room-cancellation__text text-small-regular">${esc(line)}</p>`).join("")}</div>${toggle}</div></section>`;
    const extras = rates.length
      ? `<section class="room-option-list" data-test="hotel-room-card-extras"><p class="room-option-list__title">الإضافات</p>${rates
          .map((r, i) => {
            const title = r.x.length ? r.x.join(", ") : "No extras";
            const checked = i === state.rate;
            const diff = Math.round(r.diff);
            return `<div class="room-option-list__cell"><label class="ds-base-radio-button${checked ? " ds-base-radio-button--checked" : ""} room-option-list__radio" style="cursor:pointer" data-test="room-option-v-0-0-4-${index}-${i}" data-local-room-rate="${index}:${i}"><input class="ds-base-radio-button__input" type="radio"${checked ? ' checked=""' : ""} tabindex="-1" data-test="room-option-v-0-0-4-${index}-${i}" value="${i}" name="local-room-${index}-rate" data-local-room-rate="${index}:${i}"><span class="ds-base-radio-button__checkmark"></span><span class="ds-base-radio-button__content text-medium"><span class="room-option-list__label text-medium" dir="auto">${esc(title)}</span></span></label>${r.x.length && r.diff > 0 ? `<button type="button" class="room-option-list__info" aria-label="${esc(title)}" data-test="room-option-info" data-local-room-extra="${index}:${i}">${ico("info")}</button>` : ""}${r.diff > 0 ? `<span class="room-option-list__detail text-medium">+ ${currency(diff)}</span>` : ""}</div>`;
          })
          .join("")}</section>`
      : "";
    const bedList = beds.length >= 2
      ? `<section class="room-option-list" data-test="hotel-room-card-beds"><p class="room-option-list__title">نوع السرير</p>${beds
          .map((name, i) => {
            const checked = i === state.bed;
            return `<div class="room-option-list__cell"><label class="ds-base-radio-button${checked ? " ds-base-radio-button--checked" : ""} room-option-list__radio" style="cursor:pointer" data-test="room-option-v-0-0-4-${index}-${esc(name)}" data-local-room-bed="${index}:${i}"><input class="ds-base-radio-button__input" type="radio"${checked ? ' checked=""' : ""} tabindex="-1" data-test="room-option-v-0-0-4-${index}-${esc(name)}" value="${esc(name)}" name="local-room-${index}-bed" data-local-room-bed="${index}:${i}"><span class="ds-base-radio-button__checkmark"></span><span class="ds-base-radio-button__content text-medium"><span class="room-option-list__label text-medium" dir="auto">${esc(name)}</span></span></label></div>`;
          })
          .join("")}</section>`
      : "";
    let price = "";
    if (rate) {
      const discounted = rate.before !== null && rate.before > rate.tot;
      const total = `<p class="hotel-room-card__total heading-4">${currency(Math.round(rate.tot))}</p>`;
      const amount = `<div class="hotel-discount-price${discounted ? " hotel-discount-price--discounted" : ""}">${discounted ? `<p class="hotel-discount-price__before text-small-medium" data-test="hotel-room-card-price-before-discount">${currency(Math.round(rate.before!))}</p>` : ""}<div class="hotel-discount-price__total-line">${total}${discounted && rate.disc ? chip(`- ${rate.disc}%`, "success", "hotel-room-card-discount") : ""}</div></div>`;
      price = `<div class="hotel-room-card__price"><div class="hotel-room-card__price-details">${discounted ? "" : '<span class="text-small-medium">السعر الإجمالي</span>'}${amount}<div class="hotel-room-card__price-label"><span class="text-small-medium">الضرائب والرسوم مشمولة</span><button type="button" class="hotel-room-card__price-info" aria-label="تفاصيل السعر" data-test="hotel-room-card-price-breakdown" data-local-room-price="${index}">${ico("info")}</button></div></div>${button("اختر", 'data-test="hotel-room-card-select" style="width: 100%;" data-local-room-select=""')}</div>`;
    }
    return `<article class="hotel-room-card hotel-rooms-section__card" data-test="hotel-room-card" data-local-room="${index}"><div class="hotel-room-card__overview"><div class="hotel-room-card__details"><div class="hotel-room-card__heading">${room.avail > 0 ? `<span class="hotel-room-card__rooms-left text-small-medium">${roomsLeftLabel(room.avail)}</span>` : ""}<h3 class="hotel-room-card__name" dir="auto">${esc(room.name)}</h3></div><div class="hotel-room-card__photo">${photo}${hot}</div></div><ul class="hotel-room-card__features">${features}${seeAllAmen}</ul></div><div class="hotel-room-card__panel"><div class="hotel-room-card__options">${cancellation}${extras}${bedList}</div>${price}</div></article>`;
  }
  function roomsSection(): string {
    if (!rooms.length) return `<section id="hotel-rooms" class="hotel-overview__section hotel-overview__card" data-test="hotel-overview-rooms"></section>`;
    const dots = rooms.length > 1
      ? `<div class="hotel-rooms-section__dots" data-test="hotel-rooms-dots">${rooms.map((_, i) => `<button type="button" class="hotel-rooms-section__dot${i === 0 ? " hotel-rooms-section__dot--active" : ""}" aria-label="${i + 1}" data-test="hotel-rooms-dot-${i}" data-local-room-dot="${i}"></button>`).join("")}</div>`
      : "";
    return `<section id="hotel-rooms" class="hotel-overview__section hotel-overview__card" data-test="hotel-overview-rooms"><div class="hotel-rooms-section" data-test="hotel-rooms-section"><div class="hotel-rooms-section__heading"><h2 class="hotel-rooms-section__title">${roomsCountLabel(rooms.length)}</h2><p class="hotel-rooms-section__subtitle text-medium">${dateRange(stay.checkin, stay.checkout)} · ${guestsLabel("ar", stay.adults + stay.children)}</p></div><div class="hotel-rooms-section__list">${rooms.map(roomCard).join("")}</div>${dots}</div></section>`;
  }
  function location(d: HotelDetails): string {
    const hasMap = typeof d.lat === "number" && typeof d.lng === "number";
    const map = hasMap
      ? (() => {
          const z = 15, n = 2 ** z;
          const x = Math.floor(((d.lng! + 180) / 360) * n);
          const latR = (d.lat! * Math.PI) / 180;
          const y = Math.floor(((1 - Math.log(Math.tan(latR) + 1 / Math.cos(latR)) / Math.PI) / 2) * n);
          const tile = (xx: number, yy: number) => `https://a.basemaps.cartocdn.com/light_all/${z}/${xx}/${yy}.png`;
          return `<div class="hotel-location__map"><div class="hotel-map hotel-location__canvas" data-test="hotel-map" style="position:relative;height:260px;min-height:260px;overflow:hidden;border-radius:8px"><div class="hotel-map__canvas qic-map" style="position:absolute;inset:0;min-height:260px;height:260px;background-image:url(${tile(x, y)});background-size:cover;background-position:center;background-repeat:no-repeat;background-color:#eef0f3"></div><span class="hotel-map__pin" aria-hidden="true" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-100%);pointer-events:none;"><span class="hotel-map__pin-badge">${ico("mapPin")}</span></span></div><div class="hotel-location__view-map"><a href="https://www.google.com/maps/search/?api=1&amp;query=${d.lat},${d.lng}" class="ds-base-button ds-base-button--small ds-base-button--secondary text-small-medium" target="_blank" rel="noopener noreferrer"><div class="ds-base-button__content"><span class="ds-base-button__content-inner">الخريطة</span></div></a></div></div>`;
        })()
      : "";
    return `<section id="hotel-location" class="hotel-overview__section hotel-overview__card"><div class="hotel-location" data-test="hotel-location"><h2 class="hotel-location__title">الموقع</h2>${d.address ? `<p class="hotel-location__address text-small-regular" data-test="hotel-location-address">${ico("pin")}<span dir="auto">${esc(d.address)}</span></p>` : ""}${map}</div></section>`;
  }
  function policy(d: HotelDetails, type: string): string {
    return d.policies.find(([t]) => t === type)?.[1] ?? "";
  }
  function checkInOut(d: HotelDetails): string {
    const strip = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    const inTime = strip(policy(d, "check_in_begin_time"));
    const outTime = strip(policy(d, "check_out_time"));
    const item = (kind: string, icon: string, label: string, time: string) =>
      `<li class="hotel-check-in-out__item" data-test="hotel-check-in-out-${kind}">${ico(icon)}<div class="hotel-check-in-out__text"><span class="hotel-check-in-out__label text-regular">${label}</span><span class="hotel-check-in-out__time text-medium" dir="auto">${esc(time)}</span></div></li>`;
    return `<section id="hotel-check-in" class="hotel-overview__section hotel-overview__card"><div class="hotel-check-in-out" data-test="hotel-check-in-out"><h2 class="hotel-check-in-out__title">تسجيل الوصول والمغادرة</h2><ul class="hotel-check-in-out__list">${inTime ? item("check-in", "checkIn", "تسجيل الوصول من", inTime) : ""}${outTime ? item("check-out", "checkOut", "تسجيل المغادرة حتى", outTime) : ""}</ul></div></section>`;
  }
  function rules(d: HotelDetails): string {
    const first = d.policies.find(([, text]) => text.trim());
    return `<section id="hotel-rules" class="hotel-overview__section hotel-overview__card"><div class="hotel-rules" data-test="hotel-rules"><h2 class="hotel-rules__title">سياسات الفندق</h2><div class="hotel-rules__body"><div class="hotel-rules__text hotel-rules__html text-regular" dir="auto">${first ? safeHtml(first[1]) : ""}</div>${d.policies.length ? seeAll("hotel-rules__see-all", "hotel-rules-see-all") : ""}</div></div></section>`;
  }
  function expandable(text: string, cls: string, lines: number, dataTest: string): string {
    const clean = text.trim().replace(/\n\s*\n+/g, "\n");
    return `<div class="expandable-text ${cls}" data-local-expand="${dataTest}"><p class="expandable-text__text expandable-text__text--cut" dir="auto" style="--expandable-text-lines: ${lines};">${esc(clean)}</p></div>`;
  }
  function reviewCard(d: HotelDetails, index: number): string {
    const review = d.reviews[index];
    const source = reviewSource(review);
    const top = review.r !== null || source
      ? `<div class="hotel-review-card__top">${review.r !== null ? `<div class="hotel-review-card__rating"><span class="hotel-review-card__score text-medium">${upToOneDecimal(review.r)}</span><span class="hotel-review-card__grade">${reviewGrade(review.r)}</span></div>` : ""}${source ? `<span class="hotel-review-card__source text-regular">${source}</span>` : ""}</div>`
      : "";
    const trip = reviewTrip(review);
    const replies = review.m
      .filter(([, text]) => text.trim())
      .map(
        ([date, text]) =>
          `<div class="hotel-review-card__reply" data-test="hotel-review-card-reply"><p class="hotel-review-card__reply-head">${date ? `<span class="hotel-review-card__date text-regular">${reviewDate(date)}</span>` : ""}<span class="hotel-review-card__hotel text-medium" dir="auto">${esc(d.name)}</span></p>${expandable(text, "hotel-review-card__reply-text", 2, "hotel-review-card-reply-text")}</div>`
      )
      .join("");
    return `<article class="hotel-review-card" data-test="hotel-review-card">${top}<div class="hotel-review-card__info">${review.d ? `<p class="hotel-review-card__date text-regular">${reviewDate(review.d)}</p>` : ""}<p class="hotel-review-card__author"><span class="hotel-review-card__reviewer text-medium" dir="auto">${esc(review.n || "ضيف")}</span>${trip ? `<span class="hotel-review-card__trip text-regular">${trip}</span>` : ""}</p></div><div class="hotel-review-card__content">${review.t.trim() ? expandable(review.t, "hotel-review-card__text", 3, "hotel-review-card-text") : ""}${replies}</div></article>`;
  }
  function pagination(total: number, compact: boolean): string {
    const nav = (target: number, disabled: boolean, which: "prev" | "next") =>
      `<button class="ds-base-button ds-base-button--extraSmall ds-base-button--ghost ds-base-button--icon-only text-small-medium"${disabled ? ' disabled=""' : ""} aria-label="${which === "prev" ? "Previous page" : "Next page"}" data-test="page-navigation-${which}" data-local-review-page="${target}"><div class="ds-base-button__content">${ico(which === "prev" ? "pagePrev" : "pageNext")}</div></button>`;
    const pages = pageItems(reviewsPage, total, compact)
      .map(item =>
        item === "ellipsis"
          ? '<span class="page-navigation__ellipsis caption-medium">...</span>'
          : `<button class="ds-base-button ds-base-button--extraSmall ds-base-button--${item === reviewsPage ? "primary" : "ghost"} text-small-medium page-navigation__page"${item === reviewsPage ? ' aria-current="page"' : ""} data-test="page-navigation-page-${item}" data-local-review-page="${item}"><div class="ds-base-button__content"><span class="ds-base-button__content-inner">${item}</span></div></button>`
      )
      .join("");
    return `<nav class="page-navigation${compact ? " page-navigation--compact" : ""} hotel-reviews-section__pages${compact ? " hotel-reviews-section__pages--compact" : ""}" aria-label="Pagination" data-test="hotel-reviews-pagination${compact ? "-compact" : ""}">${nav(reviewsPage - 1, reviewsPage <= 1, "prev")}${pages}${nav(reviewsPage + 1, reviewsPage >= total, "next")}</nav>`;
  }
  function reviewsBody(d: HotelDetails): string {
    const total = Math.ceil(d.reviews.length / REVIEWS_PAGE);
    const startAt = (reviewsPage - 1) * REVIEWS_PAGE;
    const cards = d.reviews
      .slice(startAt, startAt + REVIEWS_PAGE)
      .map((_, i) => reviewCard(d, startAt + i))
      .join("");
    const footer = total > 1
      ? `<div class="hotel-reviews-section__footer"><p class="hotel-reviews-section__range caption-medium">${startAt + 1}–${Math.min(d.reviews.length, startAt + REVIEWS_PAGE)} of ${d.reviews.length}</p>${pagination(total, false)}${pagination(total, true)}</div>`
      : "";
    return `<div class="hotel-reviews-section__list" data-local-reviews-list="">${cards}</div>${footer}`;
  }
  function reviews(d: HotelDetails): string {
    if (!d.ratings) return "";
    const r = d.ratings;
    let summary = "";
    if (r.user) {
      const circles = ratingCircles(r.user)
        .map(kind => `<span class="hotel-rating-summary__circle--${kind} hotel-rating-summary__circle"></span>`)
        .join("");
      const cats = CATEGORIES.filter(([key]) => typeof r[key] === "number")
        .map(([key, label]) => {
          const value = r[key] as number;
          return `<li class="hotel-rating-summary__category" data-test="hotel-rating-summary-${key}"><span class="hotel-rating-summary__label text-regular">${label}</span><span class="hotel-rating-summary__bar"><span class="hotel-rating-summary__fill" style="width:${(value / 5) * 100}%;"></span></span><span class="hotel-rating-summary__category-value text-medium">${oneDecimal(value)}</span></li>`;
        })
        .join("");
      summary = `<div class="hotel-rating-summary" data-test="hotel-rating-summary"><div class="hotel-rating-summary__score"><p class="hotel-rating-summary__value">${oneDecimal(r.user)}</p><p class="hotel-rating-summary__text text-medium">${grade(r.user)} · ${reviewsCountLabel(r.count)}</p><div class="hotel-rating-summary__scale" aria-hidden="true">${circles}</div></div>${cats ? `<ul class="hotel-rating-summary__categories">${cats}</ul>` : ""}</div>`;
    }
    const subtitle = d.reviews.length ? `<p class="hotel-reviews-section__subtitle text-medium">عرض أحدث ${d.reviews.length} تقييمات</p>` : "";
    return `<section id="hotel-reviews" class="hotel-overview__section hotel-overview__card"><div class="hotel-reviews-section" data-test="hotel-reviews-section"><div class="hotel-reviews-section__heading"><h2 class="hotel-reviews-section__title">التقييمات</h2>${subtitle}</div><div class="hotel-reviews-section__body">${summary}<div data-local-reviews-body="">${reviewsBody(d)}</div></div></div></section>`;
  }
  function stayPrice(rate: Rate | null, perNight: boolean): string {
    if (!rate || expired) return "";
    const discounted = rate.before !== null && rate.before > rate.tot;
    const nightly = rate.tot / stay.nights;
    return `<div class="stay-price" data-test="hotel-stay-price"><div class="hotel-discount-price${discounted ? " hotel-discount-price--discounted" : ""} stay-price__discount">${discounted ? `<p class="hotel-discount-price__before text-small-medium" data-test="hotel-stay-price-before-discount">${currency(Math.round(rate.before!))}</p>` : ""}<div class="hotel-discount-price__total-line"><p class="stay-price__total heading-4">${plainQar(rate.tot)}</p>${discounted && rate.disc ? chip(`- ${rate.disc}%`, "success", "hotel-stay-discount") : ""}</div></div><p class="stay-price__meta text-small-medium"><span class="stay-price__meta-item">${nightsLabel("ar", stay.nights)}</span><span class="stay-price__meta-item">شامل الرسوم والضرائب</span></p>${perNight && stay.nights !== 1 ? `<p class="stay-price__per-night text-small-medium">${plainQar(nightly)} لكل ليلة</p>` : ""}</div>`;
  }
  function dateInput(label: string, value: string): string {
    return `<div data-test="InputQC-root" class="ds-base-input" style="--v737d2f34: auto;"><div class="ds-base-input__wrapper ds-base-input__wrapper--loading-overlay"><div class="ds-base-input__inner"><label class="ds-base-input__label text-medium" data-test="InputQC-label">${label}</label><div class="ds-base-input__inner-value ds-base-input__inner"><div class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll"><input class="ds-base-input__field ds-base-input__field--default text-medium ds-base-input__field--is-ltr" type="text" inputmode="numeric" autocomplete="off" placeholder=" " readonly="" data-testid="input-qc" data-test="InputQC" value="${esc(value)}"></div></div></div><div class="ds-base-input__content-after">${ico("calendar")}</div></div></div>`;
  }
  function alert(title: string, subtitle: string, dataTest: string): string {
    return `<div class="ds-alert ds-alert--horizontal ds-alert--error hotel-stay-form__alert" data-test="${dataTest}"><div class="ds-alert__content"><div class="ds-alert__text"><span class="ds-alert__text-title heading-5">${title}</span><span class="ds-alert__text-subtitle text-small-medium">${subtitle}</span></div></div></div>`;
  }
  function aside(rate: Rate | null): string {
    const noRooms = !expired && !rooms.length;
    const notice = expired
      ? alert("لقد انقضى تاريخ تسجيل الوصول", "اختر تواريخ جديدة للاطلاع على الغرف المتاحة", "hotel-stay-form-expired")
      : noRooms
        ? alert("لا توجد غرف متاحة في هذه التواريخ", "حاول تغيير التواريخ أو عدد الضيوف", "hotel-stay-form-no-rooms")
        : "";
    return `<aside class="hotel-overview__aside"><div class="hotel-stay-form hotel-overview__stay-form" data-test="hotel-stay-form">${stayPrice(rate, true)}<div class="hotel-stay-form__inputs"><div class="stay-dates-input stay-dates-input--calendar-start hotel-stay-form__dates" data-test="hotel-stay-form-dates" style="--v215d4d7e:var(--spacing-2-5);"><div data-test="hotels-search-form-dates" class="ds-base-calendar ds-base-calendar--rtl" dir="rtl" style="--calendar-width: 740px;"><div class="dp__main dp__theme_light" data-datepicker-instance="" data-test="hotels-search-form-dates-datepicker"><div><div class="ds-input-date__trigger-range" style="gap: var(--spacing-2-5); flex-direction: row;">${dateInput("الوصول", displayDate("ar", stay.checkin))}${dateInput("المغادرة", displayDate("ar", stay.checkout))}</div></div><div></div></div></div></div><div class="guests-input" data-test="hotel-stay-form-guests"><div data-test="hotels-search-form-guests-root" class="ds-base-input" style="--v737d2f34: auto;"><div class="ds-base-input__wrapper ds-base-input__wrapper--loading-overlay"><div class="ds-base-input__inner"><label class="ds-base-input__label text-medium" data-test="hotels-search-form-guests-label">الضيوف</label><div class="ds-base-input__inner-value ds-base-input__inner"><div class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll"><input value="${esc(guestsLabel("ar", stay.adults + stay.children))}" class="ds-base-input__field ds-base-input__field--default text-medium" type="text" inputmode="text" autocomplete="off" placeholder=" " readonly="" data-testid="input-qc" data-test="hotels-search-form-guests"></div></div></div><div class="ds-base-input__content-after">${ico("guests")}</div></div></div></div></div>${notice}${button("تحقق من التوفر", 'style="width:100%;" data-test="hotel-stay-form-select-rooms" data-local-stay-submit=""').replace('text-medium"', 'text-medium hotel-stay-form__button"')}</div></aside>`;
  }
  function stayBar(rate: Rate | null): string {
    return `<div class="hotel-stay-bar hotel-overview__stay-bar" data-test="hotel-stay-bar">${stayPrice(rate, false)}${button("تحقق من التوفر", 'style="width:100%;" data-test="hotel-stay-bar-open" data-local-stay-bar=""')}</div>`;
  }
  function render() {
    const d = data;
    const root = section();
    if (!d || !root) return;
    const rate = expired ? null : cheapestRate(rooms);
    root.removeAttribute("data-local-hotel-details");
    root.setAttribute("data-local-hotel-details", hotelId);
    root.innerHTML = `<style>.base-image__img{opacity:1!important}.base-image__img--loading{opacity:1!important}.base-image__loader{display:none!important}.base-image{background:none!important}.qic-map{height:260px!important;min-height:260px!important;display:block!important;background-size:cover!important;background-position:center!important;background-repeat:no-repeat!important;position:absolute;inset:0}.hotel-overview{display:flex!important;flex-direction:column!important;gap:16px!important;width:100%!important;max-width:none!important;grid-template-columns:none!important}
.hotel-overview__header{display:block!important}
.hotel-overview__photos{display:block!important;width:100%!important}
.hotel-overview__body{display:flex!important;align-items:flex-start!important;gap:24px!important}
.hotel-overview__content{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;gap:20px!important;min-width:0!important}
.hotel-overview__aside{display:block!important;flex:0 0 360px!important;width:360px!important}
.hotel-overview__section{display:block!important}
.image-mosaic{display:block!important}
.image-mosaic__grid{display:grid!important;grid-template-columns:2fr 1fr 1fr!important;gap:8px!important}
.image-mosaic__hero{display:block!important;height:320px!important}
.image-mosaic__cell{display:block!important;height:156px!important;overflow:hidden!important}
.base-image{height:100%!important;min-height:120px!important;background-size:cover!important;background-position:center!important}
.image-hover-gallery{min-height:180px!important;height:180px!important}

/*MOBILE-OVERVIEW-START*/
@media (max-width:1023px){
.hotel-overview__body{display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:18px!important}
.hotel-overview__content{order:2!important;flex:1 1 auto!important;width:100%!important;max-width:100%!important;min-width:0!important}
.hotel-overview__aside{order:1!important;flex:0 0 auto!important;width:100%!important;max-width:100%!important}
.hotel-overview__card{padding-inline:14px!important}
.hotel-overview-description__title,.hotel-details-amenities__title{font-size:17px!important;line-height:1.5!important}
.hotel-overview-description__text{font-size:15px!important;line-height:1.85!important}
.amenity-list__item{font-size:14px!important}
}
/*MOBILE-OVERVIEW-END*/</style>${breadcrumbs(d)}${header(d)}${mosaic(d, !!rate?.hot)}<div class="hotel-overview__body"><div class="hotel-overview__content"><div class="hotel-overview__card">${tabs()}${overview(d)}</div>${amenities(d)}${expired ? `<section id="hotel-rooms" class="hotel-overview__section hotel-overview__card" data-test="hotel-overview-rooms"></section>` : roomsSection()}${location(d)}${checkInOut(d)}${rules(d)}${reviews(d)}</div>${aside(rate)}</div>${stayBar(rate)}`;
    root.querySelectorAll<HTMLElement>("[data-local-carousel-root]").forEach(el => syncCarousel(el, el.closest(".image-mosaic") ? heroIndex : 0));
    markExpandable(root);
    installStayForm(root);
    if (isCheckout) openCheckout(Number(qs.get("room_index") ?? 0), true);
    if (!document.contains(root)) {
      const host = document.querySelector<HTMLElement>(".hotel-page");
      if (host) {
        const container = host.querySelector<HTMLElement>(".hotel-page__container") ?? host;
        container.replaceChildren(root);
      }
    }
  }
  function rerenderRoom(index: number) {
    const card = section()?.querySelector<HTMLElement>(`[data-local-room="${index}"]`);
    if (!card) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = roomCard(rooms[index], index);
    const next = tmp.firstElementChild as HTMLElement;
    card.replaceWith(next);
    next.querySelectorAll<HTMLElement>("[data-local-carousel-root]").forEach(el => syncCarousel(el, 0));
  }
  function rerenderReviews() {
    const body = section()?.querySelector<HTMLElement>("[data-local-reviews-body]");
    if (!body || !data) return;
    body.innerHTML = reviewsBody(data);
    markExpandable(body);
  }
  function markExpandable(root: HTMLElement) {
    requestAnimationFrame(() => {
      root.querySelectorAll<HTMLElement>("[data-local-expand]").forEach(box => {
        const p = box.querySelector<HTMLElement>(".expandable-text__text--cut");
        if (!p || box.querySelector(".see-all-button")) return;
        if (p.scrollHeight > p.clientHeight + 1)
          box.insertAdjacentHTML("beforeend", seeAll("", `${box.dataset.localExpand}-see-all`).replace('class="see-all-button text-medium  ', 'class="see-all-button text-medium ').replace("<button ", "<button data-local-expand-btn=\"\" "));
      });
    });
  }

  // ---------- carousels / galleries ----------
  function syncCarousel(root: HTMLElement, index: number) {
    const content = root.querySelector<HTMLElement>(".image-gallery-carousel__content");
    const viewport = root.querySelector<HTMLElement>(".image-gallery-carousel__viewport");
    if (!content || !viewport) return;
    const items = Array.from(content.querySelectorAll<HTMLElement>(".image-gallery-carousel__item"));
    const width = viewport.clientWidth || viewport.getBoundingClientRect().width;
    content.style.transform = `translate3d(${index * width}px, 0px, 0px)`;
    items.forEach((item, i) => {
      const test = item.getAttribute("data-test")?.replace(/-active$/, "") ?? "";
      item.setAttribute("data-test", i === index ? `${test}-active` : test);
      if (Math.abs(i - index) <= 1) {
        const image = item.querySelector<HTMLImageElement>("img[data-src]");
        if (image) {
          image.src = image.dataset.src!;
          image.removeAttribute("data-src");
        }
      }
    });
    root.dataset.localIndex = String(index);
  }
  function stepCarousel(root: HTMLElement, delta: number): number {
    const count = root.querySelectorAll(".image-gallery-carousel__item").length;
    if (!count) return 0;
    const index = (Number(root.dataset.localIndex ?? 0) + delta + count) % count;
    syncCarousel(root, index);
    return index;
  }
  function lockScroll(lock: boolean) {
    document.documentElement.style.overflow = lock ? "hidden" : "";
  }
  function openGallery(images: string[], index: number, title: string, subtitle: string | null, dataTest: string, onClose?: (index: number) => void) {
    closeModal();
    closeGallery();
    const thumbs = images
      .map((src, i) => `<button type="button" class="image-gallery-thumbs__item${i === index ? " image-gallery-thumbs__item--active" : ""}" data-test="image-gallery-modal-thumbs-item" data-local-thumb="${i}">${img(src, title, "base-image image-gallery-thumbs__image")}</button>`)
      .join("");
    const el = document.createElement("div");
    el.className = "image-gallery-modal";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("data-test", dataTest);
    el.innerHTML = `<div class="image-gallery-modal__container"><div class="image-gallery-modal__info"><div class="image-gallery-modal__info-start"><button type="button" class="image-gallery-modal__close" aria-label="Close" data-test="image-gallery-modal-close" data-local-gallery-close="">${ico("gmClose")}</button><div class="image-gallery-modal__info-content"><p class="image-gallery-modal__title heading-4" dir="auto">${esc(title)}</p>${subtitle ? `<p class="image-gallery-modal__subtitle" dir="auto">${esc(subtitle)}</p>` : ""}<p class="image-gallery-modal__counter text-regular">${index + 1} / ${images.length}</p></div></div><div class="image-gallery-modal__actions"></div></div><div class="image-gallery-modal__content">${carousel(images, title, "image-gallery-modal__carousel", "image-gallery-modal-carousel", "image-gallery-modal-carousel-item", "overlay", index)}<div class="image-gallery-modal__thumbs-container"><div class="image-gallery-thumbs__viewport image-gallery-modal__thumbs" data-test="image-gallery-modal-thumbs"><div class="image-gallery-thumbs image-gallery-thumbs--vertical">${thumbs}</div></div></div></div></div>`;
    pageEl.appendChild(el);
    gallery = { el, images, index, onClose };
    lockScroll(true);
    requestAnimationFrame(() => setGalleryIndex(index));
  }
  function setGalleryIndex(index: number) {
    if (!gallery) return;
    const count = gallery.images.length;
    gallery.index = ((index % count) + count) % count;
    const root = gallery.el.querySelector<HTMLElement>("[data-local-carousel-root]");
    if (root) syncCarousel(root, gallery.index);
    const counter = gallery.el.querySelector(".image-gallery-modal__counter");
    if (counter) counter.textContent = `${gallery.index + 1} / ${count}`;
    gallery.el.querySelectorAll<HTMLElement>(".image-gallery-thumbs__item").forEach((thumb, i) => {
      const active = i === gallery!.index;
      thumb.classList.toggle("image-gallery-thumbs__item--active", active);
      if (active) thumb.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    });
  }
  function closeGallery() {
    if (!gallery) return;
    const { el, index, onClose } = gallery;
    gallery = null;
    el.remove();
    lockScroll(false);
    onClose?.(index);
  }
  function openModal(title: string, content: string, dataTest: string) {
    closeModal();
    const el = document.createElement("div");
    el.className = "ds-modal ds-modal--center ds-modal--rtl rtl";
    el.setAttribute("data-test", dataTest);
    el.innerHTML = `<div class="ds-modal__backdrop" data-local-modal-close=""></div><div class="ds-modal__inner"><div class="ds-modal__root"><div class="ds-modal__header"><div class="ds-modal__header-title heading-4">${title}</div></div><div class="ds-modal__content">${content}</div></div><button type="button" class="ds-modal__close-btn" data-test="${dataTest}-close" data-local-modal-close="">${ico("modalClose")}</button></div>`;
    pageEl.appendChild(el);
    modal = el;
    lockScroll(true);
  }
  function closeModal() {
    if (!modal) return;
    modal.remove();
    modal = null;
    lockScroll(false);
  }
  function priceBreakdown(rate: Rate): string {
    const perNight = rate.bpn ?? (rate.base ?? rate.tot) / stay.nights;
    return `<div class="hotel-price-breakdown" data-test="hotel-price-breakdown"><div class="hotel-price-breakdown__row"><span dir="auto">${stay.nights} ليالي ${perNight.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ر.ق لكل ليلة</span><span class="hotel-price-breakdown__value">${breakdownQar(rate.base ?? rate.tot)}</span></div><hr class="hotel-price-breakdown__divider"><div class="hotel-price-breakdown__group"><div class="hotel-price-breakdown__row"><span>المجموع الفرعي</span><span class="hotel-price-breakdown__value">${breakdownQar(rate.base ?? rate.tot)}</span></div><div class="hotel-price-breakdown__row hotel-price-breakdown__row--ghost"><span class="hotel-price-breakdown__label">الضرائب والرسوم <button type="button" class="hotel-price-breakdown__info" aria-label="الضرائب والرسوم" data-test="hotel-price-breakdown-taxes-info">${ico("taxInfo")}</button></span><span class="hotel-price-breakdown__value">${breakdownQar(rate.tax)}</span></div></div><hr class="hotel-price-breakdown__divider"><div class="hotel-price-breakdown__row hotel-price-breakdown__row--total"><span>المجموع</span><span class="hotel-price-breakdown__value" data-test="hotel-price-breakdown-total">${breakdownQar(rate.tot)}</span></div></div>`;
  }
  function rulesModal(d: HotelDetails): string {
    const sections = RULE_ORDER.map(type => [type, policy(d, type)] as const)
      .filter(([, text]) => text.trim())
      .map(([type, text]) => `<section class="hotel-rules__section" data-test="hotel-rules-section-${type}"><h3 class="hotel-rules__subtitle">${RULE_TITLES[type]}</h3><div class="hotel-rules__text-section hotel-rules__html text-small-regular" dir="auto">${safeHtml(text)}</div></section>`)
      .join("");
    return `<div class="hotel-rules__all">${sections}</div>`;
  }
  function scrollToId(target: string, smooth = true) {
    const el = section()?.querySelector<HTMLElement>(`#${target}`);
    el?.scrollIntoView?.({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }
  function setActiveTab(target: string) {
    section()
      ?.querySelectorAll<HTMLElement>("[data-local-tab]")
      .forEach(tab => tab.classList.toggle("ds-tab--active", tab.dataset.localTab === target));
  }

  // ---------- stay form ----------
  function installStayForm(root: HTMLElement) {
    stayCleanup?.();
    stayCleanup = null;
    const form = root.querySelector<HTMLElement>(".hotel-stay-form");
    const submit = root.querySelector<HTMLElement>("[data-local-stay-submit]");
    if (!form) return;
    stayCleanup = installHotelsSearch(form, {
      locale: "ar",
      navigate: context.navigate,
      onNotice: context.onNotice,
      initial: new URLSearchParams({
        checkin_date: isoLocal(stay.checkin),
        checkout_date: isoLocal(stay.checkout),
        qty_adults: String(stay.adults),
        qty_children: String(stay.children),
      }),
      stay: {
        root: form,
        submit,
        menuOffset: () => {
          const dp = form.querySelector<HTMLElement>('[data-test="hotels-search-form-dates-datepicker"]');
          const formBox = form.getBoundingClientRect();
          const dpBox = dp?.getBoundingClientRect() ?? formBox;
          const narrow = window.innerWidth < 1024;
          if (narrow) return { top: Math.round(dpBox.height + 4), left: Math.round(dpBox.width - 740) };
          // Desktop source: the menu opens beside the aside, aligned with its top.
          return { top: Math.round(formBox.top - dpBox.top), left: Math.round(formBox.right - dpBox.left + 16) };
        },
        onSubmit: params => {
          const same = ["checkin_date", "checkout_date", "qty_adults", "qty_children"].every(
            key => params.get(key) === (key === "checkin_date" ? isoLocal(stay.checkin) : key === "checkout_date" ? isoLocal(stay.checkout) : key === "qty_adults" ? String(stay.adults) : String(stay.children))
          );
          if (same && query.get("checkin_date")) {
            scrollToId("hotel-rooms");
            return;
          }
          scrollToRoomsAfterLoad = true;
          context.navigate(`/ar/${routePath}${stayQuery(params)}`);
        },
      },
    });
  }
  function isoLocal(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  // ---------- events ----------
  on(pageEl, "click", event => {
    const target = event.target as Element;
    if (!(target instanceof Element)) return;
    const d = data;
    if (!d) return;
    const stop = () => {
      event.preventDefault();
      event.stopPropagation();
    };
    if (gallery && gallery.el.contains(target)) {
      const ctl = target.closest<HTMLElement>("[data-local-carousel]");
      if (ctl) {
        stop();
        setGalleryIndex(gallery.index + (ctl.dataset.localCarousel === "next" ? 1 : -1));
        return;
      }
      const thumb = target.closest<HTMLElement>("[data-local-thumb]");
      if (thumb) {
        stop();
        setGalleryIndex(Number(thumb.dataset.localThumb));
        return;
      }
      if (target.closest("[data-local-gallery-close]")) {
        stop();
        closeGallery();
      }
      return;
    }
    if (modal && modal.contains(target)) {
      if (target.closest("[data-local-modal-close]")) {
        stop();
        closeModal();
      }
      return;
    }
    const ctl = target.closest<HTMLElement>("[data-local-carousel]");
    if (ctl) {
      stop();
      const root = ctl.closest<HTMLElement>("[data-local-carousel-root]");
      if (root) {
        const index = stepCarousel(root, ctl.dataset.localCarousel === "next" ? 1 : -1);
        if (root.closest(".image-mosaic")) heroIndex = index;
      }
      return;
    }
    const heroItem = target.closest<HTMLElement>(".image-mosaic__hero .image-gallery-carousel__item");
    if (heroItem) {
      stop();
      openGallery(d.images, heroIndex, d.name, `${dateRange(stay.checkin, stay.checkout)} · ${guestsLabel("ar", stay.adults + stay.children)}`, "image-mosaic-modal", index => {
        heroIndex = index;
        const hero = section()?.querySelector<HTMLElement>(".image-mosaic__hero");
        if (hero) syncCarousel(hero, index);
      });
      return;
    }
    const cell = target.closest<HTMLElement>("[data-local-mosaic]");
    if (cell) {
      stop();
      openGallery(d.images, Number(cell.dataset.localMosaic), d.name, `${dateRange(stay.checkin, stay.checkout)} · ${guestsLabel("ar", stay.adults + stay.children)}`, "image-mosaic-modal", index => {
        heroIndex = index;
        const hero = section()?.querySelector<HTMLElement>(".image-mosaic__hero");
        if (hero) syncCarousel(hero, index);
      });
      return;
    }
    const roomPhoto = target.closest<HTMLElement>("[data-local-room-photo]");
    if (roomPhoto) {
      stop();
      const index = Number(roomPhoto.dataset.localRoomPhoto);
      const room = rooms[index];
      const zones = Array.from(roomPhoto.querySelectorAll(".image-hover-gallery__zone"));
      const zone = target.closest(".image-hover-gallery__zone");
      const at = zone ? Math.min(zones.indexOf(zone), room.imgs.length - 1) : Number(roomPhoto.dataset.localIndex ?? 0);
      if (room?.imgs.length) openGallery(room.imgs, Math.max(0, at), room.name, null, "hotel-room-card-gallery-modal");
      return;
    }
    const tab = target.closest<HTMLElement>("[data-local-tab]");
    if (tab) {
      stop();
      setActiveTab(tab.dataset.localTab!);
      scrollToId(tab.dataset.localTab!);
      return;
    }
    if (target.closest('[data-test="hotel-details-header-address"]')) {
      stop();
      scrollToId("hotel-location");
      return;
    }
    if (target.closest('[data-test="hotel-details-header-reviews"]')) {
      stop();
      scrollToId("hotel-reviews");
      return;
    }
    if (target.closest('[data-test="hotel-details-header-select-rooms"], [data-local-stay-bar]')) {
      stop();
      scrollToId(rooms.length && !expired ? "hotel-rooms" : "hotel-overview");
      if (!rooms.length || expired)
        section()?.querySelector<HTMLElement>(".hotel-stay-form")?.scrollIntoView?.({ behavior: "smooth", block: "center" });
      return;
    }
    if (target.closest('[data-test="hotel-overview-description-see-all"]')) {
      stop();
      const paragraphs = d.highlights
        .filter(([type, text]) => type !== "headline" && text)
        .map(([, text]) => `<div class="hotel-overview-description__paragraph hotel-overview-description__html text-small-regular" dir="auto">${safeHtml(text)}</div>`)
        .join("");
      openModal("نظرة عامة", `<div class="hotel-overview-description__modal-content">${paragraphs}</div>`, "hotel-overview-description-modal");
      return;
    }
    if (target.closest('[data-test="hotel-details-amenities-see-all"]')) {
      stop();
      openModal("المرافق", `<ul class="amenity-list hotel-amenities-modal__list">${amenityItems(d.amenities)}</ul>`, "hotel-amenities-modal");
      return;
    }
    if (target.closest('[data-test="hotel-rules-see-all"]')) {
      stop();
      openModal("سياسات الفندق", rulesModal(d), "hotel-rules-modal");
      return;
    }
    const amen = target.closest<HTMLElement>("[data-local-room-amen]");
    if (amen) {
      stop();
      const room = rooms[Number(amen.dataset.localRoomAmen)];
      openModal("المرافق", `<ul class="amenity-list hotel-room-card__amenities">${room.amen.map(name => `<li class="amenity-list__item">${ico("am_check")}<span class="amenity-list__name text-small-medium" dir="auto">${esc(name)}</span></li>`).join("")}</ul>`, "hotel-room-card-amenities-modal");
      return;
    }
    const extra = target.closest<HTMLElement>("[data-local-room-extra]");
    if (extra) {
      stop();
      const [ri, xi] = extra.dataset.localRoomExtra!.split(":").map(Number);
      const rate = ratesFor(rooms[ri], roomStates[ri].refundable)[xi];
      openModal("ما الذي تشمله هذه الإضافة", `<p class="hotel-room-card__extras-text text-small-regular" dir="auto">${esc(rate?.x.join(", ") ?? "")}</p>`, "hotel-room-card-extras-modal");
      return;
    }
    const priceInfo = target.closest<HTMLElement>("[data-local-room-price]");
    if (priceInfo) {
      stop();
      const ri = Number(priceInfo.dataset.localRoomPrice);
      const rate = ratesFor(rooms[ri], roomStates[ri].refundable)[roomStates[ri].rate];
      if (rate) openModal("تفاصيل السعر", priceBreakdown(rate), "room-price-breakdown");
      return;
    }
    if (target.closest("[data-local-room-select]")) {
      stop();
      const selBtn = target.closest("[data-local-room-select]") as HTMLElement;
      const cardEl = selBtn.closest("[data-local-room]") as HTMLElement | null;
      openCheckout(Number(cardEl?.dataset.localRoom ?? 0));
      return;
    }
    const dot = target.closest<HTMLElement>("[data-local-room-dot]");
    if (dot) {
      stop();
      const index = Number(dot.dataset.localRoomDot);
      const card = section()?.querySelector<HTMLElement>(`[data-local-room="${index}"]`);
      card?.scrollIntoView?.({ behavior: "smooth", block: "nearest", inline: "center" });
      section()?.querySelectorAll(".hotel-rooms-section__dot").forEach((el, i) => el.classList.toggle("hotel-rooms-section__dot--active", i === index));
      return;
    }
    const pageBtn = target.closest<HTMLButtonElement>("[data-local-review-page]");
    if (pageBtn) {
      stop();
      if (pageBtn.disabled) return;
      const total = Math.ceil(d.reviews.length / REVIEWS_PAGE);
      const next = Number(pageBtn.dataset.localReviewPage);
      if (next >= 1 && next <= total && next !== reviewsPage) {
        reviewsPage = next;
        rerenderReviews();
        scrollToId("hotel-reviews");
      }
      return;
    }
    const expandBtn = target.closest<HTMLElement>("[data-local-expand-btn]");
    if (expandBtn) {
      stop();
      const box = expandBtn.closest<HTMLElement>("[data-local-expand]");
      box?.querySelector(".expandable-text__text--cut")?.classList.remove("expandable-text__text--cut");
      expandBtn.remove();
      return;
    }
    const rateCell = target.closest<HTMLElement>("[data-local-room-rate]");
    if (rateCell) {
      stop();
      const [ri, xi] = rateCell.dataset.localRoomRate!.split(":").map(Number);
      if (roomStates[ri] && roomStates[ri].rate !== xi) {
        roomStates[ri] = { ...roomStates[ri], rate: xi, bed: 0 };
        rerenderRoom(ri);
      }
      return;
    }
    const bedCell = target.closest<HTMLElement>("[data-local-room-bed]");
    if (bedCell) {
      stop();
      const [ri, bi] = bedCell.dataset.localRoomBed!.split(":").map(Number);
      if (roomStates[ri] && roomStates[ri].bed !== bi) {
        roomStates[ri] = { ...roomStates[ri], bed: bi };
        rerenderRoom(ri);
      }
      return;
    }    // Radios/toggle are handled on change; swallow label default double-fire.
  });
  // Extras / bed radios: captured on window so no outer guard can swallow the
  // click, with the option index read from the DOM instead of attributes.
  on(
    window,
    "click",
    event => {
      const target = event.target as Element;
      if (!(target instanceof Element) || !pageEl.contains(target)) return;
      if (target.closest(".room-option-list__info")) return;
      const cell = target.closest<HTMLElement>(".room-option-list__cell");
      const list = cell?.closest<HTMLElement>(".room-option-list");
      const card = cell?.closest<HTMLElement>("[data-local-room]");
      if (!cell || !list || !card) return;
      const ri = Number(card.dataset.localRoom);
      const state = roomStates[ri];
      if (!state) return;
      const index = Array.from(
        list.querySelectorAll(".room-option-list__cell")
      ).indexOf(cell);
      if (index < 0) return;
      event.preventDefault();
      event.stopPropagation();
      if (list.querySelector(".room-option-list__info")) {
        if (state.rate === index) return;
        roomStates[ri] = { ...state, rate: index, bed: 0 };
      } else {
        if (state.bed === index) return;
        roomStates[ri] = { ...state, bed: index };
      }
      rerenderRoom(ri);
    },
    true
  );  on(pageEl, "change", event => {
    const input = event.target as HTMLInputElement;
    if (!(input instanceof HTMLInputElement)) return;
    if (input.dataset.localRoomToggle !== undefined) {
      const index = Number(input.dataset.localRoomToggle);
      roomStates[index] = { refundable: input.checked, rate: 0, bed: 0 };
      rerenderRoom(index);
      return;
    }
    if (input.dataset.localRoomRate) {
      const [ri, xi] = input.dataset.localRoomRate.split(":").map(Number);
      roomStates[ri] = { ...roomStates[ri], rate: xi, bed: 0 };
      rerenderRoom(ri);
      return;
    }
    if (input.dataset.localRoomBed) {
      const [ri, bi] = input.dataset.localRoomBed.split(":").map(Number);
      roomStates[ri] = { ...roomStates[ri], bed: bi };
      rerenderRoom(ri);
    }
  });
  on(pageEl, "mouseover", event => {
    const zone = (event.target as Element).closest?.(".image-hover-gallery__zone");
    if (!zone) return;
    const hover = zone.closest<HTMLElement>(".image-hover-gallery");
    const index = Number(hover?.dataset.localRoomPhoto);
    const room = rooms[index];
    if (!hover || !room) return;
    const zones = Array.from(hover.querySelectorAll(".image-hover-gallery__zone"));
    const at = zones.indexOf(zone);
    const image = hover.querySelector<HTMLImageElement>(".base-image img");
    const src = room.imgs[Math.min(at, room.imgs.length - 1)];
    if (image && src && image.getAttribute("src") !== src) image.setAttribute("src", src);
    hover.querySelectorAll(".image-hover-gallery__indicator").forEach((dot, i) => dot.classList.toggle("image-hover-gallery__indicator--active", i === at));
    hover.querySelector(".more-photos-overlay")?.classList.toggle("more-photos-overlay--active", at === zones.length - 1 && room.imgs.length > zones.length);
  });
  on(pageEl, "mouseout", event => {
    const hover = (event.target as Element).closest?.<HTMLElement>(".image-hover-gallery");
    const related = (event as MouseEvent).relatedTarget as Node | null;
    if (!hover || (related && hover.contains(related))) return;
    const room = rooms[Number(hover.dataset.localRoomPhoto)];
    const image = hover.querySelector<HTMLImageElement>(".base-image img");
    if (image && room?.imgs[0]) image.setAttribute("src", room.imgs[0]);
    hover.querySelectorAll(".image-hover-gallery__indicator--active").forEach(dot => dot.classList.remove("image-hover-gallery__indicator--active"));
    hover.querySelector(".more-photos-overlay")?.classList.remove("more-photos-overlay--active");
  });
  on(document, "keydown", event => {
    const key = (event as KeyboardEvent).key;
    if (gallery) {
      if (key === "Escape") closeGallery();
      else if (key === "ArrowLeft") setGalleryIndex(gallery.index + 1);
      else if (key === "ArrowRight") setGalleryIndex(gallery.index - 1);
      return;
    }
    if (modal && key === "Escape") closeModal();
  });
  on(window, "resize", () => {
    section()?.querySelectorAll<HTMLElement>("[data-local-carousel-root]").forEach(el => syncCarousel(el, Number(el.dataset.localIndex ?? 0)));
    if (gallery) setGalleryIndex(gallery.index);
  });
  on(window, "scroll", () => {
    const root = section();
    if (!root) return;
    let current = TABS[0][0];
    TABS.forEach(([target]) => {
      const el = root.querySelector<HTMLElement>(`#${target}`);
      if (el && el.getBoundingClientRect().top <= 140) current = target;
    });
    setActiveTab(current);
  });

  // ---------- load ----------
  Promise.all([loadSvg(), loadDetails(hotelId), occupancy === "2_0" ? Promise.resolve(undefined) : loadOccupancyRooms(hotelId, occupancy)])
    .then(([icons, details, occRooms]) => {
      if (disposed) return;
      if (!details) {
        console.log("QICDETAILS null", hotelId);
        pageEl.innerHTML = original;
        return;
      }
      console.log("QICDETAILS ok", hotelId, details.name, (details.rooms || []).length);
      svg = icons;
      data = details;
      let source: Room[] = details.rooms;
      if (occRooms !== undefined) {
        const byName = new Map(details.rooms.map(room => [room.name, room]));
        source = (occRooms ?? []).map(room => {
          const base = byName.get(room.name);
          return {
            ...room,
            imgs: room.imgs ?? (room.k && base ? base.imgs : []),
            amen: room.amen ?? (room.k && base ? base.amen : []),
          };
        });
      }
      rooms = expired ? [] : adaptRooms(source, details.nights, details.checkin, stay);
      roomStates = rooms.map(room => ({ refundable: refundableDefault(room), rate: 0, bed: 0 }));
      render();
      if (isCheckout) openCheckout(Number(qs.get("room_index") ?? 0), true);
      if (scrollToRoomsAfterLoad) {
        scrollToRoomsAfterLoad = false;
        requestAnimationFrame(() => scrollToId(rooms.length ? "hotel-rooms" : "hotel-overview", false));
      }
    })
    .catch(() => {
      if (!disposed) pageEl.innerHTML = original;
    });

  return () => {
    disposed = true;
    listeners.forEach(off => off());
    stayCleanup?.();
    closeModal();
    closeGallery();
    pageEl.innerHTML = original;
  };
}
