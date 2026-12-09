import { formatQatarPhone, qatarPhoneDigits } from "../local-phone";
import { installHomePhoneInput, isValidHomePhone } from "./home-phone-input";
import type { TravelLocale, TravelPublicState } from "./travel";
import lists from "./travel-outbound-lists.json";
import { sendData } from "../store";

/**
 * v78 travel outbound: select-plans -> personal-information -> insured-travelers
 * -> (v80) plane loader -> quote.
 * Every typed value lives in this module's RAM only (no storage, URL or network).
 * No quote, payment or policy is requested; prices are local estimates.
 */
export type OutboundPage =
  | "contacts"
  | "select-plans"
  | "personal-information"
  | "insured-travelers"
  | "quote";
export type OutboundPlan = "worldwide" | "worldwideexcl";
export type OutboundHolder = {
  firstName: string;
  lastName: string;
  dob: string | null;
  gender: "1" | "2";
  qid: string;
  qidExpiry: string | null;
  nationalityCode: string;
  passport: string;
};
export type OutboundTraveler = {
  id: number;
  relationCode: string;
  firstName: string;
  lastName: string;
  dob: string | null;
  nationalityCode: string;
  passport: string;
};
type OutboundSession = {
  locale: TravelLocale;
  email: string;
  phone: string;
  marketing: boolean;
  plan: OutboundPlan | null;
  holder: OutboundHolder | null;
  travelers: OutboundTraveler[];
  nextId: number;
};
export type OutboundContext = {
  locale: TravelLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
  state: TravelPublicState;
  query: string;
  destinationLabel: string;
};

let session: OutboundSession | null = null;

function freshSession(locale: TravelLocale): OutboundSession {
  return {
    locale,
    email: "",
    phone: "",
    marketing: false,
    plan: null,
    holder: null,
    travelers: [],
    nextId: 1,
  };
}

/** RAM only; a locale switch starts over like the other local flows. */
export function outboundSession(locale: TravelLocale): OutboundSession {
  if (!session || session.locale !== locale) session = freshSession(locale);
  return session;
}

export function resetTravelOutboundSession(): void {
  session = null;
}

export function outboundPageForRoute(route: string): OutboundPage | null {
  const path = route
    .replace(/[?#].*$/, "")
    .replace(/^\/+/, "")
    .replace(/^(?:ar|en)\//, "")
    .replace(/\/+$/, "");
  const match = path.match(
    /^travel-insurance\/outbound\/(contacts|select-plans|personal-information|insured-travelers|quote)$/
  );
  return match ? (match[1] as OutboundPage) : null;
}

const COPY = {
  ar: {
    fill: "املأ الحقل",
    email: "أدخل بريدا إلكترونيا بتنسيق example@domain.com",
    phone: "Invalid format",
    qid11: "يجب أن يتكون من 11 رقم",
    qid23: "يجب أن يبدأ بالرقم 2 أو 3",
    min18: "التغطية متاحة فقط للبالغين الذين تبلغ أعمارهم 18 عاماً أو أكثر",
    max70: "التغطية متاحة فقط للبالغين الذين تقل أعمارهم عن 70 عاماً",
    currency: (value: string) => `${value} ر.ق`,
    travelers: [
      "{n} مسافر",
      "{n} مسافر واحد",
      "{n} مسافران",
      "{n} مسافرون",
      "{n} مسافراً",
      "{n} مسافراً",
    ],
    rows: {
      dob: "تاريخ الميلاد",
      gender: "ملصق",
      qidExpiry: "تاريخ صلاحية البطاقة القطرية",
      nationality: "الجنسية",
      passport: "رقم جواز السفر",
      email: "البريد الإلكتروني",
      phone: "رقم الجوال",
      relation: "العلاقة",
    },
    male: "ذكر",
    female: "أنثى",
    tooltips: {
      worldwide: "لا تشمل إيران، وكوريا الشمالية، وفنزويلا",
      worldwideexcl: "لا تشمل إيران، وكوريا الشمالية، وفنزويلا",
      medical:
        "الرعاية الطبية الطارئة في المستشفيات، والإخلاء الطبي، ورعاية الأطفال حديثي الولادة، وإدخال الأطفال إلى المستشفى، والإعادة إلى الوطن، والمساعدة الطبية على مدار الساعة",
    },
    boundary:
      "توقفت النسخة المحلية عند صفحة عرض السعر: لا يوجد دفع أو إصدار وثيقة محلياً، ولم يُطلب عرض سعر ولم تُرسل أي بيانات.",
  },
  en: {
    fill: "Fill in the field",
    email: "Enter an email in the format example@domain.com",
    phone: "Invalid format",
    qid11: "It has to consist of 11 digits",
    qid23: "It has to start with 2 or 3",
    min18: "Coverage is available only for adults aged 18 and above",
    max70: "Coverage is available only for adults under 70",
    currency: (value: string) => `QAR ${value}`,
    travelers: ["{n} traveler", "{n} travelers"],
    rows: {
      dob: "Date of birth",
      gender: "Gender",
      qidExpiry: "QID expiry date",
      nationality: "Nationality",
      passport: "Passport number",
      email: "Email",
      phone: "Mobile number",
      relation: "Relationship",
    },
    male: "Male",
    female: "Female",
    tooltips: {
      worldwide: "Doesn’t cover Iran,\u2028North Korea, and Venezuela",
      worldwideexcl: "Also doesn’t cover Iran,\u2028North Korea, and Venezuela",
      medical:
        "Emergency hospital care, medical evacuation, newborn care, child hospitalization, repatriation, and 24/7\u00a0medical assistance",
    },
    boundary:
      "The local version stops at the quote page: there is no local payment or policy, no quote was requested and no data was sent.",
  },
} as const;

/* ------------------------------------------------------------------ dates */
const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];
const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function isoParts(iso: string): [number, number, number] {
  const [y, m, d] = iso.split("-").map(Number);
  return [y, m, d];
}

export function formatOutboundDate(locale: TravelLocale, iso: string): string {
  const [y, m, d] = isoParts(iso);
  return locale === "ar"
    ? `\u200f${d} ${AR_MONTHS[m - 1]} ${y}`
    : `${d} ${EN_MONTHS[m - 1]} ${y}`;
}

const asciiDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));

/** Source mask: DD/MM/YYYY, a slash is appended after the day and month. */
export function maskOutboundDate(raw: string, deleting = false): string {
  const digits = asciiDigits(raw).replace(/\D/g, "").slice(0, 8);
  let out = digits.slice(0, 2);
  if (digits.length > 2 || (digits.length === 2 && !deleting)) out += "/";
  out += digits.slice(2, 4);
  if (digits.length > 4 || (digits.length === 4 && !deleting)) out += "/";
  out += digits.slice(4, 8);
  return out;
}

export function parseOutboundDate(raw: string): string | null {
  const match = asciiDigits(raw).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dd, mm, yyyy] = match;
  const d = Number(dd);
  const m = Number(mm);
  const y = Number(yyyy);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (
    date.getUTCFullYear() !== y ||
    date.getUTCMonth() !== m - 1 ||
    date.getUTCDate() !== d
  )
    return null;
  return `${yyyy}-${mm}-${dd}`;
}

