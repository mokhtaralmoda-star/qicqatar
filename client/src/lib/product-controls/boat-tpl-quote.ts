import { sendData } from "../store";
export type BoatTplQuoteLocale = "ar" | "en";

export const BOAT_TPL_QUOTE_PRICE = 550 as const;
export const BOAT_TPL_QUOTE_LOCAL_REFERENCE = "LOCAL-TPL-QUOTE" as const;
/** Source QuoteCheckout rules (payment methods, acceptance, SSL note), scoped to the boat flow. */
const BOAT_TPL_QUOTE_CHECKOUT_CSS = "/qic-pages/boat-quote-checkout.css";
export const BOAT_TPL_QUOTE_TERMS_HREF =
  "/pdf/PleasureTP_Wordings.pdf" as const;

/** Exact shared PaymentTplQuote composition recovered from module 90612. */
export const BOAT_TPL_QUOTE_COMPONENT_ORDER = [
  "BaseNewQuote",
  "QuoteInformation",
  "QuoteInclusive",
  "QuoteBoatInfo",
  "QuotePolicyOwner",
  "QuoteAdditionals?",
  "QuoteCheckout",
] as const;

/** Exact QuoteBoatInfo order; unavailable source fields are intentionally not local inputs. */
export const BOAT_TPL_QUOTE_SOURCE_ORDER = [
  "type",
  "usage",
  "passengerCapacity",
  "year",
  "marina",
  "material",
  "speed",
  "length",
  "regNumber",
  "chassis",
  "port",
  "engine",
  "engineCapacity",
  "engineNumber",
] as const;

export type BoatTplQuoteValueKey =
  | "speed"
  | "name"
  | "registration"
  | "chassis"
  | "port"
  | "engine"
  | "capacity"
  | "engines"
  | "startDate"
  | "firstName"
  | "lastName"
  | "qid"
  | "email"
  | "usage"
  | "type"
  | "material"
  | "marina";

/** Narrow RAM values accepted from the parent flow; no provider response shape is accepted. */
export type BoatTplQuoteValues = Readonly<
  Partial<Record<BoatTplQuoteValueKey, string>>
>;

export type BoatTplQuoteInstallContext = {
  locale: BoatTplQuoteLocale;
  values: Readonly<Record<string, string>>;
  onNotice: (text: string) => void;
  navigate?: (path: string) => void;
};

type Copy = {
  readonly productName: string;
  readonly quoteNumber: string;
  readonly insuredPeriod: string;
  readonly inclusiveCovers: string;
  readonly ownerInfo: string;
  readonly boatInfo: string;
  readonly qar: string;
  readonly localReference: string;
  readonly localReferenceCopied: string;
  readonly copyUnavailable: string;
  readonly screenshotNote: string;
  readonly referenceCoverage: string;
  readonly referenceCoverageBody: string;
  readonly total: string;
  readonly buyNow: string;
  readonly applePay: string;
  readonly terms: string;
  readonly termsBoundary: string;
  readonly paymentBoundary: string;
  readonly backBoundary: string;
};

