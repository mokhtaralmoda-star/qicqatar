import type { ProductControlContext as FullContext } from "./types";

type ProductControlContext = Omit<FullContext, "productId">;

/**
 * Local controls for the captured QIC home-insurance property steps:
 * `/{locale}/home-insurance/about-property` and
 * `/{locale}/home-insurance/owner-about-property`.
 *
 * Mirrors the source AboutProperty / AboutOwnerProperty components (role
 * cards, address/cost masks, inline vue-datepicker menu, vuelidate-style
 * required errors and routing). Values live in module RAM only: nothing is
 * written to storage and no request is sent.
 */

type Locale = "ar" | "en";
export type HomePropertyRole = "owner" | "tenant";

type HomePropertyStore = {
  role: HomePropertyRole | null;
  address: string;
  cost: string;
  policyDate: Date | null;
  building: string | null;
};

const store: HomePropertyStore = {
  role: null,
  address: "",
  cost: "",
  policyDate: null,
  building: null,
};

export const HOME_PROPERTY_ROOT_SELECTOR =
  'main[data-product-id="home-flow-property"]';
export const HOME_ABOUT_PROPERTY_ROUTE = "home-insurance/about-property";
export const HOME_OWNER_PROPERTY_ROUTE = "home-insurance/owner-about-property";
export const HOME_TENANT_COVERAGE_ROUTE = "home-insurance/coverage";
export const HOME_TENANT_QUOTE_ROUTE = "home-insurance/quote";