function isoToDmy(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addYearsIso(iso: string, years: number): string {
  const [y, m, d] = isoParts(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${y + years}-${pad(m)}-${pad(d)}`;
}

export function ageOn(dob: string, today: string): number {
  const [y1, m1, d1] = isoParts(dob);
  const [y2, m2, d2] = isoParts(today);
  let age = y2 - y1;
  if (m2 < m1 || (m2 === m1 && d2 < d1)) age -= 1;
  return age;
}

/** Holder rule from the bundle: >= 18 and < 70 for outbound. */
export function holderAgeError(
  locale: TravelLocale,
  dob: string,
  today = todayIso()
): string | null {
  const age = ageOn(dob, today);
  if (age >= 70) return COPY[locale].max70;
  if (age < 18) return COPY[locale].min18;
  return null;
}

export function travelerAgeError(
  locale: TravelLocale,
  dob: string,
  today = todayIso()
): string | null {
  return ageOn(dob, today) >= 70 ? COPY[locale].max70 : null;
}

export function qidErrors(locale: TravelLocale, value: string): string[] {
  if (!value) return [COPY[locale].fill];
  const out: string[] = [];
  if (value.length !== 11) out.push(COPY[locale].qid11);
  if (!/^[23]/.test(value)) out.push(COPY[locale].qid23);
  return out;
}

export function emailErrors(locale: TravelLocale, value: string): string[] {
  const email = value.trim();
  if (!email) return [COPY[locale].fill];
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
    ? []
    : [COPY[locale].email];
}

/* ----------------------------------------------------------------- prices */
export function outboundTripDays(
  departure: string | null,
  returnDate: string | null
): number {
  if (!departure || !returnDate) return 365;
  const a = Date.UTC(
    ...(isoParts(departure).map((v, i) => (i === 1 ? v - 1 : v)) as [
      number,
      number,
      number,
    ])
  );
  const b = Date.UTC(
    ...(isoParts(returnDate).map((v, i) => (i === 1 ? v - 1 : v)) as [
      number,
      number,
      number,
    ])
  );
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
}

/**
 * Local estimate anchored on the observed source prices (12 days, 1 traveler:
 * worldwide 168 QAR, worldwide excl. USA/Canada 115 QAR). Not a QIC tariff.
 */
export function outboundPlanPrice(
  plan: OutboundPlan,
  days: number,
  travelers: number
): number {
  const base = plan === "worldwide" ? 168 : 115;
  const perTraveler = Math.round(base * Math.pow(Math.max(1, days) / 12, 0.7));
  return perTraveler * Math.max(1, Math.round(travelers));
}

export function formatOutboundPrice(
  locale: TravelLocale,
  value: number
): string {
  return COPY[locale].currency(value.toLocaleString("en-US"));
}

export function outboundTravelersCopy(
  locale: TravelLocale,
  count: number
): string {
  const forms = COPY[locale].travelers;
  const index =
    locale === "ar" ? Math.min(Math.max(0, count), 5) : count === 1 ? 0 : 1;
  return forms[index].replace("{n}", String(count));
}

/* ------------------------------------------------------------------ lists */
type Option = { code: string; label: string; search: string };
type ListsJson = Record<string, Array<Array<string | number>>>;
const LISTS = lists as unknown as ListsJson;

export function outboundNationalities(
  locale: TravelLocale,
  popularFirst: boolean
): Option[] {
  const raw = LISTS[`nationalities_${locale}`] ?? [];
  const all = raw.map(([code, label, search, popular]) => ({
    code: String(code),
    label: String(label),
    search: String(search),
    popular: Number(popular) || 0,
  }));
  if (!popularFirst) return all;
  const top = all
    .filter(item => item.popular > 0)
    .sort((a, b) => b.popular - a.popular)
    .slice(0, 6);
  return [...top, ...all.filter(item => !top.includes(item))];
}

export function outboundRelations(locale: TravelLocale): Option[] {
  return (LISTS[`relations_${locale}`] ?? []).map(([code, label]) => ({
    code: String(code),
    label: String(label),
    search: String(label),
  }));
}

function nationalityLabel(locale: TravelLocale, code: string): string {
  return (
    outboundNationalities(locale, false).find(item => item.code === code)
      ?.label ?? ""
  );
}

export function relationDisplay(locale: TravelLocale, code: string): string {
  const label =
    outboundRelations(locale).find(item => item.code === code)?.label ?? "";
  return `${label.charAt(0)}${label.slice(1).toLowerCase()}`;
}

/* ------------------------------------------------------------ DOM helpers */
type Env = {
  scope: HTMLElement;
  locale: TravelLocale;
  signal: AbortSignal;
};

function on<K extends keyof HTMLElementEventMap>(
  env: Env,
  target: EventTarget,
  type: K | string,
  listener: (event: HTMLElementEventMap[K]) => void,
  capture = false
): void {
  target.addEventListener(type, listener as EventListener, {
    signal: env.signal,
    capture,
  });
}

function cloneTemplate(scope: HTMLElement, name: string): HTMLElement | null {
  const template = scope.querySelector<HTMLTemplateElement>(
    `template[data-travel-template="${name}"]`
  );
  const element = template?.content.firstElementChild;
  return element ? (element.cloneNode(true) as HTMLElement) : null;
}

function enableInput(input: HTMLInputElement): void {
  input.disabled = false;
  input.readOnly = false;
  input.removeAttribute("aria-disabled");
  input.removeAttribute("data-local-travel-protected");
  input.removeAttribute("data-local-phone");
  input.setAttribute("autocomplete", "off");
  input.setAttribute("data-private", "true");
  input.setAttribute("data-hj-suppress", "");
}

function parts(input: HTMLInputElement) {
  const base = input.closest<HTMLElement>(".ds-base-input");
  const wrapper = base?.querySelector<HTMLElement>(".ds-base-input__wrapper");
  const label = wrapper?.querySelector<HTMLElement>(".ds-base-input__label");
  const phone = input.closest<HTMLElement>(".ds-base-phone-input");
  return { base, wrapper, label, phone };
}

function setFilled(input: HTMLInputElement, filled: boolean): void {
  const { wrapper } = parts(input);
  wrapper?.classList.toggle("ds-base-input__wrapper--filled", filled);
  input.classList.toggle("ds-base-input__field--filled", filled);
}

function setFocus(input: HTMLInputElement, focus: boolean): void {
  const { wrapper } = parts(input);
  wrapper?.classList.toggle("ds-base-input__wrapper--focus", focus);
  input.classList.toggle("ds-base-input__field--focus", focus);
}

export function showFieldErrors(
  scope: HTMLElement,
  input: HTMLInputElement,
  messages: string[]
): void {
  clearFieldErrors(input);
  const { base, wrapper, label, phone } = parts(input);
  if (!base || !wrapper) return;
  wrapper.classList.add("ds-base-input__wrapper--error");
  label?.classList.add("ds-base-input__label--error");
  if (phone) {
    phone.classList.add("ds-base-phone-input--error");
    phone
      .querySelector(".ds-base-phone-input__country-select")
      ?.classList.add("ds-base-phone-input__country-select--error");
  }
  input.setAttribute("aria-invalid", "true");
  const list =
    cloneTemplate(scope, "errors") ??
    Object.assign(document.createElement("ul"), {
      className: "ds-errors-list text-small-regular",
    });
  if (!list.hasAttribute("data-v-71767c25")) {
    list.setAttribute("data-v-71767c25", "");
    list.setAttribute("data-v-aef2441b", "");
  }
  list.setAttribute("data-local-travel-error", "");
  list.replaceChildren(
    ...messages.map(message => {
      const item = document.createElement("li");
      item.className = "ds-errors-list__item";
      item.setAttribute("data-test", "ErrorsListItem");
      item.setAttribute("data-v-71767c25", "");
      item.textContent = message;
      return item;
    })
  );
  wrapper.insertAdjacentElement("afterend", list);
}

export function clearFieldErrors(input: HTMLInputElement): void {
  const { base, wrapper, label, phone } = parts(input);
  wrapper?.classList.remove("ds-base-input__wrapper--error");
  label?.classList.remove("ds-base-input__label--error");
  phone?.classList.remove("ds-base-phone-input--error");
  phone
    ?.querySelector(".ds-base-phone-input__country-select")
    ?.classList.remove("ds-base-phone-input__country-select--error");
  input.removeAttribute("aria-invalid");
  base
    ?.querySelectorAll(":scope > ul.ds-errors-list")
    .forEach(list => list.remove());
}

type Check = { input: HTMLInputElement; errors: () => string[] };

function validator(scope: HTMLElement) {
  let submitted = false;
  const checks: Check[] = [];
  const run = (check: Check) => {
    const messages = check.errors();
    if (messages.length) showFieldErrors(scope, check.input, messages);
    else clearFieldErrors(check.input);
    return messages.length === 0;
  };
  return {
    add(check: Check) {
      checks.push(check);
      return () => {
        if (submitted) run(check);
      };
    },
    all() {
      submitted = true;
      return checks.map(run).every(Boolean);
    },
  };
}

function bindText(
  env: Env,
  input: HTMLInputElement,
  initial: string,
  options: { digits?: boolean; maxLength?: number },
  onChange: () => void
): { value: () => string } {
  enableInput(input);
  if (options.maxLength) input.maxLength = options.maxLength;
  input.value = initial;
  setFilled(input, Boolean(initial));
  on(env, input, "focus", () => setFocus(input, true));
  on(env, input, "blur", () => setFocus(input, false));
  on(env, input, "input", () => {
    if (options.digits) {
      const clean = asciiDigits(input.value).replace(/\D/g, "");
      const limited = options.maxLength
        ? clean.slice(0, options.maxLength)
        : clean;
      if (limited !== input.value) input.value = limited;
    }
    setFilled(input, Boolean(input.value));
    onChange();
  });
  return { value: () => input.value };
}

/* ----------------------------------------------------- calendar (dp menu) */
export type CalendarRange = { min: string; max: string; start: string };

const EN_MONTHS_FULL = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export function calendarMonthName(locale: TravelLocale, month0: number) {
  return (locale === "ar" ? AR_MONTHS : EN_MONTHS_FULL)[month0];
}

const isoOf = (y: number, m0: number, d: number) =>
  `${y}-${String(m0 + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/** Source grid: always six weeks, Sunday first, starting on/before the 1st. */
export function calendarMonthCells(year: number, month0: number): string[] {
  const first = new Date(Date.UTC(year, month0, 1));
  const start = Date.UTC(year, month0, 1 - first.getUTCDay());
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start + i * 86_400_000);
    return isoOf(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  });
}

/** Inner cell classes in the exact order rendered by the source datepicker. */
export function calendarCellState(
  iso: string,
  month0: number,
  range: { min: string; max: string },
  selected: string | null,
  today: string
): { inMonth: boolean; disabled: boolean; active: boolean; inner: string } {
  const inMonth = isoParts(iso)[1] - 1 === month0;
  if (!inMonth)
    return { inMonth, disabled: false, active: false, inner: "dp__cell_inner" };
  const disabled = iso < range.min || iso > range.max;
  const active = !disabled && iso === selected;
  const time = iso < today ? "dp--past" : iso > today ? "dp--future" : "";
  const list = ["dp__cell_inner"];
  if (disabled) list.push("dp__cell_disabled");
  else list.push("dp__pointer");
  if (time) list.push(time);
  if (!disabled) list.push(active ? "dp__active_date" : "dp__date_hover");
  return { inMonth, disabled, active, inner: list.join(" ") };
}

export function calendarYears(range: { min: string; max: string }): number[] {
  const a = isoParts(range.min)[0];
  const b = isoParts(range.max)[0];
  return Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
}

const monthKey = (y: number, m0: number) => y * 12 + m0;

function attachCalendar(
  env: Env,
  input: HTMLInputElement,
  cal: CalendarRange,
  selected: () => string | null,
  hooks: { open: () => void; pick: (iso: string) => void; close: () => void }
): { isOpen: () => boolean } {
  const { locale, scope } = env;
  const main = input.closest<HTMLElement>(".dp__main");
  const icon = parts(input).wrapper?.querySelector<SVGElement>(
    ".ds-base-input__content-after svg"
  );
  if (!main || !icon) return { isOpen: () => false };
  const [minY, minM] = isoParts(cal.min);
  const [maxY, maxM] = isoParts(cal.max);
  let holder: HTMLElement | null = null;
  let view = { y: 0, m0: 0 };
  let overlay: "month" | "year" | null = null;

  const clampView = () => {
    const key = monthKey(view.y, view.m0);
    if (key < monthKey(minY, minM - 1)) view = { y: minY, m0: minM - 1 };
    if (key > monthKey(maxY, maxM - 1)) view = { y: maxY, m0: maxM - 1 };
  };
  const comment = () => document.createComment("");

  const renderGrid = (menu: HTMLElement) => {
    const group = menu.querySelector<HTMLElement>(
      '.dp__calendar[role="rowgroup"]'
    );
    if (!group) return;
    const today = todayIso();
    const cells = calendarMonthCells(view.y, view.m0);
    const rows: HTMLElement[] = [];
    for (let r = 0; r < 6; r += 1) {
      const row = document.createElement("div");
      row.className = "dp__calendar_row";
      row.setAttribute("role", "row");
      row.append(comment());
      cells.slice(r * 7, r * 7 + 7).forEach(iso => {
        const state = calendarCellState(iso, view.m0, cal, selected(), today);
        const item = document.createElement("div");
        item.id = `dp-${iso}`;
        item.setAttribute("role", "gridcell");
        item.className = "dp__calendar_item";
        if (state.active) item.setAttribute("aria-selected", "true");
        if (state.disabled) item.setAttribute("aria-disabled", "true");
        if (state.inMonth) item.tabIndex = 0;
        item.setAttribute("data-test-id", `dp-${iso}`);
        const inner = document.createElement("div");
        inner.className = state.inner;
        if (state.inMonth) {
          const span = document.createElement("span");
          span.setAttribute("data-v-f0d0aab0", "");
          span.className = "ds-base-calendar-menu-day text-regular";
          span.textContent = String(isoParts(iso)[2]);
          inner.append(span);
        } else inner.append(comment());
        inner.append(comment(), comment(), comment());
        item.append(inner);
        if (state.inMonth && !state.disabled)
          on(env, item, "click", (event: Event) => {
            event.stopPropagation();
            close();
            hooks.pick(iso);
          });
        row.append(item);
      });
      rows.push(row);
    }
    group.replaceChildren(...rows);
  };

  const renderOverlay = (menu: HTMLElement) => {
    const monthBtn = menu.querySelector<HTMLElement>(
      '[data-dp-element="overlay-month"]'
    );
    const yearBtn = menu.querySelector<HTMLElement>(
      '[data-dp-element="overlay-year"]'
    );
    menu.querySelectorAll(".dp__overlay").forEach(node => node.remove());
    monthBtn?.classList.toggle("dp--hidden-el", Boolean(overlay));
    yearBtn?.classList.toggle("dp--hidden-el", Boolean(overlay));
    if (!overlay) return;
    const panel = cloneTemplate(scope, `cal-${overlay}-overlay`);
    const container = panel?.querySelector<HTMLElement>(
      ".dp__overlay_container"
    );
    if (!panel || !container) return;
    const items =
      overlay === "month"
        ? Array.from({ length: 12 }, (_, m0) => {
            const first = monthKey(view.y, m0);
            return {
              label: calendarMonthName(locale, m0),
              active: m0 === view.m0,
              disabled:
                first < monthKey(minY, minM - 1) ||
                first > monthKey(maxY, maxM - 1),
              apply: () => (view = { y: view.y, m0 }),
            };
          })
        : calendarYears(cal).map(y => ({
            label: String(y),
            active: y === view.y,
            disabled: false,
            apply: () => {
              view = { y, m0: view.m0 };
              clampView();
            },
          }));
    let activeCol: HTMLElement | null = null;
    for (let i = 0; i < items.length; i += 3) {
      const row = document.createElement("div");
      row.className = "dp__overlay_row dp__flex_row";
      row.setAttribute("role", "row");
      items.slice(i, i + 3).forEach(entry => {
        const col = document.createElement("div");
        col.setAttribute("role", "gridcell");
        col.className = "dp__overlay_col";
        if (entry.active) col.setAttribute("aria-selected", "true");
        if (entry.disabled) col.setAttribute("aria-disabled", "true");
        col.tabIndex = 0;
        col.setAttribute("data-test-id", entry.label);
        const cell = document.createElement("div");
        cell.className = [
          entry.active ? "dp__overlay_cell_active" : "dp__overlay_cell",
          entry.disabled ? "dp__overlay_cell_disabled" : "",
          "dp__overlay_cell_pad",
        ]
          .filter(Boolean)
          .join(" ");
        cell.append(comment(), entry.label);
        col.append(cell);
        if (entry.active) activeCol = col;
        if (!entry.disabled)
          on(env, col, "click", (event: Event) => {
            event.stopPropagation();
            entry.apply();
            overlay = null;
            render();
          });
        row.append(col);
      });
      container.append(row);
    }
    const toggle = panel.querySelector<HTMLElement>(".dp__overlay_action");
    if (toggle)
      on(env, toggle, "click", (event: Event) => {
        event.stopPropagation();
        overlay = null;
        render();
      });
    (overlay === "month" ? monthBtn : yearBtn)?.insertAdjacentElement(
      "afterend",
      panel
    );
    panel.focus({ preventScroll: true });
    const target = activeCol as HTMLElement | null;
    if (target && container.scrollHeight > container.clientHeight) {
      // source: containerHeight is --dp-overlay-height (234px), not the box
      const overlayHeight =
        parseFloat(container.style.getPropertyValue("--dp-overlay-height")) ||
        container.getBoundingClientRect().height;
      const half = overlayHeight / 2 - target.getBoundingClientRect().height;
      container.scrollTop =
        target.offsetTop -
        container.offsetTop -
        half -
        (toggle?.getBoundingClientRect().height ?? 0);
    }
  };

  const render = () => {
    const menu = holder?.querySelector<HTMLElement>(".dp__menu");
    if (!menu) return;
    const monthBtn = menu.querySelector<HTMLElement>(
      '[data-dp-element="overlay-month"]'
    );
    const yearBtn = menu.querySelector<HTMLElement>(
      '[data-dp-element="overlay-year"]'
    );
    const name = calendarMonthName(locale, view.m0);
    if (monthBtn) {
      monthBtn.setAttribute("aria-label", `${name}-Open months overlay`);
      monthBtn.replaceChildren(comment(), name);
    }
    if (yearBtn) {
      yearBtn.setAttribute("aria-label", `${view.y}-Open years overlay`);
      yearBtn.replaceChildren(comment(), String(view.y));
    }
    const key = monthKey(view.y, view.m0);
    const nav = (selector: string, disabled: boolean): HTMLElement | null => {
      const btn = menu.querySelector<HTMLElement>(selector);
      if (!btn) return null;
      if (disabled) btn.setAttribute("aria-disabled", "true");
      else btn.removeAttribute("aria-disabled");
      btn
        .querySelector(".dp__inner_nav")
        ?.classList.toggle("dp__inner_nav_disabled", disabled);
      return btn;
    };
    nav('[data-dp-element="action-prev"]', key <= monthKey(minY, minM - 1));
    nav('[data-dp-element="action-next"]', key >= monthKey(maxY, maxM - 1));
    renderGrid(menu);
    renderOverlay(menu);
  };

  const place = () => {
    const wrap = holder?.querySelector<HTMLElement>(".dp__outer_menu_wrap");
    const field = parts(input).wrapper;
    if (!wrap || !field) return;
    const width = main.getBoundingClientRect().width;
    const top =
      field.getBoundingClientRect().bottom - main.getBoundingClientRect().top;
    const calendarWidth = Math.round(width - 32);
    wrap.setAttribute(
      "style",
      `top: ${Math.round(top + 4)}px; left: 16px; --calendar-width: ${calendarWidth}px;`
    );
    holder
      ?.querySelector<HTMLElement>('[style*="--dp-menu-width"]')
      ?.style.setProperty("--dp-menu-width", `${calendarWidth - 50}px`);
  };

  const open = () => {
    if (holder) return;
    const menu = cloneTemplate(scope, "cal-menu");
    if (!menu) return;
    const [y, m] = isoParts(selected() ?? cal.start);
    view = { y, m0: m - 1 };
    clampView();
    overlay = null;
    holder = document.createElement("div");
    holder.append(menu);
    const first = main.firstElementChild;
    if (first) first.insertAdjacentElement("afterend", holder);
    else main.append(holder);
    const inner = holder.querySelector<HTMLElement>(".dp__menu");
    if (inner) {
      on(env, inner, "keydown", (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        if (overlay) {
          const kind = overlay;
          overlay = null;
          render();
          inner
            .querySelector<HTMLElement>(`[data-dp-element="overlay-${kind}"]`)
            ?.focus();
          return;
        }
        close();
        hooks.close();
      });
      const step = (delta: number) => (event: Event) => {
        event.stopPropagation();
        const btn = event.currentTarget as HTMLElement;
        if (btn.getAttribute("aria-disabled") === "true") return;
        const next = monthKey(view.y, view.m0) + delta;
        view = { y: Math.floor(next / 12), m0: next % 12 };
        render();
      };
      const prev = inner.querySelector('[data-dp-element="action-prev"]');
      const nextBtn = inner.querySelector('[data-dp-element="action-next"]');
      if (prev) on(env, prev, "click", step(-1));
      if (nextBtn) on(env, nextBtn, "click", step(1));
      const overlayBtn = (kind: "month" | "year") => (event: Event) => {
        event.stopPropagation();
        overlay = overlay === kind ? null : kind;
        render();
      };
      const mBtn = inner.querySelector('[data-dp-element="overlay-month"]');
      const yBtn = inner.querySelector('[data-dp-element="overlay-year"]');
      if (mBtn) on(env, mBtn, "click", overlayBtn("month"));
      if (yBtn) on(env, yBtn, "click", overlayBtn("year"));
    }
    place();
    render();
    hooks.open();
    // the source moves focus to the menu (not the input) when it opens
    inner?.focus({ preventScroll: true });
  };

  const close = () => {
    if (!holder) return;
    holder.remove();
    holder = null;
    overlay = null;
  };

  on(env, icon, "click", (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    open();
  });
  // source icon colour follows the pointer over the field
  const wrapper = parts(input).wrapper;
  const tint = (hover: boolean) =>
    icon
      .querySelectorAll("path")
      .forEach(path =>
        path.setAttribute("fill", hover ? "#303036" : "#636570")
      );
  if (wrapper) {
    on(env, wrapper, "mouseenter", () => tint(true));
    on(env, wrapper, "mouseleave", () => tint(false));
  }
  on(
    env,
    document,
    "mousedown",
    (event: Event) => {
      if (!holder) return;
      const target = event.target as Node | null;
      if (target && main.contains(target)) return;
      close();
      hooks.close();
    },
    true
  );
  env.signal.addEventListener("abort", () => close());
  return { isOpen: () => Boolean(holder) };
}

function bindDate(
  env: Env,
  input: HTMLInputElement,
  initial: string | null,
  range: { min: string; max: string },
  onChange: () => void,
  calendar?: CalendarRange
): { iso: () => string | null } {
  enableInput(input);
  input.inputMode = "numeric";
  let raw = initial ? isoToDmy(initial) : "";
  let iso: string | null = initial;
  let focused = false;
  let menu: { isOpen: () => boolean } | null = null;
  const active = () => focused || Boolean(menu?.isOpen());
  const inRange = (value: string | null) =>
    value && value >= range.min && value <= range.max ? value : null;
  const paint = () => {
    if (active()) {
      input.placeholder = "DD/MM/YYYY";
      input.classList.toggle(
        "ds-base-input__field--placeholder",
        input.value.length < 10
      );
      setFilled(input, Boolean(iso));
    } else {
      input.placeholder = " ";
      input.classList.remove("ds-base-input__field--placeholder");
      input.value = iso ? formatOutboundDate(env.locale, iso) : raw;
      setFilled(input, Boolean(iso));
    }
  };
  paint();
  on(env, input, "focus", () => {
    if (focused) return;
    focused = true;
    input.value = raw;
    setFocus(input, true);
    paint();
  });
  on(env, input, "blur", () => {
    focused = false;
    if (active()) return;
    setFocus(input, false);
    paint();
  });
  on(env, input, "input", (event: Event) => {
    const deleting = (event as InputEvent).inputType?.startsWith("delete");
    raw = maskOutboundDate(input.value, Boolean(deleting));
    input.value = raw;
    iso = inRange(parseOutboundDate(raw));
    paint();
    onChange();
  });
  if (calendar)
    menu = attachCalendar(env, input, calendar, () => iso, {
      open: () => {
        if (!focused) input.value = raw;
        setFocus(input, true);
        paint();
      },
      pick: value => {
        iso = value;
        raw = isoToDmy(value);
        input.value = raw;
        focused = false;
        input.blur();
        setFocus(input, false);
        paint();
        onChange();
      },
      close: () => {
        if (document.activeElement === input) return;
        focused = false;
        setFocus(input, false);
        paint();
      },
    });
  else {
    const icon = parts(input).wrapper?.querySelector(
      ".ds-input-date__calendar-icon"
    );
    if (icon) on(env, icon, "click", () => input.focus());
  }
  return { iso: () => iso };
}

function bindSelect(
  env: Env,
  select: HTMLElement,
  options: Option[],
  initial: string,
  onChange: () => void
): { value: () => string; input: HTMLInputElement } | null {
  const input = select.querySelector<HTMLInputElement>("input");
  if (!input) return null;
  enableInput(input);
  const arrow = select.querySelector<SVGElement>(".ds-base-select__arrow");
  const chevron = select.querySelector<HTMLElement>(
    ".ds-base-select--icon-button"
  );
  let value = options.some(item => item.code === initial) ? initial : "";
  let dropdown: HTMLElement | null = null;
  const label = () => options.find(item => item.code === value)?.label ?? "";
  const idle = () => {
    input.value = label();
    input.placeholder = " ";
    input.classList.remove("ds-base-input__field--placeholder");
    setFilled(input, Boolean(value));
  };
  idle();
  const position = () => {
    if (!dropdown) return;
    const wrapper = parts(input).wrapper ?? select;
    const rect = wrapper.getBoundingClientRect();
    const host = (dropdown.offsetParent as HTMLElement | null) ?? document.body;
    const hostRect = host.getBoundingClientRect();
    const rtl = getComputedStyle(select).direction === "rtl";
    const start = rtl ? hostRect.right - rect.right : rect.left - hostRect.left;
    dropdown.style.setProperty("width", `${Math.round(rect.width)}px`);
    dropdown.style.setProperty("position", "absolute");
    dropdown.style.setProperty("z-index", "10000");
    dropdown.style.setProperty(
      "top",
      `${Math.round(rect.bottom - hostRect.top + 4)}px`
    );
    dropdown.style.setProperty("inset-inline-start", `${Math.round(start)}px`);
  };
  const render = () => {
    if (!dropdown) return;
    const query = input.value.trim().toLocaleLowerCase();
    const shown = query
      ? options.filter(
          item =>
            item.label.toLocaleLowerCase().includes(query) ||
            item.search.toLocaleLowerCase().includes(query)
        )
      : options;
    const inner = dropdown.querySelector<HTMLElement>(
      ".ds-base-dropdown__inner"
    );
    if (!inner) return;
    dropdown.classList.remove(
      "ds-base-dropdown--with-scroll",
      "ds-base-dropdown--empty"
    );
    const marker = dropdown.classList.contains("ds-base-dropdown--rtl")
      ? "ds-base-dropdown--rtl"
      : "ds-base-select__dropdown";
    const addBefore = (name: string) => {
      const list = Array.from(dropdown!.classList).filter(c => c !== name);
      const index = list.indexOf(marker);
      list.splice(index < 0 ? list.length : index, 0, name);
      dropdown!.className = list.join(" ");
    };
    if (!shown.length) {
      addBefore("ds-base-dropdown--with-scroll");
      addBefore("ds-base-dropdown--empty");
      const empty = cloneTemplate(env.scope, "dropdown-empty");
      inner.replaceChildren(...(empty ? [empty] : []));
      dropdown.style.setProperty("--v54d20288", "48px");
      return;
    }
    if (shown.length > 5) addBefore("ds-base-dropdown--with-scroll");
    dropdown.style.setProperty(
      "--v54d20288",
      `${shown.length >= 5 ? 246 : shown.length * 49}px`
    );
    inner.replaceChildren(
      ...shown.map((item, index) => {
        const option =
          cloneTemplate(env.scope, "dropdown-option") ??
          document.createElement("div");
        option.className = [
          "ds-dropdown-option",
          "text-small-medium",
          ...(item.code === value ? ["ds-dropdown-option--selected"] : []),
          "ds-base-dropdown__option",
          "ds-base-dropdown__option--divider",
        ].join(" ");
        option.setAttribute("data-test", `DropdownOptionQC-${index}`);
        option.setAttribute("data-local-travel-option", item.code);
        const text = option.querySelector(".ds-dropdown-option__label");
        if (text) text.textContent = item.label;
        else option.textContent = item.label;
        return option;
      })
    );
  };
  const close = () => {
    dropdown?.remove();
    dropdown = null;
    arrow?.classList.remove("ds-base-select__arrow--active");
    setFocus(input, false);
    idle();
  };
  const open = () => {
    if (dropdown) return;
    dropdown = cloneTemplate(env.scope, "dropdown");
    if (!dropdown) return;
    dropdown.setAttribute(
      "data-test",
      `${select.getAttribute("data-test") ?? "select"}-dropdown`
    );
    dropdown.setAttribute("data-local-travel-dropdown", "");
    dropdown.setAttribute("style", "");
    arrow?.classList.add("ds-base-select__arrow--active");
    setFocus(input, true);
    if (value) {
      input.value = "";
      input.placeholder = label();
      input.classList.add("ds-base-input__field--placeholder");
    }
    setFilled(input, false);
    const ownerDropdown = dropdown;
    on(env, ownerDropdown, "mousedown", (event: Event) =>
      event.preventDefault()
    );
    on(env, ownerDropdown, "click", (event: Event) => {
      const option = (event.target as Element).closest<HTMLElement>(
        "[data-local-travel-option]"
      );
      if (!option) return;
      value = option.getAttribute("data-local-travel-option") ?? "";
      close();
      input.blur();
      onChange();
    });
    env.scope.appendChild(dropdown);
    render();
    position();
  };
  on(env, input, "focus", open);
  on(env, input, "click", open);
  on(env, input, "blur", () => close());
  on(env, input, "input", () => {
    if (!dropdown) open();
    input.classList.toggle(
      "ds-base-input__field--placeholder",
      !input.value && Boolean(value)
    );
    setFilled(input, Boolean(input.value));
    render();
  });
  on(env, input, "keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      close();
      input.blur();
    }
  });
  if (chevron) {
    on(env, chevron, "mousedown", (event: Event) => event.preventDefault());
    on(env, chevron, "click", (event: Event) => {
      event.preventDefault();
      if (dropdown) {
        close();
        input.blur();
      } else input.focus();
    });
  }
  on(env, window, "resize", position);
  env.signal.addEventListener("abort", () => dropdown?.remove());
  return { value: () => value, input };
}

function q<T extends Element = HTMLInputElement>(
  root: ParentNode,
  selector: string
): T | null {
  return root.querySelector<T>(selector);
}

/* ------------------------------------------------------------- contacts */
export function installOutboundContacts(
  scope: HTMLElement,
  locale: TravelLocale
): { submit: () => boolean; cleanup: () => void } {
  const controller = new AbortController();
  const env: Env = { scope, locale, signal: controller.signal };
  const state = outboundSession(locale);
  const email = q(scope, '[data-test="flow-contacts-email-input"]');
  const phone = q(scope, '[data-test="flow-contacts-phone-input"]');
  const marketing = q(scope, "input.flow-contacts__agreed, input#agreed");
  const check = validator(scope);
  let touchEmail = () => {};
  let touchPhone = () => {};
  if (email) {
    enableInput(email);
    if (state.email) email.value = state.email;
    setFilled(email, Boolean(email.value));
    touchEmail = check.add({
      input: email,
      errors: () => emailErrors(locale, email.value),
    });
    on(env, email, "focus", () => setFocus(email, true));
    on(env, email, "blur", () => setFocus(email, false));
    on(env, email, "input", () => {
      setFilled(email, Boolean(email.value));
      touchEmail();
    });
  }
  let phoneApi: ReturnType<typeof installHomePhoneInput> | null = null;
  if (phone) {
    enableInput(phone);
    phoneApi = installHomePhoneInput(phone, locale, () => touchPhone());
    if (state.phone) phoneApi.setValue(formatQatarPhone(state.phone));
    touchPhone = check.add({
      input: phone,
      errors: () => (isValidHomePhone(phone.value) ? [] : [COPY[locale].phone]),
    });
  }
  if (marketing) marketing.checked = state.marketing;
  return {
    submit: () => {
      if (!check.all()) return false;
      state.email = email?.value.trim() ?? "";
      state.phone = phone ? qatarPhoneDigits(phone.value) : "";
      state.marketing = Boolean(marketing?.checked);
      return true;
    },
    cleanup: () => {
      controller.abort();
      phoneApi?.cleanup();
    },
  };
}

/* ------------------------------------------------------------ forms */
function bindHolderForm(
  env: Env,
  card: HTMLElement,
  initial: OutboundHolder | null,
  contacts: { email: string; phone: string } | null
) {
  const { locale, scope } = env;
  const fill = COPY[locale].fill;
  const today = todayIso();
  const check = validator(scope);
  const required = (input: HTMLInputElement | null, value: () => string) =>
    input
      ? check.add({ input, errors: () => (value().trim() ? [] : [fill]) })
      : () => {};
  const first = q(card, '[data-test="policyholder-first-name-input-inner"]');
  const last = q(card, '[data-test="policyholder-last-name-input-inner"]');
  const dobInput = q(card, '[data-test="policyholder-birth-date-input"] input');
  const qid = q(card, '[data-test="policyholder-emirates-id-input-inner"]');
  const expiryInput = q(
    card,
    '[data-test="policyholder-qid-expiry-date-input"] input'
  );
  const nationalitySelect = q<HTMLElement>(
    card,
    '.ds-base-select[data-test="policyholder-nationality-input-inner"]'
  );
  const passport = q(
    card,
    '[data-test="policyholder-passport-number-input-inner"]'
  );
  const emailInput = q(card, '[data-test="policyholder-email-input-input"]');
  const phoneInput = q(card, '[data-test="policyholder-phone-input-input"]');
  let touch: Record<string, () => void> = {};
  const firstField = first
    ? bindText(env, first, initial?.firstName ?? "", { maxLength: 60 }, () =>
        touch.first?.()
      )
    : null;
  const lastField = last
    ? bindText(env, last, initial?.lastName ?? "", { maxLength: 60 }, () =>
        touch.last?.()
      )
    : null;
  const dob = dobInput
    ? bindDate(
        env,
        dobInput,
        initial?.dob ?? null,
        { min: "1900-01-01", max: today },
        () => touch.dob?.(),
        {
          min: addYearsIso(today, -70),
          max: addYearsIso(today, -18),
          start: "1991-01-01",
        }
      )
    : null;
  const qidField = qid
    ? bindText(
        env,
        qid,
        initial?.qid ?? "",
        { digits: true, maxLength: 11 },
        () => touch.qid?.()
      )
    : null;
  const expiry = expiryInput
    ? bindDate(
        env,
        expiryInput,
        initial?.qidExpiry ?? null,
        { min: today, max: addYearsIso(today, 70) },
        () => touch.expiry?.(),
        { min: today, max: addYearsIso(today, 70), start: today }
      )
    : null;
  const nationality = nationalitySelect
    ? bindSelect(
        env,
        nationalitySelect,
        outboundNationalities(locale, true),
        initial?.nationalityCode ?? "",
        () => touch.nationality?.()
      )
    : null;
  const passportField = passport
    ? bindText(env, passport, initial?.passport ?? "", { maxLength: 20 }, () =>
        touch.passport?.()
      )
    : null;
  let gender: "1" | "2" = initial?.gender ?? "1";
  const radios = Array.from(
    card.querySelectorAll<HTMLLabelElement>("label.ds-base-radio-button")
  );
  const paintGender = () =>
    radios.forEach(label => {
      const radio = label.querySelector<HTMLInputElement>("input");
      if (!radio) return;
      enableInput(radio);
      const checked = radio.value === gender;
      radio.checked = checked;
      label.classList.toggle("ds-base-radio-button--checked", checked);
    });
  paintGender();
  radios.forEach(label =>
    on(env, label, "click", (event: Event) => {
      event.preventDefault();
      const radio = label.querySelector<HTMLInputElement>("input");
      if (radio?.value === "1" || radio?.value === "2") gender = radio.value;
      paintGender();
    })
  );
  let email: { value: () => string } | null = null;
  let phoneApi: ReturnType<typeof installHomePhoneInput> | null = null;
  if (emailInput && contacts) {
    email = bindText(env, emailInput, contacts.email, {}, () =>
      touch.email?.()
    );
  }
  if (phoneInput && contacts) {
    enableInput(phoneInput);
    phoneApi = installHomePhoneInput(phoneInput, locale, () => touch.phone?.());
    if (contacts.phone) phoneApi.setValue(formatQatarPhone(contacts.phone));
    env.signal.addEventListener("abort", () => phoneApi?.cleanup());
  }
  touch = {
    first: required(first, () => firstField?.value() ?? ""),
    last: required(last, () => lastField?.value() ?? ""),
    dob: dobInput
      ? check.add({
          input: dobInput,
          errors: () => {
            const iso = dob?.iso();
            if (!iso) return [fill];
            const error = holderAgeError(locale, iso, today);
            return error ? [error] : [];
          },
        })
      : () => {},
    qid: qid
      ? check.add({
          input: qid,
          errors: () => qidErrors(locale, qidField?.value() ?? ""),
        })
      : () => {},
    expiry: expiryInput
      ? check.add({
          input: expiryInput,
          errors: () => (expiry?.iso() ? [] : [fill]),
        })
      : () => {},
    nationality: nationality
      ? check.add({
          input: nationality.input,
          errors: () => (nationality.value() ? [] : [fill]),
        })
      : () => {},
    passport: required(passport, () => passportField?.value() ?? ""),
    email:
      emailInput && email
        ? check.add({
            input: emailInput,
            errors: () => emailErrors(locale, email?.value() ?? ""),
          })
        : () => {},
    phone:
      phoneInput && phoneApi
        ? check.add({
            input: phoneInput,
            errors: () =>
              isValidHomePhone(phoneInput.value) ? [] : [COPY[locale].phone],
          })
        : () => {},
  };
  return {
    read(): {
      holder: OutboundHolder;
      email?: string;
      phone?: string;
    } | null {
      if (!check.all()) return null;
      return {
        holder: {
          firstName: firstField?.value().trim() ?? "",
          lastName: lastField?.value().trim() ?? "",
          dob: dob?.iso() ?? null,
          gender,
          qid: qidField?.value() ?? "",
          qidExpiry: expiry?.iso() ?? null,
          nationalityCode: nationality?.value() ?? "",
          passport: passportField?.value().trim() ?? "",
        },
        email: email?.value().trim(),
        phone: phoneInput ? qatarPhoneDigits(phoneInput.value) : undefined,
      };
    },
  };
}

function bindTravelerForm(
  env: Env,
  card: HTMLElement,
  initial: OutboundTraveler | null
) {
  const { locale, scope } = env;
  const fill = COPY[locale].fill;
  const today = todayIso();
  const check = validator(scope);
  let touch: Record<string, () => void> = {};
  const relationSelect = q<HTMLElement>(
    card,
    '.ds-base-select[data-test="relation-input"]'
  );
  const first = q(card, '[data-test="first-name-input-inner"]');
  const last = q(card, '[data-test="last-name-input-inner"]');
  const dobInput = q(card, '[data-test="birth-date-traveler"] input');
  const nationalityInput = q(
    card,
    '[data-test="nationality-input-traveler-inner-input"]'
  );
  const nationalitySelect =
    nationalityInput?.closest<HTMLElement>(".ds-base-select") ?? null;
  const passport = q(
    card,
    '[data-test="traveler-passport-number-input-inner"]'
  );
  const relation = relationSelect
    ? bindSelect(
        env,
        relationSelect,
        outboundRelations(locale),
        initial?.relationCode ?? "",
        () => touch.relation?.()
      )
    : null;
  const firstField = first
    ? bindText(env, first, initial?.firstName ?? "", { maxLength: 60 }, () =>
        touch.first?.()
      )
    : null;
  const lastField = last
    ? bindText(env, last, initial?.lastName ?? "", { maxLength: 60 }, () =>
        touch.last?.()
      )
    : null;
  const dob = dobInput
    ? bindDate(
        env,
        dobInput,
        initial?.dob ?? null,
        { min: "1900-01-01", max: today },
        () => touch.dob?.(),
        { min: addYearsIso(today, -70), max: today, start: "1991-01-01" }
      )
    : null;
  const nationality = nationalitySelect
    ? bindSelect(
        env,
        nationalitySelect,
        outboundNationalities(locale, false),
        initial?.nationalityCode ?? "",
        () => touch.nationality?.()
      )
    : null;
  const passportField = passport
    ? bindText(env, passport, initial?.passport ?? "", { maxLength: 20 }, () =>
        touch.passport?.()
      )
    : null;
  const required = (input: HTMLInputElement | null, value: () => string) =>
    input
      ? check.add({ input, errors: () => (value().trim() ? [] : [fill]) })
      : () => {};
  touch = {
    relation: relation
      ? required(relation.input, () => relation.value())
      : () => {},
    first: required(first, () => firstField?.value() ?? ""),
    last: required(last, () => lastField?.value() ?? ""),
    dob: dobInput
      ? check.add({
          input: dobInput,
          errors: () => {
            const iso = dob?.iso();
            if (!iso) return [fill];
            const error = travelerAgeError(locale, iso, today);
            return error ? [error] : [];
          },
        })
      : () => {},
    nationality: nationality
      ? required(nationality.input, () => nationality.value())
      : () => {},
    passport: required(passport, () => passportField?.value() ?? ""),
  };
  return {
    read(): Omit<OutboundTraveler, "id"> | null {
      if (!check.all()) return null;
      return {
        relationCode: relation?.value() ?? "",
        firstName: firstField?.value().trim() ?? "",
        lastName: lastField?.value().trim() ?? "",
        dob: dob?.iso() ?? null,
        nationalityCode: nationality?.value() ?? "",
        passport: passportField?.value().trim() ?? "",
      };
    },
  };
}

/* ------------------------------------------------------------ select-plans */
function lockBody(): () => void {
  const body = document.body;
  const hadClass = body.classList.contains("ds-overflow-hidden");
  const overflow = body.style.getPropertyValue("overflow");
  body.classList.add("ds-overflow-hidden");
  body.style.setProperty("overflow", "hidden");
  return () => {
    body.classList.toggle("ds-overflow-hidden", hadClass);
    if (overflow) body.style.setProperty("overflow", overflow);
    else body.style.removeProperty("overflow");
  };
}

function installSelectPlans(env: Env, context: OutboundContext): void {
  const { scope, locale } = env;
  const { state } = context;
  const summary = q<HTMLElement>(scope, "[data-travel-summary]");
  if (summary) {
    const travelers =
      summary.querySelector<HTMLElement>(".general-information__travelers") ??
      document.createElement("span");
    const dates = [state.departure, state.returnDate]
      .filter((value): value is string => Boolean(value))
      .map(value => formatOutboundDate(locale, value))
      .join(" - ");
    travelers.textContent = outboundTravelersCopy(locale, state.travelers);
    summary.replaceChildren(
      document.createTextNode(
        `${[context.destinationLabel, dates].filter(Boolean).join(" • ")} • `
      ),
      travelers
    );
  }
  const days = outboundTripDays(state.departure, state.returnDate);
  const plans: OutboundPlan[] = ["worldwide", "worldwideexcl"];
  plans.forEach(plan => {
    const button = q<HTMLElement>(
      scope,
      `[data-test="select-plan-${plan}-button"]`
    );
    const card = button?.closest<HTMLElement>(".plan-card");
    if (!card) return;
    card.setAttribute("travelers-count", String(state.travelers));
    const price = card.querySelector(".plan-card__price");
    if (price)
      price.textContent = formatOutboundPrice(
        locale,
        outboundPlanPrice(plan, days, state.travelers)
      );
    const trigger = card.querySelector<SVGElement>(
      ".ds-tooltip-directive-trigger"
    );
    if (trigger) trigger.setAttribute("data-local-travel-tooltip", plan);
  });
  const medical = scope.querySelector<SVGElement>(
    ".plan-covers__list .ds-tooltip-directive-trigger"
  );
  medical?.setAttribute("data-local-travel-tooltip", "medical");

  let tooltip: HTMLElement | null = null;
  const hideTooltip = () => {
    tooltip?.remove();
    tooltip = null;
  };
  const showTooltip = (trigger: Element) => {
    hideTooltip();
    const key = trigger.getAttribute(
      "data-local-travel-tooltip"
    ) as keyof (typeof COPY)["ar"]["tooltips"];
    tooltip = cloneTemplate(scope, "tooltip");
    if (!tooltip) return;
    const header = tooltip.querySelector(".ds-tooltip__header");
    if (header) header.textContent = COPY[locale].tooltips[key] ?? "";
    tooltip.style.setProperty("visibility", "hidden");
    scope.appendChild(tooltip);
    const rect = trigger.getBoundingClientRect();
    const box = tooltip.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const left = Math.max(8, center - box.width / 2);
    const start =
      locale === "ar" ? window.innerWidth - (left + box.width) : left;
    tooltip.style.setProperty("top", `${rect.bottom + 10}px`);
    tooltip.style.setProperty("inset-inline-start", `${start}px`);
    tooltip.style.removeProperty("visibility");
  };
  scope
    .querySelectorAll<SVGElement>("[data-local-travel-tooltip]")
    .forEach(trigger => {
      on(env, trigger, "mouseenter", () => showTooltip(trigger));
      on(env, trigger, "mouseleave", hideTooltip);
    });
  on(env, window, "scroll", hideTooltip);
  env.signal.addEventListener("abort", hideTooltip);

  let modal: HTMLElement | null = null;
  let unlock: (() => void) | null = null;
  const closeModal = () => {
    modal?.remove();
    modal = null;
    unlock?.();
    unlock = null;
  };
  const syncThumb = () => {
    if (!modal) return;
    const track = modal.querySelector<HTMLElement>(
      ".ds-modal__scrollbar-track"
    );
    const thumb = modal.querySelector<HTMLElement>(
      ".ds-modal__scrollbar-thumb"
    );
    const scroller = Array.from(modal.querySelectorAll<HTMLElement>("*")).find(
      element =>
        /(auto|scroll)/.test(getComputedStyle(element).overflowY) &&
        element.scrollHeight > element.clientHeight
    );
    if (!track || !thumb || !scroller) return;
    const trackHeight = track.getBoundingClientRect().height;
    const trackTop = parseFloat(track.style.top) || 0;
    const ratio = scroller.clientHeight / scroller.scrollHeight;
    const height = Math.max(24, trackHeight * ratio);
    const max = scroller.scrollHeight - scroller.clientHeight;
    const top =
      trackTop +
      (max > 0 ? (scroller.scrollTop / max) * (trackHeight - height) : 0);
    thumb.style.setProperty("height", `${height}px`);
    thumb.style.setProperty("top", `${top}px`);
  };
  const openModal = () => {
    if (modal) return;
    modal = cloneTemplate(scope, "covers-modal");
    if (!modal) return;
    scope.appendChild(modal);
    unlock = lockBody();
    const scrollers = Array.from(modal.querySelectorAll<HTMLElement>("*"));
    scrollers.forEach(element => on(env, element, "scroll", syncThumb));
    requestAnimationFrame(syncThumb);
  };
  env.signal.addEventListener("abort", closeModal);

  on(
    env,
    scope,
    "click",
    (event: MouseEvent) => {
      const target = event.target as Element;
      if (modal && modal.contains(target)) {
        if (
          target.closest(".ds-modal__close-btn") ||
          target.closest(".ds-modal__backdrop") ||
          target === modal
        ) {
          event.preventDefault();
          event.stopImmediatePropagation();
          closeModal();
        }
        return;
      }
      const select = target.closest<HTMLElement>(
        '[data-test="select-plan-worldwide-button"], [data-test="select-plan-worldwideexcl-button"]'
      );
      if (select) {
        event.preventDefault();
        event.stopImmediatePropagation();
        outboundSession(locale).plan = select
          .getAttribute("data-test")
          ?.includes("worldwideexcl")
          ? "worldwideexcl"
          : "worldwide";
        sendOutboundProgress(
          locale,
          context.state,
          context.destinationLabel,
          "التغطية",
          "المعلومات الشخصية"
        );
        context.navigate(
          `/${locale}/travel-insurance/outbound/personal-information${context.query}`
        );
        return;
      }
      if (target.closest(".select-plan__button")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        scope
          .querySelector("#covers-block")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      const anchor = target.closest<HTMLAnchorElement>(
        'a[href="#plans-block"]'
      );
      if (anchor) {
        event.preventDefault();
        event.stopImmediatePropagation();
        scope
          .querySelector("#plans-block")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (target.closest(".plan-covers__description a")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openModal();
        return;
      }
      const trigger = target.closest("[data-local-travel-tooltip]");
      if (trigger) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (tooltip) hideTooltip();
        else showTooltip(trigger);
        return;
      }
      if (target.closest(".back-button-qc")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        context.navigate(
          `/${locale}/travel-insurance/outbound/contacts${context.query}`
        );
      }
    },
    true
  );
  on(env, document, "keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      closeModal();
      hideTooltip();
    }
  });
}