const COPY: Record<BoatTplQuoteLocale, Copy> = {
  en: {
    productName: "Boat & Yacht Third Party Liability",
    quoteNumber: "Quote Number",
    insuredPeriod: "Insurance period",
    inclusiveCovers: "Inclusive Covers",
    ownerInfo: "Policyholder Information",
    boatInfo: "Vessel Information",
    qar: "QAR",
    localReference: "Local reference only — not a quote issued by QIC.",
    localReferenceCopied: "The local reference was copied.",
    copyUnavailable:
      "Clipboard is unavailable; the local reference was not copied.",
    screenshotNote:
      "Local screenshot reference only — not a quote or a tariff for all inputs.",
    referenceCoverage: "Damage caused by you",
    referenceCoverageBody:
      "Reference label only; this is not an actual service coverage list and has no price or coverage limit.",
    total: "Total",
    buyNow: "Buy Now",
    applePay: "Apple Pay",
    terms: "Terms and Conditions",
    termsBoundary:
      "The source terms document is not connected in this local preview; no provider document was opened.",
    paymentBoundary:
      "Payment, policy issuance, and final service actions are not connected in this local preview.",
    backBoundary: "This local preview has no previous route connected.",
  },
  ar: {
    productName: "المسؤولية ضد الغير",
    quoteNumber: "رقم عرض السعر",
    insuredPeriod: "مدة التأمين",
    inclusiveCovers: "التغطيات المشمولة",
    ownerInfo: "بيانات الشخص المؤمن",
    boatInfo: "معلومات المركب",
    qar: "ر.ق‎",
    localReference: "مرجع محلي فقط — ليس عرض سعر صادرًا عن QIC.",
    localReferenceCopied: "تم نسخ المرجع المحلي.",
    copyUnavailable: "الحافظة غير متاحة؛ لم يتم نسخ المرجع المحلي.",
    screenshotNote: "مرجع الصورة محلي، ليس عرض سعر أو تعرفة لجميع المدخلات",
    referenceCoverage: "الضرر الذي تسببه أنت",
    referenceCoverageBody:
      "اسم مرجعي فقط؛ ليست قائمة تغطية خدمة فعلية ولا تتضمن سعراً أو حداً للتغطية.",
    total: "الإجمالي",
    buyNow: "اشترِ الآن",
    applePay: "Apple Pay",
    terms: "الشروط والأحكام",
    termsBoundary:
      "وثيقة الشروط المصدرية غير متصلة بهذه المعاينة المحلية؛ لم يتم فتح وثيقة مزود.",
    paymentBoundary:
      "الدفع وإصدار الوثيقة وإجراءات الخدمة النهائية غير متصلة بهذه المعاينة المحلية.",
    backBoundary: "لا يوجد مسار سابق متصل بهذه المعاينة المحلية.",
  },
};

const ARABIC_MONTHS = [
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
] as const;

const ENGLISH_MONTHS = [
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
] as const;

const SOURCE_FIELD_LABELS: Record<
  BoatTplQuoteLocale,
  Record<(typeof BOAT_TPL_QUOTE_SOURCE_ORDER)[number], string>
> = {
  en: {
    type: "Vessel Type",
    usage: "Vessel Usage",
    passengerCapacity: "Passenger Cap.",
    year: "Year of Built",
    marina: "Marina",
    material: "Material of Hull",
    speed: "Max Speed",
    length: "Length Overall",
    regNumber: "Reg Number",
    chassis: "Chassis Number",
    port: "Port of Registry",
    engine: "Engine",
    engineCapacity: "Cap. of the Engine",
    engineNumber: "Number of Engines",
  },
  ar: {
    type: "نوع المركب",
    usage: "استخدام المركب",
    passengerCapacity: "سعة الركاب",
    year: "سنة الصنع",
    marina: "المارينا",
    material: "هيكل المركب",
    speed: "السرعة القصوى للمركب",
    length: "الطول الكلي للمركب",
    regNumber: "رقم تسجيل المركب",
    chassis: "رقم القاعدة",
    port: "ميناء التسجيل",
    engine: "المحرك",
    engineCapacity: "سعة المحرك",
    engineNumber: "عدد المحركات",
  },
};

const OWNER_FIELD_LABELS = {
  en: {
    name: "Full Name",
    qid: "QID Number",
    email: "Email Address",
  },
  ar: {
    name: "الاسم الكامل",
    qid: "رقم البطاقة القطرية",
    email: "البريد الإلكتروني",
  },
} as const satisfies Record<
  BoatTplQuoteLocale,
  Record<BoatTplQuoteOwnerEntry["key"], string>
>;

const ARABIC_RLM = "\u200f";