/** Source owner contents thresholds (AboutProperty `t`). */
const CONTENTS_THRESHOLDS = [75e3, 15e4, 25e4, 35e4, 5e5];
/** Source `lE`: tenant contents above this open the over-limit popup. */
export const HOME_TENANT_OVERLIMIT = Number.MAX_SAFE_INTEGER;
const ADDRESS_CHAR = /[\u0600-\u06FFa-zA-Z0-9\s&\-.,']/;
const CALENDAR_WIDTH = 448;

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
const EN_MONTHS_SHORT = EN_MONTHS.map(month => month.slice(0, 3));
const WEEKDAYS: Record<Locale, string[]> = {
  ar: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};

const TEXT = {
  ar: {
    fill: "املأ الخانة",
    role: "للمتابعة، حدد ما إذا كنت مالكاً أو مستأجراً",
    building: "اختر القيمة",
    validUntil: "صالح حتى ",
    overlimitHeader:
      "اطلب معاودة الاتصال لتأمين ممتلكاتك التي تتجاوز قيمتها 500,000 ر.ق",
    overlimitAnnotation:
      "سنتواصل معك قريباً باستخدام المعلومات التي قدمتها لتوضيح بعض النقاط وإتمام عملية شراء التأمين",
    overlimitChange: "تغيير القيمة",
    overlimitCallback: "معاودة الاتصال",
    ownerNotice:
      "معاينة محلية: في الأصل يُرسل طلب معاودة اتصال إلى قطر للتأمين. هنا لم يُرسل أي شيء ولم تُحفظ أي بيانات.",
  },
  en: {
    fill: "Fill in the field",
    role: "Choose your ownership type to continue",
    building: "Choose the value",
    validUntil: "Valid until ",
    overlimitHeader:
      "Request a callback to insure belongings worth over QAR 500,000",
    overlimitAnnotation:
      "We’ll contact you soon using the details you provided to clarify some information and complete your policy purchase",
    overlimitChange: "Change value",
    overlimitCallback: "Call me back",
    ownerNotice:
      "Local preview: the source sends a callback request to QIC here. Nothing was sent and no data was stored.",
  },
} as const;

const MODAL_CLOSE_ICON =
  '<svg data-v-1c6a711f="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M5.29289 5.29289C5.68342 4.90237 6.31658 4.90237 6.70711 5.29289L12 10.5858L17.2929 5.29289C17.6834 4.90237 18.3166 4.90237 18.7071 5.29289C19.0976 5.68342 19.0976 6.31658 18.7071 6.70711L13.4142 12L18.7071 17.2929C19.0976 17.6834 19.0976 18.3166 18.7071 18.7071C18.3166 19.0976 17.6834 19.0976 17.2929 18.7071L12 13.4142L6.70711 18.7071C6.31658 19.0976 5.68342 19.0976 5.29289 18.7071C4.90237 18.3166 4.90237 17.6834 5.29289 17.2929L10.5858 12L5.29289 6.70711C4.90237 6.31658 4.90237 5.68342 5.29289 5.29289Z" fill="#858899"></path></svg>';

/** Source AboutProperty overlimit popup inside ModalQC (hide-controls). */
export function homeOverlimitModalMarkup(locale: Locale): string {
  const text = TEXT[locale];
  const rtl = locale === "ar" ? " ds-modal--rtl rtl" : "";
  const button = (variant: string, label: string, action: string) =>
    `<button data-v-3b2692f3="" data-v-f904b6b5="" type="button" class="ds-base-button ds-base-button--large ds-base-button--${variant} text-medium" style="width: 100%;" data-local-home-overlimit="${action}"><!----><div data-v-3b2692f3="" class="ds-base-button__content"><!----><!----><span data-v-3b2692f3="" class="ds-base-button__content-inner">${label}</span><!----></div></button>`;
  return (
    `<div data-v-1c6a711f="" class="ds-modal ds-modal--center${rtl}" data-local-home-overlimit-modal="" role="dialog" aria-modal="true" aria-labelledby="home-overlimit-title">` +
    `<div data-v-1c6a711f="" class="ds-modal__backdrop" data-local-home-overlimit="close"></div>` +
    `<div data-v-1c6a711f="" class="ds-modal__inner" data-local-home-overlimit-inner=""><div data-v-1c6a711f="" class="ds-modal__root"><!----><!---->` +
    `<div data-v-1c6a711f="" class="ds-modal__content"><div data-v-f904b6b5="" class="modal-request"><div data-v-f904b6b5="" class="modal-request__text"><h4 data-v-f904b6b5="" class="heading-4" id="home-overlimit-title">${text.overlimitHeader}</h4><span data-v-f904b6b5="" class="text-medium">${text.overlimitAnnotation}</span></div>` +
    `<div data-v-f904b6b5="" class="modal-request__actions">${button("secondary", text.overlimitChange, "close")}${button("primary", text.overlimitCallback, "callback")}</div></div></div><!---->` +
    `</div><button data-v-1c6a711f="" type="button" class="ds-modal__close-btn" aria-label="${locale === "ar" ? "إغلاق" : "Close"}" data-local-home-overlimit="close">${MODAL_CLOSE_ICON}</button></div></div>`
  );
}

const ALERT_ICON =
  '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" class="ds-alert__icon" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" fill="none"><path d="M12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22ZM12 20C16.4183 20 20 16.4183 20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20ZM11 16C11 15.4477 11.4477 15 12 15C12.5523 15 13 15.4477 13 16C13 16.5523 12.5523 17 12 17C11.4477 17 11 16.5523 11 16ZM11 8C11 7.44772 11.4477 7 12 7C12.5523 7 13 7.44772 13 8V12C13 12.5523 12.5523 13 12 13C11.4477 13 11 12.5523 11 12V8Z" fill="#C11414"></path></svg>';
const CHEVRON_LEFT =
  '<svg data-v-811abe13="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M15.7071 5.29289C16.0976 5.68342 16.0976 6.31658 15.7071 6.70711L10.4142 12L15.7071 17.2929C16.0976 17.6834 16.0976 18.3166 15.7071 18.7071C15.3166 19.0976 14.6834 19.0976 14.2929 18.7071L8.29289 12.7071C7.90237 12.3166 7.90237 11.6834 8.29289 11.2929L14.2929 5.29289C14.6834 4.90237 15.3166 4.90237 15.7071 5.29289Z" fill="#1C1C1C"></path></svg>';
const CHEVRON_RIGHT =
  '<svg data-v-811abe13="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M8.2929 5.29289C8.68342 4.90237 9.31658 4.90237 9.70711 5.29289L15.7071 11.2929C16.0976 11.6834 16.0976 12.3166 15.7071 12.7071L9.70711 18.7071C9.31658 19.0976 8.68342 19.0976 8.29289 18.7071C7.90237 18.3166 7.90237 17.6834 8.29289 17.2929L13.5858 12L8.2929 6.70711C7.90237 6.31658 7.90237 5.68342 8.2929 5.29289Z" fill="#1C1C1C"></path></svg>';

/* ------------------------------------------------------------------ */
/* Pure helpers (exported for tests)                                   */
/* ------------------------------------------------------------------ */

/** Source address mask: keep only allowed characters, then max length. */
export function sanitizeHomeAddress(value: string, maxLength?: number): string {
  const kept = Array.from(value)
    .filter(char => ADDRESS_CHAR.test(char))
    .join("");
  return maxLength ? kept.slice(0, maxLength) : kept;
}

/** Source cost mask: digits only with thousands commas. */
export function formatHomeCost(value: string): string {
  return value.replace(/\D/g, "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function homeCostNumber(value: string): number {
  return Number(value.replace(/\D/g, "") || 0);
}

/** Source `se(U)`: owner contents bucket 1..6. */
export function homeContentsBucket(value: number): number {
  const index = CONTENTS_THRESHOLDS.findIndex(limit => value <= limit);
  return index === -1 ? 6 : index + 1;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
function pad(value: number): string {
  return String(value).padStart(2, "0");
}
function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Source `Ii`: AR "\u200Fd MMMM yyyy", EN "d MMM yyyy". */
export function formatHomePolicyDate(date: Date, locale: Locale): string {
  if (locale === "ar")
    return `\u200F${date.getDate()} ${AR_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  return `${date.getDate()} ${EN_MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

/** Source valid-until: start + 364 days. */
export function homeValidUntil(start: Date): Date {
  return addDays(start, 364);
}

export function homeValidUntilText(start: Date, locale: Locale): string {
  return (
    TEXT[locale].validUntil +
    formatHomePolicyDate(homeValidUntil(start), locale)
  );
}

export function homePolicyBounds(today = new Date()): { min: Date; max: Date } {
  const min = startOfDay(today);
  return { min, max: addDays(min, 29) };
}

type CalendarCellState = "offset" | "past" | "selected" | "allowed" | "beyond";

export function homeCalendarCells(
  cursor: Date,
  selected: Date,
  today: Date
): Array<{ date: Date; state: CalendarCellState }> {
  const { min, max } = homePolicyBounds(today);
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(start, index);
    let state: CalendarCellState;
    if (date.getMonth() !== cursor.getMonth()) state = "offset";
    else if (date < min) state = "past";
    else if (date > max) state = "beyond";
    else if (sameDay(date, selected)) state = "selected";
    else state = "allowed";
    return { date, state };
  });
}

function cellHtml(date: Date, state: CalendarCellState, min: Date): string {
  const id = `dp-${isoDate(date)}`;
  if (state === "offset")
    return `<div id="${id}" role="gridcell" class="dp__calendar_item" data-test-id="${id}"><div class="dp__cell_inner"><!----><!----><!----><!----></div></div>`;
  const future = date > min ? " dp--future" : "";
  let attrs = "";
  let inner = "dp__cell_inner";
  if (state === "past") {
    attrs = ' aria-disabled="true"';
    inner += " dp__cell_disabled dp--past";
  } else if (state === "beyond") {
    attrs = ' aria-disabled="true"';
    inner += " dp__cell_disabled dp--future";
  } else if (state === "selected") {
    attrs = ' aria-pressed="true"';
    inner += ` dp__pointer${future} dp__active_date`;
  } else {
    inner += ` dp__pointer${future} dp__date_hover`;
  }
  return `<div id="${id}" role="gridcell" class="dp__calendar_item"${attrs} tabindex="0" data-test-id="${id}" data-local-home-date="${isoDate(date)}"><div class="${inner}"><span data-v-811abe13="" class="ds-base-calendar-menu-day text-regular">${date.getDate()}</span><!----><!----><!----></div></div>`;
}

function navButton(kind: "prev" | "next", disabled: boolean): string {
  const label = kind === "prev" ? "Previous month" : "Next month";
  const icon = kind === "prev" ? CHEVRON_LEFT : CHEVRON_RIGHT;
  return `<button type="button" data-dp-element="action-${kind}" class="dp__btn dp--arrow-btn-nav" tabindex="0" aria-label="${label}"${disabled ? ' aria-disabled="true"' : ""}><span class="dp__inner_nav${disabled ? " dp__inner_nav_disabled" : ""}">${icon}<!----></span></button>`;
}

export function homeCalendarMenuHtml(options: {
  locale: Locale;
  cursor: Date;
  selected: Date;
  today: Date;
  top: number;
  left: number;
}): string {
  const { locale, cursor, selected, today, top, left } = options;
  const { min, max } = homePolicyBounds(today);
  const month = (locale === "ar" ? AR_MONTHS : EN_MONTHS)[cursor.getMonth()];
  const year = cursor.getFullYear();
  const prevDisabled =
    cursor.getFullYear() * 12 + cursor.getMonth() <=
    min.getFullYear() * 12 + min.getMonth();
  const nextDisabled =
    cursor.getFullYear() * 12 + cursor.getMonth() >=
    max.getFullYear() * 12 + max.getMonth();
  const cells = homeCalendarCells(cursor, selected, today);
  const rows = Array.from({ length: 6 }, (_, row) => {
    const items = cells
      .slice(row * 7, row * 7 + 7)
      .map(cell => cellHtml(cell.date, cell.state, min))
      .join("");
    return `<div class="dp__calendar_row" role="row"><!---->${items}</div>`;
  }).join("");
  const header = WEEKDAYS[locale]
    .map(
      day =>
        `<div class="dp__calendar_header_item" role="gridcell" data-test-id="calendar-header"><!---->${day}</div>`
    )
    .join("");
  const rtl = locale === "ar" ? " ds-base-calendar--rtl" : "";
  return (
    `<div class="dp__outer_menu_wrap dp--menu-wrapper" style="top: ${top}px; left: ${left}px; --calendar-width: ${CALENDAR_WIDTH}px;" data-local-home-calendar="">` +
    `<div tabindex="0" role="dialog" class="dp__menu dp__menu_index ds-base-calendar-menu  ds-base-calendar-menu-disable-month-year-select${rtl} dp__theme_light" style="--dp-arrow-left: 50%;">` +
    `<!----><!----><div class="dp__arrow_top"></div><div class="" style="--dp-menu-width: 398px;"><!----><!----><div class="dp__instance_calendar" role="document"><div class="dp__menu_inner"><div class="">` +
    `<div class="dp--header-wrap"><!----><div class="dp__month_year_wrap">${navButton("prev", prevDisabled)}<div class="dp__month_year_wrap">` +
    `<button type="button" data-dp-element="overlay-month" class="dp__btn dp__month_year_select" aria-label="${month}-Open months overlay" data-test-id="month-toggle-overlay-0"><!---->${month}</button><!---->` +
    `<button type="button" data-dp-element="overlay-year" class="dp__btn dp__month_year_select" aria-label="${year}-Open years overlay" data-test-id="year-toggle-overlay-0"><!---->${year}</button><!---->` +
    `</div><!---->${navButton("next", nextDisabled)}</div></div>` +
    `<div class="dp__calendar"><div class="" role="grid"><div class="dp__calendar_header" role="row"><!---->${header}</div><div class="dp__calendar_header_separator"></div><div class="dp__calendar" role="rowgroup">${rows}</div></div></div>` +
    `</div></div></div><!----></div><!---->` +
    `<div class="dp__action_extra"><div data-v-811abe13="" class="ds-base-calendar__action-extra"><div data-v-f904b6b5="" class="info-block__date-footer">${homeValidUntilText(selected, locale)}</div></div></div>` +
    `</div><!----></div>`
  );
}

/** Test/reset hook for the RAM-only store. */
export function resetHomePropertyStore(): void {
  store.role = null;
  store.address = "";
  store.cost = "";
  store.policyDate = null;
  store.building = null;
}
export function homePropertyStoreSnapshot(): Readonly<HomePropertyStore> {
  return { ...store };
}

/* ------------------------------------------------------------------ */
/* DOM helpers                                                         */
/* ------------------------------------------------------------------ */

function parseFragment(doc: Document, html: string): Element {
  const template = doc.createElement("template");
  template.innerHTML = html;
  return template.content.firstElementChild as Element;
}

/** Insert `node` after `anchor`, replacing the Vue placeholder comment. */
function placeAfter(anchor: Element, node: Element): void {
  const next = anchor.nextSibling;
  if (next && next.nodeType === 8) {
    next.parentNode?.replaceChild(node, next);
    return;
  }
  anchor.after(node);
}
function removeAndRestoreComment(node: Element | null): void {
  if (!node || !node.parentNode) return;
  const comment = node.ownerDocument.createComment("");
  node.parentNode.replaceChild(comment, node);
}

function setInputError(input: HTMLInputElement, message: string | null): void {
  const container = input.closest<HTMLElement>(".ds-base-input");
  const wrapper = container?.querySelector<HTMLElement>(
    ".ds-base-input__wrapper"
  );
  if (!container || !wrapper) return;
  const label = wrapper.querySelector(".ds-base-input__label");
  wrapper.classList.toggle("ds-base-input__wrapper--error", !!message);
  label?.classList.toggle("ds-base-input__label--error", !!message);
  const existing = Array.from(container.children).find(child =>
    child.classList.contains("ds-errors-list")
  );
  if (!message) {
    removeAndRestoreComment(existing ?? null);
    return;
  }
  if (existing) return;
  const list = parseFragment(
    container.ownerDocument,
    `<ul data-v-46e12a33="" data-v-567f602b="" class="ds-errors-list text-small-regular"><li data-v-46e12a33="" class="ds-errors-list__item" data-test="ErrorsListItem">${message}</li></ul>`
  );
  placeAfter(wrapper, list);
}

function setAlert(
  anchor: Element | null,
  scope: string,
  message: string | null
): void {
  if (!anchor) return;
  const next = anchor.nextElementSibling;
  const existing =
    next && next.classList.contains("ds-alert") && anchor.nextSibling === next
      ? next
      : null;
  if (!message) {
    removeAndRestoreComment(existing);
    return;
  }
  if (existing) return;
  const alert = parseFragment(
    anchor.ownerDocument,
    `<div ${scope}="" class="ds-alert ds-alert--horizontal ds-alert--error">${ALERT_ICON}<div class="ds-alert__content"><div class="ds-alert__text"><!----><span class="ds-alert__text-subtitle text-small-medium">${message}</span></div><!----></div><!----></div>`
  );
  placeAfter(anchor, alert);
}

function syncRadioCards(
  labels: HTMLLabelElement[],
  value: string | null
): void {
  labels.forEach(label => {
    const input = label.querySelector<HTMLInputElement>("input");
    const checked = !!input && value !== null && input.value === value;
    if (input) {
      input.checked = checked;
      if (checked) input.setAttribute("checked", "");
      else input.removeAttribute("checked");
    }
    label.classList.toggle("ds-base-radio-button--checked", checked);
  });
}

type Cleanup = () => void;

function installFocusClasses(
  root: HTMLElement,
  inputs: HTMLInputElement[]
): Cleanup {
  const cleanups: Cleanup[] = [];
  inputs.forEach(input => {
    const wrapper = input.closest<HTMLElement>(".ds-base-input__wrapper");
    const container = input.closest<HTMLElement>(".ds-base-input");
    if (!wrapper || !container) return;
    const onFocus = () => {
      wrapper.classList.add("ds-base-input__wrapper--focus");
      input.classList.add("ds-base-input__field--focus");
    };
    const onBlur = () => {
      wrapper.classList.remove("ds-base-input__wrapper--focus");
      input.classList.remove("ds-base-input__field--focus");
    };
    const onContainerClick = (event: MouseEvent) => {
      if (event.target !== input) input.focus();
    };
    input.addEventListener("focus", onFocus);
    input.addEventListener("blur", onBlur);
    container.addEventListener("click", onContainerClick);
    cleanups.push(() => {
      input.removeEventListener("focus", onFocus);
      input.removeEventListener("blur", onBlur);
      container.removeEventListener("click", onContainerClick);
      onBlur();
    });
  });
  void root;
  return () => cleanups.forEach(cleanup => cleanup());
}

/* ------------------------------------------------------------------ */
/* AboutProperty                                                       */
/* ------------------------------------------------------------------ */

function installAboutProperty(
  main: HTMLElement,
  context: ProductControlContext
): Cleanup {
  const locale = context.locale;
  const text = TEXT[locale];
  const doc = main.ownerDocument;
  const property = main.querySelector<HTMLElement>(".property");
  const list = property?.querySelector<HTMLElement>(".property__list") ?? null;
  const roleLabels = Array.from(
    main.querySelectorAll<HTMLLabelElement>(
      ".property__list label.ds-base-radio-button"
    )
  );
  const address = main.querySelector<HTMLInputElement>(
    'input[data-test="address-input"]'
  );
  const cost = main.querySelector<HTMLInputElement>(
    'input[data-test="cost-input"]'
  );
  const calendar = main.querySelector<HTMLElement>(
    '.ds-base-calendar[data-test="policy-date-input"]'
  );
  const dpMain = calendar?.querySelector<HTMLElement>(".dp__main") ?? null;
  const dateInput =
    calendar?.querySelector<HTMLInputElement>("input.ds-base-input__field") ??
    null;
  const dateWrapper =
    dateInput?.closest<HTMLElement>(".ds-base-input__wrapper") ?? null;
  const menuHost =
    dpMain && dpMain.children.length > 1
      ? (dpMain.children[1] as HTMLElement)
      : null;
  const annotation =
    calendar
      ?.closest(".form-el")
      ?.querySelector<HTMLElement>("p.form-el__annotation") ?? null;
  const continueButton = main.querySelector<HTMLButtonElement>(
    ".bottom-btns button.ds-base-button--primary"
  );
  if (!address || !cost || !dateInput || !continueButton) return () => {};

  const today = startOfDay(new Date());
  const bounds = homePolicyBounds(today);
  if (
    !store.policyDate ||
    store.policyDate < bounds.min ||
    store.policyDate > bounds.max
  )
    store.policyDate = bounds.min;

  let touched = false;
  let open = false;
  let cursor = new Date(
    store.policyDate.getFullYear(),
    store.policyDate.getMonth(),
    1
  );
  const originalMenuHost = menuHost?.innerHTML ?? "";
  const originalDateValue = dateInput.value;
  const originalAnnotation = annotation?.textContent ?? "";

  address.disabled = false;
  cost.disabled = false;
  dateInput.disabled = false;
  address.value = store.address;
  cost.value = store.cost;
  syncRadioCards(roleLabels, store.role);

  const renderDate = () => {
    const date = store.policyDate as Date;
    const formatted = formatHomePolicyDate(date, locale);
    dateInput.value = formatted;
    dateInput.setAttribute("value", formatted);
    if (annotation) annotation.textContent = homeValidUntilText(date, locale);
  };
  renderDate();

  const renderErrors = () => {
    if (!touched) return;
    const roleMissing = !store.role;
    roleLabels.forEach(label =>
      label.classList.toggle("ds-base-radio-button--error", roleMissing)
    );
    setAlert(list, "data-v-6a675654", roleMissing ? text.role : null);
    setInputError(address, store.address ? null : text.fill);
    setInputError(cost, store.cost ? null : text.fill);
  };

  const menuPosition = () => {
    const inputBox = dpMain?.querySelector<HTMLElement>(".ds-base-input");
    const height = inputBox?.offsetHeight || 56;
    const width = dpMain?.offsetWidth || 220;
    return {
      top: height + 10,
      left: Math.round((width - CALENDAR_WIDTH) / 2),
    };
  };
  const renderMenu = () => {
    if (!menuHost) return;
    const { top, left } = menuPosition();
    menuHost.innerHTML = homeCalendarMenuHtml({
      locale,
      cursor,
      selected: store.policyDate as Date,
      today,
      top,
      left,
    });
  };
  const setOpen = (next: boolean) => {
    if (!menuHost) return;
    open = next;
    dateWrapper?.classList.toggle("ds-base-input__wrapper--focus", next);
    dateInput.classList.toggle("ds-base-input__field--placeholder", next);
    dateInput.classList.toggle("ds-base-input__field--focus", next);
    if (next) {
      cursor = new Date(
        (store.policyDate as Date).getFullYear(),
        (store.policyDate as Date).getMonth(),
        1
      );
      renderMenu();
    } else {
      menuHost.innerHTML = originalMenuHost;
    }
  };

  const onRoleChange = (event: Event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (!roleLabels.some(label => label.contains(input))) return;
    store.role = input.value === "tenant" ? "tenant" : "owner";
    syncRadioCards(roleLabels, store.role);
    renderErrors();
  };
  const onAddressInput = () => {
    const clean = sanitizeHomeAddress(address.value, 190);
    if (clean !== address.value) address.value = clean;
    store.address = clean;
    renderErrors();
  };
  const onCostInput = () => {
    const formatted = formatHomeCost(cost.value);
    if (formatted !== cost.value) {
      cost.value = formatted;
      cost.setSelectionRange(formatted.length, formatted.length);
    }
    store.cost = formatted;
    renderErrors();
  };

  const onCalendarClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !calendar) return;
    const menu = target.closest("[data-local-home-calendar]");
    if (menu) {
      event.preventDefault();
      const nav = target.closest<HTMLButtonElement>(
        'button[data-dp-element^="action-"]'
      );
      if (nav) {
        if (nav.getAttribute("aria-disabled") === "true") return;
        const step = nav.dataset.dpElement === "action-next" ? 1 : -1;
        cursor = new Date(cursor.getFullYear(), cursor.getMonth() + step, 1);
        renderMenu();
        return;
      }
      const cell = target.closest<HTMLElement>("[data-local-home-date]");
      if (cell && cell.getAttribute("aria-disabled") !== "true") {
        const [y, m, d] = (cell.dataset.localHomeDate ?? "")
          .split("-")
          .map(Number);
        store.policyDate = new Date(y, m - 1, d);
        renderDate();
        setOpen(false);
      }
      return;
    }
    if (target.closest(".ds-base-input")) setOpen(!open);
  };
  const onCalendarKey = (event: KeyboardEvent) => {
    if (!open) return;
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target;
    if (target instanceof HTMLElement && target.dataset.localHomeDate) {
      event.preventDefault();
      target.click();
    }
  };
  const onDocumentPointer = (event: PointerEvent) => {
    if (!open || !calendar) return;
    const target = event.target;
    if (target instanceof Node && calendar.contains(target)) return;
    setOpen(false);
  };

  /* Source overlimit popup (ModalQC). Callback sends nothing locally. */
  let overlimit: HTMLElement | null = null;
  const bodyOverflow = doc.body.style.overflow;
  const onOverlimitKey = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    closeOverlimit();
  };
  const onOverlimitClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.matches("[data-local-home-overlimit-inner]")) {
      closeOverlimit();
      return;
    }
    const action = target
      .closest<HTMLElement>("[data-local-home-overlimit]")
      ?.getAttribute("data-local-home-overlimit");
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    closeOverlimit();
    if (action === "callback") context.onNotice(text.ownerNotice);
  };
  function closeOverlimit() {
    if (!overlimit) return;
    overlimit.removeEventListener("click", onOverlimitClick);
    overlimit.remove();
    overlimit = null;
    doc.body.classList.remove("ds-overflow-hidden");
    doc.body.style.overflow = bodyOverflow;
    doc.removeEventListener("keydown", onOverlimitKey, true);
  }
  const openOverlimit = () => {
    closeOverlimit();
    overlimit = parseFragment(
      doc,
      homeOverlimitModalMarkup(locale)
    ) as HTMLElement;
    overlimit.addEventListener("click", onOverlimitClick);
    main.append(overlimit);
    doc.body.classList.add("ds-overflow-hidden");
    doc.body.style.overflow = "hidden";
    doc.addEventListener("keydown", onOverlimitKey, true);
  };
  const onContinue = (event: MouseEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    touched = true;
    renderErrors();
    const invalid =
      !store.role || !store.address || !store.cost || !store.policyDate;
    if (invalid) {
      // Source `j()`: only the radio error selector is valid there.
      requestAnimationFrame(() => {
        main
          .querySelector(".ds-base-radio-button--error")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
      return;
    }
    const value = homeCostNumber(store.cost);
    if (store.role === "tenant") {
      // Source: up to QAR 500,000 the tenant continues to "Your coverage".
      if (value > HOME_TENANT_OVERLIMIT) openOverlimit();
      else context.navigate(`/${locale}/${HOME_TENANT_COVERAGE_ROUTE}`);
      return;
    }
    void homeContentsBucket(value);
    context.navigate(`/${locale}/${HOME_OWNER_PROPERTY_ROUTE}`);
  };

  const cleanupFocus = installFocusClasses(main, [address, cost]);
  main.addEventListener("change", onRoleChange);
  address.addEventListener("input", onAddressInput);
  cost.addEventListener("input", onCostInput);
  calendar?.addEventListener("click", onCalendarClick);
  calendar?.addEventListener("keydown", onCalendarKey);
  doc.addEventListener("pointerdown", onDocumentPointer, true);
  continueButton.addEventListener("click", onContinue);

  return () => {
    main.removeEventListener("change", onRoleChange);
    address.removeEventListener("input", onAddressInput);
    cost.removeEventListener("input", onCostInput);
    calendar?.removeEventListener("click", onCalendarClick);
    calendar?.removeEventListener("keydown", onCalendarKey);
    doc.removeEventListener("pointerdown", onDocumentPointer, true);
    continueButton.removeEventListener("click", onContinue);
    closeOverlimit();
    cleanupFocus();
    setOpen(false);
    if (menuHost) menuHost.innerHTML = originalMenuHost;
    dateInput.value = originalDateValue;
    dateInput.setAttribute("value", originalDateValue);
    if (annotation) annotation.textContent = originalAnnotation;
    roleLabels.forEach(label =>
      label.classList.remove(
        "ds-base-radio-button--error",
        "ds-base-radio-button--checked"
      )
    );
    setAlert(list, "data-v-6a675654", null);
    setInputError(address, null);
    setInputError(cost, null);
  };
}

/* ------------------------------------------------------------------ */
/* AboutOwnerProperty                                                  */
/* ------------------------------------------------------------------ */

function installOwnerProperty(
  main: HTMLElement,
  context: ProductControlContext
): Cleanup {
  const locale = context.locale;
  const text = TEXT[locale];
  const address = main.querySelector<HTMLInputElement>(
    'input[data-test="address-input"]'
  );
  const cards = main.querySelector<HTMLElement>(
    ".building-value .value__cards"
  );
  const labels = Array.from(
    main.querySelectorAll<HTMLLabelElement>(
      ".value__cards label.ds-base-radio-button"
    )
  );
  const continueButton = main.querySelector<HTMLButtonElement>(
    ".bottom-btns button.ds-base-button--primary"
  );
  const back = main.querySelector<HTMLElement>(".base-card__header .back-btn");
  if (!address || !continueButton) return () => {};

  let touched = false;
  address.disabled = false;
  address.value = store.address;
  syncRadioCards(labels, store.building);

  const renderErrors = () => {
    if (!touched) return;
    setInputError(address, store.address ? null : text.fill);
    setAlert(cards, "data-v-c51f9fdd", store.building ? null : text.building);
  };
  const onAddressInput = () => {
    const clean = sanitizeHomeAddress(address.value);
    if (clean !== address.value) address.value = clean;
    store.address = clean;
    renderErrors();
  };
  const onChange = (event: Event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    if (!labels.some(label => label.contains(input))) return;
    store.building = input.value;
    syncRadioCards(labels, store.building);
    renderErrors();
  };
  const onContinue = (event: MouseEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    touched = true;
    renderErrors();
    if (!store.address || !store.building) return;
    // User-requested (2026-11-27): continue to "Your coverage" like the
    // tenant step instead of the source callback (nothing is sent).
    context.navigate(`/${locale}/${HOME_TENANT_COVERAGE_ROUTE}`);
  };
  const onBack = (event: MouseEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    context.navigate(`/${locale}/${HOME_ABOUT_PROPERTY_ROUTE}`);
  };
  const onBackKey = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    context.navigate(`/${locale}/${HOME_ABOUT_PROPERTY_ROUTE}`);
  };

  const cleanupFocus = installFocusClasses(main, [address]);
  address.addEventListener("input", onAddressInput);
  main.addEventListener("change", onChange);
  continueButton.addEventListener("click", onContinue);
  back?.addEventListener("click", onBack);
  back?.addEventListener("keydown", onBackKey);

  return () => {
    address.removeEventListener("input", onAddressInput);
    main.removeEventListener("change", onChange);
    continueButton.removeEventListener("click", onContinue);
    back?.removeEventListener("click", onBack);
    back?.removeEventListener("keydown", onBackKey);
    cleanupFocus();
    labels.forEach(label =>
      label.classList.remove("ds-base-radio-button--checked")
    );
    setInputError(address, null);
    setAlert(cards, "data-v-c51f9fdd", null);
  };
}

/** Install the property-step controls when `root` hosts one of the captures. */
export function installHomePropertyControls(
  root: HTMLElement,
  context: ProductControlContext
): Cleanup {
  const main = root.matches(HOME_PROPERTY_ROOT_SELECTOR)
    ? root
    : root.querySelector<HTMLElement>(HOME_PROPERTY_ROOT_SELECTOR);
  if (!main) return () => {};
  const route = context.route.split(/[?#]/)[0].replace(/^\/+/, "");
  if (route === HOME_OWNER_PROPERTY_ROUTE)
    return installOwnerProperty(main, context);
  if (route === HOME_ABOUT_PROPERTY_ROUTE)
    return installAboutProperty(main, context);
  return () => {};
}