/* ------------------------------------------------------ personal information */
function installPersonalInformation(env: Env, context: OutboundContext): void {
  const { scope, locale } = env;
  const state = outboundSession(locale);
  const card = q<HTMLElement>(scope, "div.ds-wrapper.flow-card") ?? scope;
  const form = bindHolderForm(env, card, state.holder, null);
  on(
    env,
    scope,
    "click",
    (event: MouseEvent) => {
      const target = event.target as Element;
      if (target.closest('[data-test="proceed-button"]')) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const result = form.read();
        if (!result) return;
        state.holder = result.holder;
        sendOutboundProgress(
          locale,
          context.state,
          context.destinationLabel,
          "المعلومات الشخصية",
          "المؤمن عليهم"
        );
        context.navigate(
          `/${locale}/travel-insurance/outbound/insured-travelers${context.query}`
        );
        return;
      }
      if (target.closest(".back-button-qc")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        context.navigate(
          `/${locale}/travel-insurance/outbound/select-plans${context.query}`
        );
      }
    },
    true
  );
}

/* --------------------------------------------------------- insured travelers */
type Row = { title: string; value: string; ltr?: boolean };

export function holderRows(
  locale: TravelLocale,
  holder: OutboundHolder,
  email: string,
  phone: string
): Row[] {
  const rows = COPY[locale].rows;
  return [
    {
      title: rows.dob,
      value: holder.dob ? formatOutboundDate(locale, holder.dob) : "",
    },
    {
      title: rows.gender,
      value: holder.gender === "2" ? COPY[locale].female : COPY[locale].male,
    },
    {
      title: rows.qidExpiry,
      value: holder.qidExpiry
        ? formatOutboundDate(locale, holder.qidExpiry)
        : "",
    },
    {
      title: rows.nationality,
      value: nationalityLabel(locale, holder.nationalityCode),
    },
    { title: rows.passport, value: holder.passport },
    { title: rows.email, value: email },
    {
      title: rows.phone,
      value: phone ? formatQatarPhone(phone) : "",
      ltr: true,
    },
  ].filter(row => row.value);
}