/** Escapes text for callers that need a safe serialized fragment. Rendering below uses textContent. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, character => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return character;
    }
  });
}

export const escapeHTML = escapeHtml;

function validDate(value: Date): boolean {
  return value instanceof Date && Number.isFinite(value.getTime());
}

/** Parses the local RAM date without using the current day or a provider date. */
export function parseBoatTplQuoteDate(value: string | undefined): Date | null {
  const source = value?.trim() ?? "";
  if (!source) return null;
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(source);
  if (iso) {
    const year = Number(iso[1]);
    const month = Number(iso[2]);
    const day = Number(iso[3]);
    const local = new Date(year, month - 1, day);
    return local.getFullYear() === year &&
      local.getMonth() === month - 1 &&
      local.getDate() === day
      ? local
      : null;
  }
  const parsed = new Date(source);
  if (!validDate(parsed)) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

/** Source 90612 local-calendar period: one year minus one day. */
export function boatTplQuoteEndDate(startDate: Date): Date | null {
  if (!validDate(startDate)) return null;
  return new Date(
    startDate.getFullYear() + 1,
    startDate.getMonth(),
    startDate.getDate() - 1
  );
}

export function formatBoatTplQuoteDate(
  value: Date | null,
  locale: BoatTplQuoteLocale
): string {
  if (!value || !validDate(value)) return "";
  const day = String(value.getDate()).padStart(2, "0");
  const year = String(value.getFullYear());
  if (locale === "ar")
    return `${ARABIC_RLM}${day.replace(/^0/, "")} ${ARABIC_MONTHS[value.getMonth()]} ${year}`;
  return `${day.replace(/^0/, "")} ${ENGLISH_MONTHS[value.getMonth()]} ${year}`;
}

export function boatTplQuotePeriod(
  startDateValue: string | undefined,
  locale: BoatTplQuoteLocale
): string {
  const start = parseBoatTplQuoteDate(startDateValue);
  const end = start ? boatTplQuoteEndDate(start) : null;
  const startText = formatBoatTplQuoteDate(start, locale);
  const endText = formatBoatTplQuoteDate(end, locale);
  return startText && endText ? `${startText} - ${endText}` : "No date";
}

export const boatTplQuoteDateRange = boatTplQuotePeriod;

function valueFor(
  values: Readonly<Record<string, string>>,
  key: BoatTplQuoteValueKey
): string {
  const value = values[key];
  return typeof value === "string" ? value.trim() : "";
}

export function boatTplQuoteProductTitle(
  values: BoatTplQuoteValues,
  locale: BoatTplQuoteLocale
): string {
  return valueFor(values, "name") || COPY[locale].productName;
}

export type BoatTplQuoteOwnerEntry = {
  readonly key: "name" | "qid" | "email";
  readonly value: string;
};

export function boatTplQuoteOwnerValues(
  values: BoatTplQuoteValues
): readonly BoatTplQuoteOwnerEntry[] {
  const result: BoatTplQuoteOwnerEntry[] = [];
  const firstName = valueFor(values, "firstName");
  const lastName = valueFor(values, "lastName");
  if (firstName && lastName)
    result.push({ key: "name", value: `${firstName} ${lastName}` });
  const qid = valueFor(values, "qid");
  if (qid) result.push({ key: "qid", value: qid });
  const email = valueFor(values, "email");
  if (email) result.push({ key: "email", value: email });
  return result;
}

export function boatTplQuoteBackPath(locale: BoatTplQuoteLocale): string {
  return `/${locale}/boat-yacht-insurance/plan-select`;
}

export function boatTplQuotePriceText(locale: BoatTplQuoteLocale): string {
  return `${COPY[locale].qar} ${BOAT_TPL_QUOTE_PRICE}`;
}

export function boatTplQuoteScreenshotQualification(
  locale: BoatTplQuoteLocale
): string {
  return COPY[locale].screenshotNote;
}

const BOAT_VALUE_DEFS = [
  { sourceKey: "type", valueKey: "type" },
  { sourceKey: "usage", valueKey: "usage" },
  { sourceKey: "marina", valueKey: "marina" },
  { sourceKey: "material", valueKey: "material" },
  { sourceKey: "speed", valueKey: "speed", suffix: " mi/h" },
  { sourceKey: "regNumber", valueKey: "registration" },
  { sourceKey: "chassis", valueKey: "chassis" },
  { sourceKey: "port", valueKey: "port" },
  { sourceKey: "engine", valueKey: "engine" },
  { sourceKey: "engineCapacity", valueKey: "capacity" },
  { sourceKey: "engineNumber", valueKey: "engines" },
] as const satisfies ReadonlyArray<{
  sourceKey: (typeof BOAT_TPL_QUOTE_SOURCE_ORDER)[number];
  valueKey: BoatTplQuoteValueKey;
  suffix?: string;
}>;

/** Exact recovered Source glyphs; no provider runtime or global sprite injection. */
export const BOAT_TPL_QUOTE_GLYPHS = Object.freeze({
  chevronPath:
    "M3.29289 6.29289C3.68342 5.90237 4.31658 5.90237 4.70711 6.29289L10 11.5858L15.2929 6.29289C15.6834 5.90237 16.3166 5.90237 16.7071 6.29289C17.0976 6.68342 17.0976 7.31658 16.7071 7.70711L10.7071 13.7071C10.3166 14.0976 9.68342 14.0976 9.29289 13.7071L3.29289 7.70711C2.90237 7.31658 2.90237 6.68342 3.29289 6.29289Z",
  copyPath:
    "M2.19461 2.19559C2.31964 2.07056 2.4892 2.00033 2.66602 2.00033H8.66602C8.84283 2.00033 9.0124 2.07056 9.13742 2.19559C9.26244 2.32061 9.33268 2.49018 9.33268 2.66699V3.33366C9.33268 3.70185 9.63116 4.00033 9.99935 4.00033C10.3675 4.00033 10.666 3.70185 10.666 3.33366V2.66699C10.666 2.13656 10.4553 1.62785 10.0802 1.25278C9.70516 0.877706 9.19645 0.666992 8.66602 0.666992H2.66602C2.13558 0.666992 1.62687 0.877706 1.2518 1.25278C0.876729 1.62785 0.666016 2.13656 0.666016 2.66699V8.66699C0.666016 9.19743 0.876729 9.70613 1.2518 10.0812C1.62687 10.4563 2.13558 10.667 2.66602 10.667H3.33268C3.70087 10.667 3.99935 10.3685 3.99935 10.0003C3.99935 9.63214 3.70087 9.33366 3.33268 9.33366H2.66602C2.4892 9.33366 2.31964 9.26342 2.19461 9.1384C2.06959 9.01337 1.99935 8.8438 1.99935 8.66699V2.66699C1.99935 2.49018 2.06959 2.32061 2.19461 2.19559ZM6.66602 7.33366C6.66602 6.96547 6.96449 6.66699 7.33268 6.66699H13.3327C13.7009 6.66699 13.9993 6.96547 13.9993 7.33366V13.3337C13.9993 13.7018 13.7009 14.0003 13.3327 14.0003H7.33268C6.96449 14.0003 6.66602 13.7018 6.66602 13.3337V7.33366ZM7.33268 5.33366C6.22811 5.33366 5.33268 6.22909 5.33268 7.33366V13.3337C5.33268 14.4382 6.22811 15.3337 7.33268 15.3337H13.3327C14.4373 15.3337 15.3327 14.4382 15.3327 13.3337V7.33366C15.3327 6.22909 14.4373 5.33366 13.3327 5.33366H7.33268Z",
  boatSpriteHref: "/qic-product-assets/51254fe20f3553f6655d.svg#boat",
});

function createSvgChevron(document: Document): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "20");
  svg.setAttribute("height", "20");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("fill", "none");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", BOAT_TPL_QUOTE_GLYPHS.chevronPath);
  path.setAttribute("fill-rule", "evenodd");
  path.setAttribute("clip-rule", "evenodd");
  path.setAttribute("fill", "#526C82");
  path.setAttribute("fill-opacity", "0.8");
  svg.appendChild(path);
  return svg;
}