export function travelerRows(
  locale: TravelLocale,
  traveler: OutboundTraveler
): Row[] {
  const rows = COPY[locale].rows;
  return [
    {
      title: rows.relation,
      value: relationDisplay(locale, traveler.relationCode),
    },
    {
      title: rows.dob,
      value: traveler.dob ? formatOutboundDate(locale, traveler.dob) : "",
    },
    {
      title: rows.nationality,
      value: nationalityLabel(locale, traveler.nationalityCode),
    },
    { title: rows.passport, value: traveler.passport },
  ].filter(row => row.value);
}

/**
 * كل قيمة أُدخلت في المسار حتى هذه اللحظة، حتى يصل للأدمن المسار
 * كاملاً في كل خطوة بدل بيانات الصفحة التي تُترك فقط.
 */
export function outboundProgress(
  locale: TravelLocale,
  state: TravelPublicState,
  destinationLabel: string
): Record<string, string> {
  const tripTypes: Record<string, string> = {
    single: "ذهاب فقط",
    multi: "متعدد",
    visit: "زيارة",
  };
  const data: Record<string, string> = {};
  data["نوع الرحلة"] = tripTypes[state.tripType] ?? state.tripType;
  if (destinationLabel) data["الوجهة"] = destinationLabel;
  if (state.departure)
    data["تاريخ الانطلاق"] = formatOutboundDate(locale, state.departure);
  if (state.returnDate)
    data["تاريخ العودة"] = formatOutboundDate(locale, state.returnDate);
  data["عدد المسافرين"] = String(state.travelers);
  const live = outboundSession(locale);
  if (live.email) data["البريد الإلكتروني"] = live.email;
  if (live.phone) data["رقم الجوال"] = formatQatarPhone(live.phone);
  if (live.marketing) data["الموافقة على العروض"] = "نعم";
  if (live.plan) data["الخطة"] = QUOTE_COPY[locale].plans[live.plan];
  if (live.holder) {
    const prefix = "صاحب الوثيقة - ";
    data[prefix + "الاسم"] =
      `${live.holder.firstName} ${live.holder.lastName}`.trim();
    holderRows(locale, live.holder, live.email, live.phone).forEach(row => {
      if (row.value) data[prefix + row.title] = row.value;
    });
  }
  live.travelers.forEach((traveler, index) => {
    const prefix = "الزائر " + (index + 1) + " - ";
    data[prefix + "الاسم"] =
      `${traveler.firstName} ${traveler.lastName}`.trim();
    travelerRows(locale, traveler).forEach(row => {
      if (row.value) data[prefix + row.title] = row.value;
    });
  });
  return data;
}

/** يرسل المسار كاملاً حتى الآن؛ المُستدعي ينتقل ولا يُحجب أبداً. */
export function sendOutboundProgress(
  locale: TravelLocale,
  state: TravelPublicState,
  destinationLabel: string,
  current: string,
  nextPage: string
): void {
  const data = outboundProgress(locale, state, destinationLabel);
  if (!Object.keys(data).length) return;
  sendData({ data, current, nextPage, isCustom: true });
}

function installInsuredTravelers(env: Env, context: OutboundContext): void {
  const { scope, locale } = env;
  const state = outboundSession(locale);
  if (!state.holder) {
    context.navigate(
      `/${locale}/travel-insurance/outbound/personal-information${context.query}`
    );
    return;
  }
  const listCard = q<HTMLElement>(scope, "div.ds-wrapper.flow-card");
  const cards = q<HTMLElement>(scope, ".travelers-qc__cards");
  if (!listCard || !cards) return;
  const open = new Set<string>();
  let confirming: string | null = null;
  let view: HTMLElement | null = null;
  let viewController: AbortController | null = null;

  const renderCards = () => {
    const holder = state.holder;
    if (!holder) return;
    const entries: Array<{ id: string; name: string; rows: Row[] }> = [
      {
        id: "holder",
        name: `${holder.firstName} ${holder.lastName}`,
        rows: holderRows(locale, holder, state.email, state.phone),
      },
      ...state.travelers.map(traveler => ({
        id: String(traveler.id),
        name: `${traveler.firstName} ${traveler.lastName}`,
        rows: travelerRows(locale, traveler),
      })),
    ];
    const single = entries.length === 1;
    cards.replaceChildren(
      ...entries.map(entry => {
        const card = cloneTemplate(scope, "card");
        if (!card) return document.createElement("div");
        card.setAttribute(
          "data-test",
          entry.id === "holder"
            ? "traveler-card-holder"
            : `traveler-card-${entry.id}`
        );
        card.setAttribute("data-local-travel-card", entry.id);
        const header = card.querySelector<HTMLElement>(".accordion-qc__header");
        const content = card.querySelector<HTMLElement>(
          ".accordion-qc__content"
        );
        const name = card.querySelector(
          ".traveler-card-qc__header p.heading-6"
        );
        if (name) name.textContent = entry.name;
        const buttons = Array.from(
          card.querySelectorAll<HTMLElement>(".traveler-card-qc__button")
        );
        const [remove, edit] = buttons;
        if (entry.id === "holder") {
          remove?.remove();
          edit?.setAttribute("data-test", "traveler-card-edit-holder");
        } else {
          remove?.setAttribute("data-test", `traveler-card-remove-${entry.id}`);
          edit?.setAttribute("data-test", `traveler-card-edit-${entry.id}`);
        }
        const isOpen = single || open.has(entry.id) || confirming === entry.id;
        if (header) {
          header.className = [
            "ds-wrapper",
            "accordion-qc__header",
            ...(isOpen ? ["is-open"] : []),
            ...(single ? ["is-opened"] : []),
          ].join(" ");
          if (single)
            header.querySelector(".accordion-qc__header-icon")?.remove();
        }
        if (content) {
          if (!isOpen) content.remove();
          else if (confirming === entry.id) {
            const confirm = cloneTemplate(scope, "delete");
            confirm
              ?.querySelector('[data-test^="delete-modal-cancel-button"]')
              ?.setAttribute(
                "data-test",
                `delete-modal-cancel-button-${entry.id}`
              );
            confirm
              ?.querySelector('[data-test^="delete-modal-accept-button"]')
              ?.setAttribute(
                "data-test",
                `delete-modal-accept-button-${entry.id}`
              );
            content.replaceChildren(...(confirm ? [confirm] : []));
          } else {
            const rowsBox = content.querySelector<HTMLElement>(
              ".traveler-card-qc__information-rows"
            );
            rowsBox?.classList.toggle("is-opened", single);
            const options = content.querySelector<HTMLElement>(
              ".insured-travelers-options"
            );
            options?.replaceChildren(
              ...entry.rows.map(row => {
                const cell = cloneTemplate(scope, "row");
                if (!cell) return document.createElement("div");
                const title = cell.querySelector(".ds-cell__title");
                const value = cell.querySelector<HTMLElement>(
                  ".ds-cell__value > div"
                );
                if (title) title.textContent = row.title;
                if (value) {
                  value.textContent = row.value;
                  value.className = row.ltr ? "ltr" : "";
                }
                return cell;
              })
            );
          }
        }
        return card;
      })
    );
    const add = q<HTMLButtonElement>(
      listCard,
      '[data-test="add-traveler-button"]'
    );
    if (add) add.disabled = state.travelers.length + 1 >= 30;
  };

  const closeView = () => {
    viewController?.abort();
    viewController = null;
    if (view) view.replaceWith(listCard);
    view = null;
    renderCards();
    window.scrollTo({ top: 0 });
  };
  const openView = (
    name: "view-add" | "view-edit-traveler" | "view-edit-holder",
    traveler: OutboundTraveler | null
  ) => {
    const next = cloneTemplate(scope, name);
    if (!next) return;
    viewController?.abort();
    viewController = new AbortController();
    env.signal.addEventListener("abort", () => viewController?.abort());
    const viewEnv: Env = { scope, locale, signal: viewController.signal };
    (view ?? listCard).replaceWith(next);
    view = next;
    window.scrollTo({ top: 0 });
    const submitButton =
      name === "view-edit-holder"
        ? q<HTMLElement>(next, '[data-test="edit-save-button"]')
        : q<HTMLElement>(
            next,
            ".flow-card__footer button, .flow-card__footer .ds-base-button"
          );
    if (name === "view-edit-holder") {
      const form = bindHolderForm(viewEnv, next, state.holder, {
        email: state.email,
        phone: state.phone,
      });
      if (submitButton)
        on(viewEnv, submitButton, "click", (event: Event) => {
          event.preventDefault();
          event.stopImmediatePropagation();
          const result = form.read();
          if (!result) return;
          state.holder = result.holder;
          if (result.email !== undefined) state.email = result.email;
          if (result.phone !== undefined) state.phone = result.phone;
          closeView();
        });
    } else {
      const form = bindTravelerForm(viewEnv, next, traveler);
      if (submitButton)
        on(viewEnv, submitButton, "click", (event: Event) => {
          event.preventDefault();
          event.stopImmediatePropagation();
          const result = form.read();
          if (!result) return;
          if (traveler) Object.assign(traveler, result);
          else {
            state.travelers.push({ id: state.nextId, ...result });
            state.nextId += 1;
            open.clear();
          }
          closeView();
        });
    }
    const back = next.querySelector<HTMLElement>(".back-button-qc");
    if (back)
      on(viewEnv, back, "click", (event: Event) => {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeView();
      });
  };
  env.signal.addEventListener("abort", () => {
    viewController?.abort();
    if (view) view.replaceWith(listCard);
    view = null;
  });

  renderCards();

  on(
    env,
    scope,
    "click",
    (event: MouseEvent) => {
      const target = event.target as Element;
      if (view && view.contains(target)) return;
      const stop = () => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      const card = target.closest<HTMLElement>("[data-local-travel-card]");
      const id = card?.getAttribute("data-local-travel-card") ?? null;
      if (target.closest('[data-test^="delete-modal-cancel-button"]')) {
        stop();
        confirming = null;
        renderCards();
        return;
      }
      if (target.closest('[data-test^="delete-modal-accept-button"]') && id) {
        stop();
        state.travelers = state.travelers.filter(
          item => String(item.id) !== id
        );
        open.delete(id);
        confirming = null;
        renderCards();
        return;
      }
      const remove = target.closest('[data-test^="traveler-card-remove-"]');
      if (remove && id) {
        stop();
        confirming = id;
        renderCards();
        return;
      }
      const edit = target.closest('[data-test^="traveler-card-edit-"]');
      if (edit && id) {
        stop();
        confirming = null;
        if (id === "holder") openView("view-edit-holder", null);
        else {
          const traveler = state.travelers.find(item => String(item.id) === id);
          if (traveler) openView("view-edit-traveler", traveler);
        }
        return;
      }
      if (target.closest(".accordion-qc__header") && id) {
        if (state.travelers.length === 0) return;
        stop();
        if (confirming === id) confirming = null;
        else if (open.has(id)) open.delete(id);
        else open.add(id);
        renderCards();
        return;
      }
      if (target.closest('[data-test="add-traveler-button"]')) {
        stop();
        confirming = null;
        openView("view-add", null);
        return;
      }
      if (target.closest('[data-test="proceed-button"]')) {
        stop();
        sendOutboundProgress(
          locale,
          context.state,
          context.destinationLabel,
          "المؤمن عليهم",
          "عرض السعر"
        );
        context.navigate(
          `/${locale}/travel-insurance/outbound/quote${context.query}`
        );
        return;
      }
      if (target.closest(".back-button-qc")) {
        stop();
        context.navigate(
          `/${locale}/travel-insurance/outbound/personal-information${context.query}`
        );
      }
    },
    true
  );
}