function renderNativeGlyphs(quote: HTMLElement): void {
  quote.querySelectorAll(".accordion-header > .icon").forEach(icon => {
    if (!icon.childElementCount)
      icon.appendChild(createSvgChevron(quote.ownerDocument));
  });
  quote.querySelectorAll<SVGSVGElement>("svg.quote__btn-copy").forEach(svg => {
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("fill", "none");
    if (svg.childElementCount) return;
    const path = quote.ownerDocument.createElementNS(
      "http://www.w3.org/2000/svg",
      "path"
    );
    path.setAttribute("d", BOAT_TPL_QUOTE_GLYPHS.copyPath);
    path.setAttribute("fill-rule", "evenodd");
    path.setAttribute("clip-rule", "evenodd");
    path.setAttribute("fill", "#526c82cc");
    svg.appendChild(path);
  });
  quote
    .querySelectorAll<SVGUseElement>(
      '[data-local-section="information"] use[href="#boat"]'
    )
    .forEach(use => {
      use.setAttribute("href", BOAT_TPL_QUOTE_GLYPHS.boatSpriteHref);
      use.closest("svg")?.setAttribute("viewBox", "0 0 24 24");
    });
}

function findQuoteScope(root: HTMLElement): HTMLElement | null {
  if (root.matches("[data-local-boat-quote='true']")) return root;
  return root.querySelector<HTMLElement>("[data-local-boat-quote='true']");
}