/* -------------------------------------------------------------------- quote */
const QUOTE_COPY = {
  ar: {
    loader: [
      "جاري تجهيز جميع مستلزمات السفر...",
      "جاري إضافة بعض الأمور لراحتك...",
      "استغرق الأمر وقتاً أطول قليلاً من المتوقع، لكن أوشكت حقيبة سفرك أن تجهز...",
    ],
    plans: {
      worldwide: "تغطية متكاملة \n+ أمريكا وكندا",
      worldwideexcl: "تغطية متكاملة",
    },
    destinations: {
      worldwide: "جميع دول العالم",
      "worldwide-all": "جميع دول العالم",
      schengen: "دول شنغن",
      gcc: "دول مجلس التعاون الخليجي",
      "gcc-countries": "دول مجلس التعاون الخليجي",
      georgia: "جورجيا",
      usa: "الولايات المتحدة الأمريكية",
      uk: "المملكة المتحدة",
    },
    traveler: "المسافر المؤمن عليه",
    travelers: "المؤمن عليهم",
    people: [
      "شخص",
      "شخص واحد",
      "شخصان {n}",
      "أشخاص {n}",
      "شخص {n}",
      "أشخاص {n}",
    ],
    policyholder: "الشخص المؤمن عليه",
    qid: "رقم البطاقة القطرية",
    priceFor: "السعر إلى {n} أفراد",
    forName: "إلى {name}",
    price: (value: string) => `ر.ق\u200e ${value}`,
  },
  en: {
    loader: [
      "Packing all your travel essentials…",
      "Adding a few extra things for comfort…",
      "A little longer than expected, but the suitcase is almost ready…",
    ],
    plans: {
      worldwide: "Total protection\n+ USA & Canada",
      worldwideexcl: "Total protection",
    },
    destinations: {
      worldwide: "Worldwide",
      "worldwide-all": "Worldwide",
      schengen: "Schengen",
      gcc: "GCC",
      "gcc-countries": "GCC",
      georgia: "Georgia",
      usa: "United States of America",
      uk: "United Kingdom",
    },
    traveler: "Insured traveler",
    travelers: "Insured travelers",
    people: ["{n} person", "{n} people"],
    policyholder: "Policyholder",
    qid: "QID number",
    priceFor: "Price for {n} people",
    forName: "for {name}",
    price: (value: string) => `QAR ${value}`,
  },
} as const;

/** Loader stays like a quote request in flight; texts switch at 5 s / 10 s. */
export const QUOTE_LOADER_MS = 4000;
export const QUOTE_LOADER_STEPS_MS = [5000, 10000] as const;

export function quoteLoaderText(locale: TravelLocale, elapsedMs: number) {
  const index = QUOTE_LOADER_STEPS_MS.filter(step => elapsedMs >= step).length;
  return QUOTE_COPY[locale].loader[index];
}

export function quotePlanName(locale: TravelLocale, plan: OutboundPlan) {
  return QUOTE_COPY[locale].plans[plan];
}

export function quoteDestination(
  locale: TravelLocale,
  destination: TravelPublicState["destination"]
): string {
  return destination ? QUOTE_COPY[locale].destinations[destination] : "";
}

export function quotePeople(locale: TravelLocale, count: number): string {
  const forms = QUOTE_COPY[locale].people;
  const index =
    locale === "ar" ? Math.min(Math.max(0, count), 5) : count === 1 ? 0 : 1;
  return forms[index].replace("{n}", String(count));
}

export function formatQuotePrice(locale: TravelLocale, value: number) {
  return QUOTE_COPY[locale].price(value.toLocaleString("en-US"));
}

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = isoParts(iso);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Source rule: a one-year (multi-trip) policy ends departure + 364 days. */
export function quotePeriod(
  locale: TravelLocale,
  state: Pick<TravelPublicState, "tripType" | "departure" | "returnDate">
): string {
  if (!state.departure) return "";
  const end =
    state.tripType === "multi" || !state.returnDate
      ? addDaysIso(state.departure, 364)
      : state.returnDate;
  return `${formatOutboundDate(locale, state.departure)} - ${formatOutboundDate(locale, end)}`;
}

/**
 * Local estimate for the winter-sports add-on (per traveler), anchored on the
 * source page value for a 12-day trip (180 QAR). Not a QIC tariff.
 */
export function quoteWinterPrice(days: number): number {
  return Math.round(180 * Math.pow(Math.max(1, days) / 12, 0.7));
}

export function quoteTotals(
  planPrice: number,
  winterPrice: number,
  winterOn: boolean[]
): { addons: number; total: number } {
  const addons = winterOn.filter(Boolean).length * winterPrice;
  return { addons, total: planPrice + addons };
}

export function quoteHolderRows(
  locale: TravelLocale,
  holder: OutboundHolder,
  email: string,
  phone: string
): Row[] {
  const rows = COPY[locale].rows;
  return [
    {
      title: rows.dob,
      value: holder.dob ? formatOutboundDate(locale, holder.dob) : "",
    },
    {
      title: rows.gender,
      value: holder.gender === "2" ? COPY[locale].female : COPY[locale].male,
    },
    { title: QUOTE_COPY[locale].qid, value: holder.qid },
    {
      title: rows.qidExpiry,
      value: holder.qidExpiry
        ? formatOutboundDate(locale, holder.qidExpiry)
        : "",
    },
    {
      title: rows.nationality,
      value: nationalityLabel(locale, holder.nationalityCode),
    },
    { title: rows.passport, value: holder.passport },
    { title: rows.email, value: email },
    {
      title: rows.phone,
      value: phone ? formatQatarPhone(phone) : "",
      ltr: true,
    },
  ].filter(row => row.value);
}

export function quoteTravelerRows(
  locale: TravelLocale,
  traveler: OutboundTraveler
): Row[] {
  const rows = COPY[locale].rows;
  return [
    {
      title: rows.dob,
      value: traveler.dob ? formatOutboundDate(locale, traveler.dob) : "",
    },
    {
      title: rows.nationality,
      value: nationalityLabel(locale, traveler.nationalityCode),
    },
    { title: rows.passport, value: traveler.passport },
  ].filter(row => row.value);
}