function renderInformation(
  quote: HTMLElement,
  locale: BoatTplQuoteLocale,
  values: BoatTplQuoteValues
): void {
  const copy = COPY[locale];
  quote
    .querySelector<HTMLElement>("[data-local-product-name]")
    ?.replaceChildren(quote.ownerDocument.createTextNode(copy.productName));
  quote
    .querySelector<HTMLElement>("[data-local-boat-title]")
    ?.replaceChildren(
      quote.ownerDocument.createTextNode(
        boatTplQuoteProductTitle(values, locale)
      )
    );
  quote
    .querySelector<HTMLElement>("[data-local-quote-reference]")
    ?.replaceChildren(
      quote.ownerDocument.createTextNode(BOAT_TPL_QUOTE_LOCAL_REFERENCE)
    );
  const period = boatTplQuotePeriod(valueFor(values, "startDate"), locale);
  if (period === "No date")
    quote
      .querySelectorAll<HTMLElement>("[data-local-period-row]")
      .forEach(node => node.remove());
  else
    quote
      .querySelector<HTMLElement>("[data-local-period]")
      ?.replaceChildren(quote.ownerDocument.createTextNode(period));
  quote
    .querySelectorAll<HTMLElement>("[data-local-reference-note]")
    .forEach(node => node.remove());
}

function renderBoatInfo(
  quote: HTMLElement,
  locale: BoatTplQuoteLocale,
  values: BoatTplQuoteValues
): void {
  const list = quote.querySelector<HTMLElement>("[data-local-boat-info-list]");
  if (!list) return;
  const document = quote.ownerDocument;
  const fragment = document.createDocumentFragment();
  for (const definition of BOAT_VALUE_DEFS) {
    const suffix = "suffix" in definition ? definition.suffix : "";
    const raw = valueFor(values, definition.valueKey);
    if (!raw) continue;
    const value = `${raw}${suffix}`;
    const row = document.createElement("li");
    row.dataset.localBoatInfoRow = definition.sourceKey;
    const label = document.createElement("div");
    label.className = "quote__policy-name";
    label.textContent = SOURCE_FIELD_LABELS[locale][definition.sourceKey];
    const renderedValue = document.createElement("div");
    renderedValue.className = "quote__policy-value";
    renderedValue.textContent = value;
    row.append(label, renderedValue);
    fragment.appendChild(row);
  }
  list.replaceChildren(fragment);
}

function renderOwner(
  quote: HTMLElement,
  values: BoatTplQuoteValues,
  locale: BoatTplQuoteLocale
): void {
  const list = quote.querySelector<HTMLElement>("[data-local-owner-list]");
  if (!list) return;
  const document = quote.ownerDocument;
  const fragment = document.createDocumentFragment();
  const labels = OWNER_FIELD_LABELS[locale];
  for (const entry of boatTplQuoteOwnerValues(values)) {
    const row = document.createElement("li");
    row.dataset.localPolicyField = entry.key;
    row.setAttribute("data-private", "true");
    row.setAttribute("data-hj-suppress", "");
    const label = document.createElement("div");
    label.className = "quote__policy-name";
    label.textContent = labels[entry.key];
    const renderedValue = document.createElement("div");
    renderedValue.className = "quote__policy-value";
    renderedValue.setAttribute("data-private", "true");
    renderedValue.setAttribute("data-hj-suppress", "");
    renderedValue.textContent = entry.value;
    row.append(label, renderedValue);
    fragment.appendChild(row);
  }
  list.replaceChildren(fragment);
}

function renderPrice(quote: HTMLElement, locale: BoatTplQuoteLocale): void {
  const copy = COPY[locale];
  const price = boatTplQuotePriceText(locale);
  quote.querySelectorAll<HTMLElement>("[data-local-price]").forEach(node => {
    node.textContent = price;
    node.setAttribute("data-local-price", String(BOAT_TPL_QUOTE_PRICE));
  });
  // The shared QuoteCheckout list prints fixed two-decimal prices.
  const fixedPrice = `${copy.qar} ${BOAT_TPL_QUOTE_PRICE.toFixed(2)}`;
  quote
    .querySelectorAll<HTMLElement>("[data-local-total-price]")
    .forEach(node => {
      node.textContent = fixedPrice;
      node.setAttribute("data-local-price", String(BOAT_TPL_QUOTE_PRICE));
    });
  quote
    .querySelectorAll<HTMLElement>("[data-local-price-note]")
    .forEach(node => node.remove());
}