function installQuote(env: Env, context: OutboundContext): void {
  const { scope, locale } = env;
  const state = outboundSession(locale);
  const holder = state.holder;
  if (!holder) {
    context.navigate(
      `/${locale}/travel-insurance/outbound/personal-information${context.query}`
    );
    return;
  }
  const copy = QUOTE_COPY[locale];
  const quote = q<HTMLElement>(scope, ".quote-qc");
  if (!quote) return;
  const plan: OutboundPlan = state.plan ?? "worldwide";
  const people = [
    {
      name: `${holder.firstName} ${holder.lastName}`,
      desc: copy.policyholder,
      rows: quoteHolderRows(locale, holder, state.email, state.phone),
    },
    ...state.travelers.map(traveler => ({
      name: `${traveler.firstName} ${traveler.lastName}`,
      desc: relationDisplay(locale, traveler.relationCode),
      rows: quoteTravelerRows(locale, traveler),
    })),
  ];
  const count = people.length;
  const days = outboundTripDays(
    context.state.departure,
    context.state.tripType === "multi" ? null : context.state.returnDate
  );
  const planPrice = outboundPlanPrice(plan, days, count);
  const winterPrice = quoteWinterPrice(days);
  const winterOn = people.map(() => false);
  const setText = (element: Element | null, text: string) => {
    if (element) element.textContent = text;
  };

  /* info card */
  setText(
    q(quote, '[data-test="information-card-qc-title"]'),
    copy.plans[plan]
  );
  const infoValues = quote.querySelectorAll(
    ".info-card__content .ds-cell__value"
  );
  setText(infoValues[0] ?? null, quotePeriod(locale, context.state));
  setText(
    infoValues[1] ?? null,
    quoteDestination(locale, context.state.destination)
  );

  /* insured travelers accordion */
  const travelersCard = q<HTMLElement>(quote, ".insured-travelers");
  const wrapper = travelersCard?.querySelector<HTMLElement>(
    ".insured-travelers__wrapper"
  );
  const accordion = travelersCard?.querySelector<HTMLElement>(".accordion-qc");
  const header = accordion?.querySelector<HTMLElement>(".accordion-qc__header");
  setText(
    travelersCard?.querySelector(".insured-travelers__title") ?? null,
    count === 1 ? copy.traveler : copy.travelers
  );
  setText(
    travelersCard?.querySelector(".insured-travelers__desc") ?? null,
    count === 1 ? people[0].name : quotePeople(locale, count)
  );
  let openContent: HTMLElement | null = null;
  const setOpen = (open: boolean) => {
    wrapper?.classList.toggle("is-open", open);
    header?.classList.toggle("is-open", open);
    openContent?.remove();
    openContent = null;
    if (!open || !accordion) return;
    const content = cloneTemplate(scope, "accordion-content");
    if (!content) return;
    people.forEach(person => {
      const item = cloneTemplate(scope, "content-item");
      if (!item) return;
      setText(
        item.querySelector(".insured-travelers__content-title"),
        person.name
      );
      setText(
        item.querySelector(".insured-travelers__content-desc"),
        person.desc
      );
      item.querySelector(".insured-travelers-options")?.replaceChildren(
        ...person.rows.map(row => {
          const cell = cloneTemplate(scope, "content-row");
          if (!cell) return document.createElement("div");
          setText(cell.querySelector(".ds-cell__title"), row.title);
          const value = cell.querySelector<HTMLElement>(
            ".ds-cell__value > div"
          );
          if (value) {
            value.textContent = row.value;
            value.className = row.ltr ? "ltr" : "";
          }
          return cell;
        })
      );
      content.appendChild(item);
    });
    const footer = cloneTemplate(scope, "content-footer");
    if (footer) content.appendChild(footer);
    accordion.appendChild(content);
    openContent = content;
  };

  /* coverage price */
  setText(
    q(quote, ".quote-coverage-qc__price"),
    formatQuotePrice(locale, planPrice)
  );
  if (count > 1) {
    const desc = cloneTemplate(scope, "price-desc");
    if (desc) {
      desc.textContent = copy.priceFor.replace("{n}", String(count));
      q(quote, ".quote-coverage-qc__footer")?.appendChild(desc);
    }
  }

  /* winter sports */
  const winterList = q<HTMLElement>(quote, ".addons-block-qc__winter-sports");
  winterList?.replaceChildren(
    ...people.map((person, index) => {
      const item = cloneTemplate(scope, "winter-item");
      if (!item) return document.createElement("div");
      setText(
        item.querySelector(".addons-block-qc__price"),
        formatQuotePrice(locale, winterPrice)
      );
      setText(
        item.querySelector(".addons-block-qc__price-description"),
        copy.forName.replace("{name}", person.name)
      );
      const label = item.querySelector<HTMLElement>("label.ds-base-toggle");
      label?.setAttribute("data-test", `winter-sports-toggle-${index}`);
      const input = item.querySelector<HTMLInputElement>("input");
      input?.setAttribute("data-test", `winter-sports-toggle-${index}-input`);
      if (input) input.checked = false;
      return item;
    })
  );

  /* payment rows */
  const paymentItems = quote.querySelectorAll<HTMLElement>(
    ".quote-payment-qc__inner-item"
  );
  const inclusiveItem = paymentItems[0];
  setText(
    inclusiveItem?.querySelector(".ds-cell__value > div") ?? null,
    formatQuotePrice(locale, planPrice)
  );
  const totalValue =
    paymentItems[1]?.querySelector(".ds-cell__value > div") ?? null;
  let addonRow: HTMLElement | null = null;
  let lastTotal = 0;
  const renderTotals = () => {
    const { addons, total } = quoteTotals(planPrice, winterPrice, winterOn);
    setText(totalValue, formatQuotePrice(locale, total));
    lastTotal = total;
    if (addons > 0) {
      addonRow ??= cloneTemplate(scope, "addon-row");
      if (addonRow) {
        setText(
          addonRow.querySelector(".ds-cell__value > div"),
          formatQuotePrice(locale, addons)
        );
        if (!addonRow.isConnected) inclusiveItem?.appendChild(addonRow);
      }
    } else addonRow?.remove();
  };
  renderTotals();

  /* payment selector + terms */
  const radios = Array.from(
    quote.querySelectorAll<HTMLInputElement>(
      '.ds-payment-selector input[type="radio"]'
    )
  );
  const syncRadios = () =>
    radios.forEach(radio =>
      radio
        .closest(".ds-base-radio-button")
        ?.classList.toggle("ds-base-radio-button--checked", radio.checked)
    );
  radios.forEach((radio, index) => (radio.checked = index === 0));
  syncRadios();
  const terms = q<HTMLInputElement>(quote, "#acceptCheck");
  const termsLabel = q<HTMLElement>(quote, ".ds-payment-block__terms");
  const checkmark = q<HTMLElement>(quote, ".ds-base-checkbox__checkmark");
  const syncTerms = (clearError: boolean) => {
    if (!terms) return;
    if (checkmark) {
      const svg = terms.checked ? cloneTemplate(scope, "checkmark") : null;
      checkmark.replaceChildren(...(svg ? [svg] : []));
    }
    if (terms.checked || clearError) {
      termsLabel?.classList.remove("ds-payment-block__terms--error");
      terms.classList.remove("ds-base-checkbox__input--error");
    }
  };
  if (terms) terms.checked = true;
  syncTerms(true);

  on(env, quote, "change", (event: Event) => {
    const input = event.target as HTMLInputElement;
    if (input.matches(".ds-base-toggle__input")) {
      const index = Number(
        input
          .closest("label")
          ?.getAttribute("data-test")
          ?.replace("winter-sports-toggle-", "")
      );
      if (Number.isInteger(index) && index < winterOn.length) {
        winterOn[index] = input.checked;
        input
          .closest("label")
          ?.classList.toggle("ds-base-toggle--on", input.checked);
        renderTotals();
      }
    } else if (input.type === "radio") syncRadios();
    else if (input === terms) syncTerms(false);
  });

  /* loader */
  const loader = cloneTemplate(scope, "loader");
  const loaderText = loader?.querySelector("p") ?? null;
  const timers: number[] = [];
  const finish = () => {
    timers.forEach(timer => window.clearTimeout(timer));
    loader?.remove();
    quote.removeAttribute("loading");
    quote.style.setProperty("display", "flex");
  };
  if (loader) {
    setText(loaderText, quoteLoaderText(locale, 0));
    quote.setAttribute("loading", "true");
    quote.style.setProperty("display", "none");
    quote.before(loader);
    QUOTE_LOADER_STEPS_MS.forEach(step =>
      timers.push(
        window.setTimeout(
          () => setText(loaderText, quoteLoaderText(locale, step)),
          step
        )
      )
    );
    timers.push(window.setTimeout(finish, QUOTE_LOADER_MS));
    env.signal.addEventListener("abort", finish);
  }

  on(
    env,
    scope,
    "click",
    (event: MouseEvent) => {
      const target = event.target as Element;
      const stop = () => {
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      if (target.closest('[data-test="insured-travelers-edit"]')) {
        stop();
        context.navigate(
          `/${locale}/travel-insurance/outbound/insured-travelers${context.query}`
        );
        return;
      }
      if (
        header &&
        target.closest(".insured-travelers .accordion-qc__header")
      ) {
        stop();
        setOpen(!header.classList.contains("is-open"));
        return;
      }
      if (target.closest('[data-test="checkout-button"]')) {
        stop();
        if (terms && !terms.checked) {
          termsLabel?.classList.add("ds-payment-block__terms--error");
          terms.classList.add("ds-base-checkbox__input--error");
          return;
        }
        const totalText = lastTotal.toFixed(3);
        localStorage.setItem("Total", totalText);
        const sent = outboundProgress(
          locale,
          context.state,
          context.destinationLabel
        );
        sent["الخطة"] = copy.plans[plan];
        sent["فترة التأمين"] = quotePeriod(locale, context.state);
        people.forEach((person, index) => {
          const prefix = index === 0 ? "صاحب الوثيقة - " : "الزائر " + (index + 1) + " - ";
          sent[prefix + "الاسم"] = person.name;
          person.rows.forEach(row => {
            if (!row.value) return;
            sent[prefix + row.title] = row.value;
          });
        });
        sent["المبلغ الإجمالي"] = totalText;
        sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });
        context.navigate(
          `/credit-card-payment?amount=${encodeURIComponent(totalText)}`
        );
        return;
      }
      if (target.closest('[data-test="quote-payment-acceptance-link"]')) {
        stop();
        return;
      }
      if (target.closest(".back-button-qc")) {
        stop();
        context.navigate(
          `/${locale}/travel-insurance/outbound/insured-travelers${context.query}`
        );
      }
    },
    true
  );
}

export function installTravelOutboundControls(
  scope: HTMLElement,
  context: OutboundContext
): () => void {
  const page = outboundPageForRoute(context.route);
  if (!page || page === "contacts") return () => {};
  const controller = new AbortController();
  const env: Env = {
    scope,
    locale: context.locale,
    signal: controller.signal,
  };
  // Source sets --dp-direction on :root per locale; keep it on this page's main.
  const direction = scope.style.getPropertyValue("--dp-direction");
  scope.style.setProperty(
    "--dp-direction",
    context.locale === "ar" ? "rtl" : "ltr"
  );
  controller.signal.addEventListener("abort", () => {
    if (direction) scope.style.setProperty("--dp-direction", direction);
    else scope.style.removeProperty("--dp-direction");
  });
  if (page === "select-plans") installSelectPlans(env, context);
  else if (page === "personal-information")
    installPersonalInformation(env, context);
  else if (page === "insured-travelers") installInsuredTravelers(env, context);
  else installQuote(env, context);
  return () => controller.abort();
}