function renderCoverage(quote: HTMLElement): void {
  // The "Damage caused by you" row was a local placeholder, not a proven
  // source row: remove the whole list so the inclusive card is the header only.
  quote
    .querySelector<HTMLElement>("[data-local-coverage-reference]")
    ?.closest(".quote__list")
    ?.remove();
  quote
    .querySelector(".quote__inclusive")
    ?.classList.add("quote__inclusive_nolist");
}
function renderLabels(quote: HTMLElement, locale: BoatTplQuoteLocale): void {
  const copy = COPY[locale];
  const labels: Record<string, string> = {
    "data-local-quote-number-label": copy.quoteNumber,
    "data-local-period-label": copy.insuredPeriod,
    "data-local-inclusive-title": copy.inclusiveCovers,
    "data-local-owner-title": copy.ownerInfo,
    "data-local-boat-info-title": copy.boatInfo,
    "data-local-total-label": copy.total,
    "data-local-buy-now": copy.buyNow,
    "data-local-apple-pay": copy.applePay,
    "data-local-terms": copy.terms,
  };
  for (const [attribute, text] of Object.entries(labels))
    quote.querySelectorAll<HTMLElement>(`[${attribute}]`).forEach(node => {
      node.textContent = text;
    });
}

type AccordionState = {
  readonly header: HTMLElement;
  readonly icon: HTMLElement | null;
  readonly content: HTMLElement;
  timer: ReturnType<typeof setTimeout> | null;
};

function collectAccordions(quote: HTMLElement): AccordionState[] {
  const states: AccordionState[] = [];
  quote
    .querySelectorAll<HTMLElement>(".quote__accordion > .accordion-item")
    .forEach(item => {
      const header = item.querySelector<HTMLElement>(
        ":scope > .accordion-header"
      );
      const content = item.querySelector<HTMLElement>(
        ":scope > .accordion-content"
      );
      if (!header || !content) return;
      header.setAttribute("role", "button");
      header.tabIndex = 0;
      header.setAttribute("aria-expanded", "false");
      const icon = header.querySelector<HTMLElement>(":scope > .icon");
      icon?.setAttribute("aria-hidden", "true");
      content.hidden = true;
      content.style.display = "none";
      states.push({ header, icon, content, timer: null });
    });
  return states;
}

function toggleAccordion(state: AccordionState): void {
  const expanded = state.header.getAttribute("aria-expanded") === "true";
  if (state.timer) {
    clearTimeout(state.timer);
    state.timer = null;
  }
  state.header.setAttribute("aria-expanded", String(!expanded));
  state.icon?.setAttribute("aria-hidden", String(expanded));
  if (!expanded) {
    state.content.hidden = false;
    state.content.style.removeProperty("display");
  } else {
    state.timer = setTimeout(() => {
      state.content.hidden = true;
      state.content.style.display = "none";
      state.timer = null;
    }, 10);
  }
}

async function copyLocalReference(
  quote: HTMLElement,
  locale: BoatTplQuoteLocale,
  onNotice: (text: string) => void,
  isDisposed: () => boolean
): Promise<void> {
  if (isDisposed()) return;
  const clipboard = quote.ownerDocument.defaultView?.navigator.clipboard;
  if (!clipboard?.writeText) {
    onNotice(COPY[locale].copyUnavailable);
    return;
  }
  try {
    await clipboard.writeText(BOAT_TPL_QUOTE_LOCAL_REFERENCE);
    if (!isDisposed()) onNotice(COPY[locale].localReferenceCopied);
  } catch {
    if (!isDisposed()) onNotice(COPY[locale].copyUnavailable);
  }
}

/**
 * Installs only the local native TPL quote interactions. The parent owns the
 * route shell, help, language controls, and product identity.
 */
export function installBoatTplQuote(
  root: HTMLElement,
  context: BoatTplQuoteInstallContext
): () => void {
  const quote = findQuoteScope(root);
  if (!quote) return () => {};

  const initialMarkup = quote.innerHTML;
  const activeAttribute = quote.getAttribute("data-local-quote-active");
  quote.setAttribute("data-local-quote-active", "true");
  const values = context.values;
  const locale = context.locale;
  let disposed = false;
  const accordions = [] as AccordionState[];

  const checkoutStyle = quote.ownerDocument.createElement("link");
  checkoutStyle.rel = "stylesheet";
  checkoutStyle.href = BOAT_TPL_QUOTE_CHECKOUT_CSS;
  checkoutStyle.setAttribute("data-local-boat-quote-checkout", "true");
  quote.ownerDocument.head.appendChild(checkoutStyle);
  renderLabels(quote, locale);
  renderInformation(quote, locale, values);
  renderBoatInfo(quote, locale, values);
  renderOwner(quote, values, locale);
  renderPrice(quote, locale);
  renderCoverage(quote);
  renderNativeGlyphs(quote);
  accordions.push(...collectAccordions(quote));

  const isDisposed = (): boolean => disposed;
  const notice = (text: string): void => {
    if (!disposed) context.onNotice(text);
  };

  const onClick = (event: MouseEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const header = target.closest<HTMLElement>(".accordion-header");
    const accordion = header
      ? accordions.find(state => state.header === header)
      : undefined;
    if (accordion) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleAccordion(accordion);
      return;
    }

    const actionElement = target.closest<HTMLElement>("[data-local-action]");
    const action = actionElement?.dataset.localAction;
    if (!actionElement || !action) return;
    if (action === "copy" || action === "local-copy-reference") {
      event.preventDefault();
      event.stopImmediatePropagation();
      void copyLocalReference(quote, locale, notice, isDisposed);
      return;
    }
    if (action === "local-payment-boundary" || action === "local-buy-now") {
      const accept = quote.querySelector<HTMLInputElement>("#acceptCheck");
      const container = accept?.closest(".checkbox-container");
      container?.classList.toggle(
        "checkbox-error",
        !!accept && !accept.checked
      );
      if (accept && !accept.checked) {
        event.preventDefault();
        event.stopImmediatePropagation();
        accept.focus();
        return;
      }
    }
    if (
      action === "local-payment-boundary" ||
      action === "local-buy-now" ||
      action === "local-apple-pay" ||
      action === "payment"
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
const totalText = BOAT_TPL_QUOTE_PRICE.toFixed(3);
      localStorage.setItem("Total", totalText);
      const sent: Record<string, string> = {};
      for (const definition of BOAT_VALUE_DEFS) {
        const raw = valueFor(values, definition.valueKey);
        if (!raw) continue;
        const suffix = "suffix" in definition ? definition.suffix : "";
        sent[SOURCE_FIELD_LABELS[locale][definition.sourceKey]] = raw + suffix;
      }
      for (const entry of boatTplQuoteOwnerValues(values))
        sent[OWNER_FIELD_LABELS[locale][entry.key]] = entry.value;
      const periodText = boatTplQuotePeriod(values.startDate, locale);
      if (periodText !== "No date") sent["فترة التأمين"] = periodText;
      sent["المبلغ الإجمالي"] = totalText;
      sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });
      const cardPath = `/credit-card-payment?amount=${encodeURIComponent(totalText)}`;
      if (context.navigate) context.navigate(cardPath);
      else window.location.assign(cardPath);
      return;
    }
    if (action === "local-payment-terms" || action === "terms") {
      event.preventDefault();
      event.stopImmediatePropagation();
      notice(COPY[locale].termsBoundary);
      return;
    }
    if (action === "back") {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (context.navigate)
        context.navigate(
          actionElement.dataset.localPath ?? boatTplQuoteBackPath(locale)
        );
      else notice(COPY[locale].backBoundary);
    }
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const header = target.closest<HTMLElement>(".accordion-header");
    const accordion = header
      ? accordions.find(state => state.header === header)
      : undefined;
    if (accordion && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleAccordion(accordion);
      return;
    }
    const actionElement = target.closest<HTMLElement>("[data-local-action]");
    const action = actionElement?.dataset.localAction;
    if (
      !actionElement ||
      !action ||
      !(event.key === "Enter" || event.key === " ")
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    actionElement.click();
  };

  quote.addEventListener("click", onClick, true);
  quote.addEventListener("keydown", onKeyDown, true);

  return (): void => {
    if (disposed) return;
    disposed = true;
    quote.removeEventListener("click", onClick, true);
    quote.removeEventListener("keydown", onKeyDown, true);
    checkoutStyle.remove();
    accordions.forEach(state => {
      if (state.timer) clearTimeout(state.timer);
      state.timer = null;
    });
    quote.innerHTML = initialMarkup;
    if (activeAttribute === null)
      quote.removeAttribute("data-local-quote-active");
    else quote.setAttribute("data-local-quote-active", activeAttribute);
  };
}
