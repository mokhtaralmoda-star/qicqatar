import { qatarPhoneDigits } from "../../local-phone";
import { BUSINESS_TYPE_OPTIONS } from "../business-options";
import {
  businessDetailsDraft,
  resetBusinessCoverage,
  saveBusinessDetailsDraft,
} from "./details-store";
import { setBusinessLeadMode } from "./cover-store";

/**
 * Local copy of the English-only «Company details» step of the business
 * shield flow (b2b.qic.online/en/bs-inquiry/details). Values stay in RAM; a
 * valid «Continue» never sends the company details anywhere.
 */
export type BusinessDetailsContext = {
  locale: "ar" | "en";
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

type Cleanup = () => void;

export const BUSINESS_DETAILS_TEXT = {
  fill: "Fill in the field",
  choose: "Choose an option",
  invalid: "Invalid format",
} as const;

export const BUSINESS_DETAILS_NOTICE = {
  ar: "معاينة محلية: في الأصل تُرسل تفاصيل الشركة التي تتجاوز رقم أعمالها 20,000,000 ر.ق إلى قطر للتأمين لمعاودة الاتصال. هنا لم يُرسل أي شيء ولم تُحفظ أي بيانات.",
  en: "Local preview: the source sends company details with an annual turnover above QAR 20,000,000 to QIC for a callback. Nothing was sent and no data was stored.",
} as const;

export const BUSINESS_DETAILS_MAX_TURNOVER = 20_000_000;
const TEXT_MASK = /[^\u0600-\u06FFa-zA-Z0-9\s&\-.,']/g;
const EMAIL_RE = /[A-Za-z0-9_\-.]+@[A-Za-z0-9_\-.]+\.[A-Za-z]{2,4}/;
const MONTHS = [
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
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const CHECK_SVG =
  '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M18.2071 7.29289C18.5976 7.68342 18.5976 8.31658 18.2071 8.70711L11.2071 15.7071C10.8166 16.0976 10.1834 16.0976 9.79289 15.7071L5.79289 11.7071C5.40237 11.3166 5.40237 10.6834 5.79289 10.2929C6.18342 9.90237 6.81658 9.90237 7.20711 10.2929L10.5 13.5858L16.7929 7.29289C17.1834 6.90237 17.8166 6.90237 18.2071 7.29289Z" fill="var(--colorIcnSrfAction)"></path></svg>';
export const CHECKBOX_SVG =
  '<svg data-v-5ddfac09="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" width="12" height="12" class="" style="display: inline-block; min-width: 12px; min-height: 12px;"><path fill-rule="evenodd" clip-rule="evenodd" d="M18.2071 7.29289C18.5976 7.68342 18.5976 8.31658 18.2071 8.70711L11.2071 15.7071C10.8166 16.0976 10.1834 16.0976 9.79289 15.7071L5.79289 11.7071C5.40237 11.3166 5.40237 10.6834 5.79289 10.2929C6.18342 9.90237 6.81658 9.90237 7.20711 10.2929L10.5 13.5858L16.7929 7.29289C17.1834 6.90237 17.8166 6.90237 18.2071 7.29289Z" fill="var(--colorIcnCheckboxOnHover)"></path></svg>';
const CHEVRON_LEFT =
  '<svg data-v-58b4563f="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M15.7071 5.29289C16.0976 5.68342 16.0976 6.31658 15.7071 6.70711L10.4142 12L15.7071 17.2929C16.0976 17.6834 16.0976 18.3166 15.7071 18.7071C15.3166 19.0976 14.6834 19.0976 14.2929 18.7071L8.29289 12.7071C7.90237 12.3166 7.90237 11.6834 8.29289 11.2929L14.2929 5.29289C14.6834 4.90237 15.3166 4.90237 15.7071 5.29289Z" fill="#1C1C1C"></path></svg>';
const CHEVRON_RIGHT =
  '<svg data-v-58b4563f="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M8.2929 5.29289C8.68342 4.90237 9.31658 4.90237 9.70711 5.29289L15.7071 11.2929C16.0976 11.6834 16.0976 12.3166 15.7071 12.7071L9.70711 18.7071C9.31658 19.0976 8.68342 19.0976 8.29289 18.7071C7.90237 18.3166 7.90237 17.6834 8.29289 17.2929L13.5858 12L8.2929 6.70711C7.90237 6.31658 7.90237 5.68342 8.2929 5.29289Z" fill="#1C1C1C"></path></svg>';
const CALENDAR_ICON =
  '<svg data-v-58b4563f="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;"><path fill-rule="evenodd" clip-rule="evenodd" d="M8 1C8.55229 1 9 1.44772 9 2V3L15 3V2C15 1.44772 15.4477 1 16 1C16.5523 1 17 1.44772 17 2V3.00163C17.4755 3.00489 17.891 3.01471 18.2518 3.04419C18.8139 3.09012 19.3306 3.18868 19.816 3.43597C20.5686 3.81947 21.1805 4.43139 21.564 5.18404C21.8113 5.66937 21.9099 6.18608 21.9558 6.74817C22 7.28936 22 7.95372 22 8.75868L22 17.2413C22 18.0463 22 18.7106 21.9558 19.2518C21.9099 19.8139 21.8113 20.3306 21.564 20.816C21.1805 21.5686 20.5686 22.1805 19.816 22.564C19.3306 22.8113 18.8139 22.9099 18.2518 22.9558C17.7106 23 17.0463 23 16.2413 23H7.75868C6.95372 23 6.28936 23 5.74817 22.9558C5.18608 22.9099 4.66937 22.8113 4.18404 22.564C3.43139 22.1805 2.81947 21.5686 2.43597 20.816C2.18868 20.3306 2.09012 19.8139 2.04419 19.2518C1.99998 18.7106 1.99999 18.0463 2 17.2413L2 8.7587C1.99999 7.95373 1.99998 7.28937 2.04419 6.74817C2.09012 6.18608 2.18868 5.66937 2.43597 5.18404C2.81947 4.43139 3.43139 3.81947 4.18404 3.43597C4.66937 3.18868 5.18608 3.09012 5.74818 3.04419C6.10898 3.01471 6.52454 3.00489 7 3.00163V2C7 1.44772 7.44772 1 8 1ZM7 5.00176C6.55447 5.00489 6.20463 5.01356 5.91104 5.03755C5.47262 5.07337 5.24842 5.1383 5.09202 5.21799C4.7157 5.40973 4.40973 5.71569 4.21799 6.09202C4.1383 6.24842 4.07337 6.47262 4.03755 6.91104C4.00078 7.36113 4 7.94342 4 8.8V9L20 9V8.8C20 7.94342 19.9992 7.36113 19.9624 6.91104C19.9266 6.47262 19.8617 6.24842 19.782 6.09202C19.5903 5.7157 19.2843 5.40973 18.908 5.21799C18.7516 5.1383 18.5274 5.07337 18.089 5.03755C17.7954 5.01356 17.4455 5.00489 17 5.00176V6C17 6.55228 16.5523 7 16 7C15.4477 7 15 6.55228 15 6V5L9 5V6C9 6.55228 8.55229 7 8 7C7.44772 7 7 6.55228 7 6V5.00176ZM20 11L4 11V17.2C4 18.0566 4.00078 18.6389 4.03755 19.089C4.07337 19.5274 4.1383 19.7516 4.21799 19.908C4.40973 20.2843 4.7157 20.5903 5.09202 20.782C5.24842 20.8617 5.47262 20.9266 5.91104 20.9624C6.36113 20.9992 6.94342 21 7.8 21H16.2C17.0566 21 17.6389 20.9992 18.089 20.9624C18.5274 20.9266 18.7516 20.8617 18.908 20.782C19.2843 20.5903 19.5903 20.2843 19.782 19.908C19.8617 19.7516 19.9266 19.5274 19.9624 19.089C19.9992 18.6389 20 18.0566 20 17.2L20 11Z" fill="var(--colorIcnBtnPrimaryDefault)"></path></svg>';

const pad = (value: number) => String(value).padStart(2, "0");
const isoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const startOfDay = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function parseBusinessIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Source display format: d MMM yyyy (e.g. «10 Dec 2025»). */
export function formatBusinessDate(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}`;
}

/** minDate = today − 100 years, maxDate = today (source datepicker bounds). */
export function businessDateBounds(today = new Date()): {
  min: Date;
  max: Date;
} {
  const max = startOfDay(today);
  return {
    min: new Date(max.getFullYear() - 100, max.getMonth(), max.getDate()),
    max,
  };
}

export function formatBusinessTurnover(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 100);
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatBusinessPhone(digits: string): string {
  const clean = digits.replace(/\D/g, "").slice(0, 8);
  return `+974 ${clean.slice(0, 4)}${clean.length > 4 ? ` ${clean.slice(4)}` : ""}`;
}

export function businessPhoneDigits(raw: string): string {
  const tail = raw.startsWith("+974") ? raw.slice(4) : raw;
  return qatarPhoneDigits(tail.trimStart());
}

export type BusinessDetailsErrors = Partial<
  Record<
    | "companyName"
    | "businessType"
    | "poBox"
    | "officeAddress"
    | "establishment"
    | "turnover"
    | "email"
    | "phone",
    string
  >
>;

export function validateBusinessDetails(values: {
  companyName: string;
  businessType: string;
  poBox: string;
  officeAddress: string;
  establishment: string;
  turnover: string;
  email: string;
  phone: string;
}): BusinessDetailsErrors {
  const t = BUSINESS_DETAILS_TEXT;
  const errors: BusinessDetailsErrors = {};
  if (!values.companyName.trim()) errors.companyName = t.fill;
  if (!values.businessType) errors.businessType = t.choose;
  if (!values.poBox.trim()) errors.poBox = t.fill;
  if (!values.officeAddress.trim()) errors.officeAddress = t.fill;
  if (!values.establishment) errors.establishment = t.fill;
  if (!values.turnover) errors.turnover = t.fill;
  if (!values.email.trim()) errors.email = t.fill;
  else if (!EMAIL_RE.test(values.email)) errors.email = t.invalid;
  if (values.phone.replace(/\D/g, "").length < 8) errors.phone = t.invalid;
  return errors;
}

function q<T extends Element>(root: ParentNode, selector: string): T | null {
  return root.querySelector<T>(selector);
}

export function wrapperOf(field: HTMLElement): HTMLElement | null {
  return field.closest<HTMLElement>(".ds-base-input__wrapper");
}

export function rootOf(field: HTMLElement): HTMLElement | null {
  return field.closest<HTMLElement>(".ds-base-input");
}

export function syncFilled(field: HTMLInputElement): void {
  const filled = field.value.length > 0;
  field.classList.toggle("ds-base-input__field--filled", filled);
  wrapperOf(field)?.classList.toggle("ds-base-input__wrapper--filled", filled);
}

export function clearError(field: HTMLElement): void {
  const root = rootOf(field);
  if (!root) return;
  root
    .querySelectorAll("[data-business-details-error]")
    .forEach(n => n.remove());
  wrapperOf(field)?.classList.remove("ds-base-input__wrapper--error");
  root
    .querySelector(".ds-base-input__label")
    ?.classList.remove("ds-base-input__label--error");
  field.removeAttribute("aria-invalid");
}

export function setError(field: HTMLElement, message: string): void {
  clearError(field);
  const root = rootOf(field);
  if (!root) return;
  wrapperOf(field)?.classList.add("ds-base-input__wrapper--error");
  root
    .querySelector(".ds-base-input__label")
    ?.classList.add("ds-base-input__label--error");
  field.setAttribute("aria-invalid", "true");
  const list = document.createElement("ul");
  list.setAttribute("data-v-71767c25", "");
  list.setAttribute("data-v-22c52241", "");
  list.className = "ds-errors-list text-small-regular";
  list.dataset.businessDetailsError = "true";
  const item = document.createElement("li");
  item.setAttribute("data-v-71767c25", "");
  item.className = "ds-errors-list__item";
  item.dataset.test = "ErrorsListItem";
  item.textContent = message;
  list.append(item);
  root.append(list);
}

function cell(date: Date, kind: string, min: Date, max: Date): string {
  const id = `dp-${isoDate(date)}`;
  const today = startOfDay(new Date());
  if (kind === "offset")
    return `<div id="${id}" role="gridcell" class="dp__calendar_item" data-test-id="${id}"><div class="dp__cell_inner"><!----><!----><!----><!----></div></div>`;
  const rel =
    date < today ? " dp--past" : date > today ? " dp--future" : " dp__today";
  let inner = "dp__cell_inner";
  let attrs = ' tabindex="0"';
  if (date < min || date > max) {
    inner += ` dp__cell_disabled${rel}`;
    attrs += ' aria-disabled="true"';
  } else if (kind === "selected") {
    inner += ` dp__pointer${rel} dp__active_date`;
    attrs += ' aria-selected="true"';
  } else {
    inner += ` dp__pointer${rel} dp__date_hover`;
  }
  return `<div id="${id}" role="gridcell" class="dp__calendar_item"${attrs} data-test-id="${id}" data-local-business-date="${isoDate(date)}"><div class="${inner}"><span data-v-58b4563f="" class="ds-base-calendar-menu-day text-regular">${date.getDate()}</span><!----><!----><!----></div></div>`;
}

type Overlay = "month" | "year" | null;

export function businessCalendarMenuHtml(options: {
  cursor: Date;
  selected: Date | null;
  min: Date;
  max: Date;
  overlay: Overlay;
}): string {
  const { cursor, selected, min, max, overlay } = options;
  const month = MONTHS[cursor.getMonth()];
  const year = cursor.getFullYear();
  const index = year * 12 + cursor.getMonth();
  const prevDisabled = index <= min.getFullYear() * 12 + min.getMonth();
  const nextDisabled = index >= max.getFullYear() * 12 + max.getMonth();
  const first = new Date(year, cursor.getMonth(), 1);
  const start = new Date(year, cursor.getMonth(), 1 - first.getDay());
  const rows = Array.from({ length: 6 }, (_, row) => {
    const items = Array.from({ length: 7 }, (_, col) => {
      const date = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + row * 7 + col
      );
      const kind =
        date.getMonth() !== cursor.getMonth()
          ? "offset"
          : selected && isoDate(date) === isoDate(selected)
            ? "selected"
            : "day";
      return cell(date, kind, min, max);
    }).join("");
    return `<div class="dp__calendar_row" role="row"><!---->${items}</div>`;
  }).join("");
  const header = WEEKDAYS.map(
    day =>
      `<div class="dp__calendar_header_item" role="gridcell" data-test-id="calendar-header"><!---->${day}</div>`
  ).join("");
  const nav = (kind: "prev" | "next", disabled: boolean) =>
    `<button type="button" data-dp-element="action-${kind}" class="dp__btn dp--arrow-btn-nav" tabindex="0" aria-label="${kind === "prev" ? "Previous month" : "Next month"}"${disabled ? ' aria-disabled="true"' : ""}><span class="dp__inner_nav${disabled ? " dp__inner_nav_disabled" : ""}">${kind === "prev" ? CHEVRON_LEFT : CHEVRON_RIGHT}<!----></span></button>`;
  const hidden = overlay ? " dp--hidden-el" : "";
  const monthButton = `<button type="button" data-dp-element="overlay-month" class="dp__btn dp__month_year_select${hidden}" aria-label="${month}-Open months overlay" data-test-id="month-toggle-overlay-0"><!---->${month}</button>`;
  const yearButton = `<button type="button" data-dp-element="overlay-year" class="dp__btn dp__month_year_select${hidden}" aria-label="${year}-Open years overlay" data-test-id="year-toggle-overlay-0"><!---->${year}</button>`;
  const back = `<button type="button" aria-label="Toggle overlay" class="dp__btn dp__button dp__overlay_action dp__button_bottom" tabindex="0">${CALENDAR_ICON} Back to calendar<!----></button>`;
  const chunk = (cells: string[]) =>
    Array.from(
      { length: Math.ceil(cells.length / 3) },
      (_, i) =>
        `<div class="dp__overlay_row dp__flex_row" role="row">${cells.slice(i * 3, i * 3 + 3).join("")}</div>`
    ).join("");
  const overlayCell = (label: string, active: boolean, disabled: boolean) =>
    `<div role="gridcell" class="dp__overlay_col"${active ? ' aria-selected="true"' : ""}${disabled ? ' aria-disabled="true"' : ""} tabindex="0" data-test-id="${label}"><div class="${active ? "dp__overlay_cell_active" : disabled ? "dp__overlay_cell dp__overlay_cell_disabled" : "dp__overlay_cell"} dp__overlay_cell_pad"><!---->${label}</div></div>`;
  let monthPart = monthButton;
  let yearPart = yearButton;
  if (overlay === "year") {
    const years: string[] = [];
    for (let y = min.getFullYear(); y <= max.getFullYear(); y += 1)
      years.push(overlayCell(String(y), y === year, false));
    yearPart = `${yearButton}<div class="dp__overlay dp--overlay-absolute" role="dialog" aria-label="Year picker overlay" tabindex="0" style="height: 286px;"><div class="dp__overlay_container dp__container_block" role="grid" style="--dp-overlay-height: 234px;"><div class="dp__selection_grid_header"></div>${chunk(years)}</div>${back}</div>`;
  } else if (overlay === "month") {
    const months = MONTHS.map((name, i) => {
      const at = year * 12 + i;
      const disabled =
        at < min.getFullYear() * 12 + min.getMonth() ||
        at > max.getFullYear() * 12 + max.getMonth();
      return overlayCell(name, i === cursor.getMonth(), disabled);
    });
    monthPart = `${monthButton}<div class="dp__overlay dp--overlay-absolute" role="dialog" aria-label="Month picker overlay" tabindex="0" style="height: 322px;"><div class="dp__overlay_container dp__container_flex" role="grid" style="--dp-overlay-height: 270px;"><div class="dp__selection_grid_header"></div>${chunk(months)}</div>${back}</div>`;
  }
  return (
    `<div class="dp__outer_menu_wrap dp--menu-wrapper" style="top: 84px; left: -44px; --calendar-width: 448px;" data-local-business-calendar="">` +
    `<div tabindex="0" role="dialog" class="dp__menu dp__menu_index ds-base-calendar-menu dp__theme_light" style="--dp-arrow-left: 50%;">` +
    `<!----><!----><div class="dp__arrow_top"></div><div class="" style="--dp-menu-width: 398px;"><!----><!----><div class="dp__instance_calendar" role="document"><div class="dp__menu_inner"><div class="">` +
    `<div class="dp--header-wrap"><!----><div class="dp__month_year_wrap">${nav("prev", prevDisabled)}<div class="dp__month_year_wrap">${monthPart}<!---->${yearPart}<!----></div><!---->${nav("next", nextDisabled)}</div></div>` +
    `<div class="dp__calendar"><div class="" role="grid"><div class="dp__calendar_header" role="row"><!---->${header}</div><div class="dp__calendar_header_separator"></div><div class="dp__calendar" role="rowgroup">${rows}</div></div></div>` +
    `</div></div></div><!----></div><!----></div><!----></div>`
  );
}

export function businessDropdownHtml(
  selected: string,
  width: number,
  dataTest = "company-details-business-type-select-dropdown"
): string {
  const options = BUSINESS_TYPE_OPTIONS.map((option, i) => {
    const on = option.en === selected;
    return `<div class="ds-dropdown-option text-small-medium${on ? " ds-dropdown-option--selected" : ""} ds-base-dropdown__option ds-base-dropdown__option--divider" data-test="DropdownOptionQC-${i}" data-value="${option.en}" role="option" aria-selected="${on}" tabindex="-1"><span class="ds-dropdown-option__inner"><!----><!----><!----><span class="ds-dropdown-option__label">${option.en}<!----></span><!----><div class="ds-dropdown-option__end"><!----><!----><div class="ds-dropdown-option__after-text">${on ? CHECK_SVG : '<div class="ds-dropdown-option__icon-placeholder"></div>'}</div></div></span></div>`;
  }).join("");
  return `<div class="ds-base-dropdown ds-base-dropdown--with-scroll ds-base-select__dropdown" data-test="${dataTest}" data-local-business-dropdown="" role="listbox" style="--v2f8120d8: 246px; width: ${width}px; position: absolute; z-index: 10000; inset-inline-start: 0px;"><div class="ds-base-dropdown__inner">${options}</div></div>`;
}

export function installBusinessDetails(
  main: HTMLElement,
  context: BusinessDetailsContext
): Cleanup {
  const form = q<HTMLFormElement>(main, "form.company-details__form");
  if (!form) return () => {};
  const byTest = (id: string) =>
    q<HTMLInputElement>(main, `input[data-test="${id}"]`);
  const company = byTest("company-details-company-name-input");
  const type = byTest("company-details-business-type-select-input");
  const poBox = byTest("company-details-po-box-address-input");
  const office = byTest("company-details-office-address-input");
  const date = byTest("InputQC");
  const turnover = byTest("company-details-annual-turnover-input");
  const email = byTest("company-details-email-input-input");
  const phone = byTest("company-details-phone-input-input");
  const agreement = q<HTMLInputElement>(main, "input#agreement");
  const button = q<HTMLButtonElement>(form, 'button[type="submit"]');
  if (
    !company ||
    !type ||
    !poBox ||
    !office ||
    !date ||
    !turnover ||
    !email ||
    !phone
  )
    return () => {};

  const disposers: Cleanup[] = [];
  const listen = <K extends keyof HTMLElementEventMap>(
    target: EventTarget,
    name: K | string,
    handler: (event: never) => void,
    capture = false
  ) => {
    target.addEventListener(name, handler as EventListener, capture);
    disposers.push(() =>
      target.removeEventListener(name, handler as EventListener, capture)
    );
  };

  const draft = businessDetailsDraft();
  const state = {
    businessType: BUSINESS_TYPE_OPTIONS.some(o => o.en === draft.businessType)
      ? draft.businessType
      : "",
    establishment: draft.establishment,
    marketing: draft.marketing,
  };
  const { min, max } = businessDateBounds();

  // Fields the source marks editable; the generic preview gate disables them.
  [company, type, poBox, office, date, turnover, email, phone].forEach(
    field => {
      field.disabled = false;
      field.removeAttribute("aria-disabled");
      field.setAttribute("autocomplete", "off");
      field.setAttribute("data-private", "true");
      field.setAttribute("data-hj-suppress", "");
    }
  );
  if (agreement) agreement.disabled = false;
  type.readOnly = true;
  date.readOnly = true;

  const focusable = [
    company,
    type,
    poBox,
    office,
    date,
    turnover,
    email,
    phone,
  ];
  focusable.forEach(field => {
    listen(field, "focus", () => {
      wrapperOf(field)?.classList.add("ds-base-input__wrapper--focus");
      field.classList.add("ds-base-input__field--focus");
      if (field === phone)
        q(
          main,
          '[data-test="company-details-phone-input-country-select"]'
        )?.classList.add("ds-base-phone-input__country-select--focus");
    });
    listen(field, "blur", () => {
      if (field === type && dropdown) return;
      wrapperOf(field)?.classList.remove("ds-base-input__wrapper--focus");
      field.classList.remove("ds-base-input__field--focus");
      if (field === phone)
        q(
          main,
          '[data-test="company-details-phone-input-country-select"]'
        )?.classList.remove("ds-base-phone-input__country-select--focus");
    });
  });

  // ---- text fields ---------------------------------------------------------
  const bindText = (field: HTMLInputElement) => {
    listen(field, "input", () => {
      const clean = field.value.replace(TEXT_MASK, "");
      if (clean !== field.value) {
        const caret = (field.selectionStart ?? clean.length) - 1;
        field.value = clean;
        field.setSelectionRange(Math.max(0, caret), Math.max(0, caret));
      }
      clearError(field);
      syncFilled(field);
    });
  };
  [company, poBox, office].forEach(bindText);

  // ---- turnover: digits only, thousands separators -------------------------
  listen(turnover, "input", () => {
    const caret = turnover.selectionStart ?? turnover.value.length;
    const digitsBefore = turnover.value
      .slice(0, caret)
      .replace(/\D/g, "").length;
    turnover.value = formatBusinessTurnover(turnover.value);
    let seen = 0;
    let at = turnover.value.length;
    if (digitsBefore === 0) at = 0;
    else
      for (let i = 0; i < turnover.value.length; i += 1) {
        if (/\d/.test(turnover.value[i])) seen += 1;
        if (seen === digitsBefore) {
          at = i + 1;
          break;
        }
      }
    turnover.setSelectionRange(at, at);
    clearError(turnover);
    syncFilled(turnover);
  });

  // ---- email ---------------------------------------------------------------
  listen(email, "input", () => {
    clearError(email);
    syncFilled(email);
  });

  // ---- phone (+974 XXXX XXXX) ---------------------------------------------
  const placeholderLetters = Array.from(
    q(
      main,
      '[data-test="company-details-phone-input-input-root"]'
    )?.querySelectorAll<HTMLElement>(
      ".ds-base-input__input-placeholder-letter"
    ) ?? []
  );
  const setPhone = (digits: string, caretDigits?: number) => {
    const text = formatBusinessPhone(digits);
    phone.value = text;
    placeholderLetters.forEach((letter, i) =>
      letter.classList.toggle(
        "ds-base-input__input-placeholder-letter--hidden",
        i < text.length
      )
    );
    const has = digits.length > 0;
    phone.classList.toggle("ds-base-input__field--filled", has);
    wrapperOf(phone)?.classList.toggle("ds-base-input__wrapper--filled", has);
    if (caretDigits !== undefined && document.activeElement === phone) {
      const at =
        caretDigits >= digits.length
          ? text.length
          : caretDigits <= 0
            ? 5
            : caretDigits <= 4
              ? 5 + caretDigits
              : 6 + caretDigits;
      phone.setSelectionRange(at, at);
    }
  };
  listen(phone, "input", () => {
    const raw = phone.value;
    const caret = phone.selectionStart ?? raw.length;
    const prefix = raw.startsWith("+974") ? 4 : 0;
    const before = raw
      .slice(prefix, Math.max(prefix, caret))
      .replace(/\D/g, "").length;
    const digits = businessPhoneDigits(raw);
    setPhone(digits, Math.min(before, digits.length));
    clearError(phone);
  });
  listen(phone, "keydown", (event: KeyboardEvent) => {
    if (
      (event.key === "Backspace" ||
        event.key === "ArrowLeft" ||
        event.key === "Home") &&
      (phone.selectionStart ?? 0) <= 5 &&
      phone.selectionStart === phone.selectionEnd
    ) {
      if (event.key === "Backspace") event.preventDefault();
      phone.setSelectionRange(5, 5);
    }
  });
  listen(phone, "focus", () => {
    if (!businessPhoneDigits(phone.value)) {
      requestAnimationFrame(() => phone.setSelectionRange(5, 5));
    }
  });
  listen(phone, "click", () => {
    if (
      (phone.selectionStart ?? 0) < 5 &&
      phone.selectionStart === phone.selectionEnd
    )
      phone.setSelectionRange(5, 5);
  });

  // ---- business type select -------------------------------------------------
  let dropdown: HTMLElement | null = null;
  const selectHost = q<HTMLElement>(
    main,
    '[data-test="company-details-business-type-select"]'
  );
  const arrow =
    selectHost?.querySelector<SVGElement>(".ds-base-select__arrow") ?? null;
  const syncType = () => {
    type.value = state.businessType;
    syncFilled(type);
  };
  const closeDropdown = () => {
    if (!dropdown) return;
    dropdown.remove();
    dropdown = null;
    arrow?.classList.remove("ds-base-select__arrow--active");
    wrapperOf(type)?.classList.remove("ds-base-input__wrapper--focus");
    type.classList.remove("ds-base-input__field--focus");
    type.setAttribute("aria-expanded", "false");
  };
  const optionNodes = () =>
    Array.from(
      dropdown?.querySelectorAll<HTMLElement>(".ds-dropdown-option") ?? []
    );
  const chooseType = (value: string) => {
    state.businessType = value;
    syncType();
    clearError(type);
    closeDropdown();
  };
  const openDropdown = () => {
    if (dropdown || !selectHost) return;
    const wrap = wrapperOf(type);
    const top = (wrap?.offsetTop ?? 0) + (wrap?.offsetHeight ?? 56) + 4;
    const holder = document.createElement("div");
    holder.innerHTML = businessDropdownHtml(
      state.businessType,
      selectHost.offsetWidth
    );
    dropdown = holder.firstElementChild as HTMLElement;
    dropdown.style.top = `${top}px`;
    selectHost.append(dropdown);
    arrow?.classList.add("ds-base-select__arrow--active");
    wrapperOf(type)?.classList.add("ds-base-input__wrapper--focus");
    type.classList.add("ds-base-input__field--focus");
    type.setAttribute("aria-expanded", "true");
    closeCalendar();
  };
  type.setAttribute("role", "combobox");
  type.setAttribute("aria-haspopup", "listbox");
  type.setAttribute("aria-expanded", "false");
  const selectWrapper = wrapperOf(type);
  if (selectWrapper)
    listen(
      selectWrapper,
      "click",
      (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
        if (dropdown) closeDropdown();
        else openDropdown();
      },
      true
    );
  listen(type, "keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape" && dropdown) {
      event.preventDefault();
      closeDropdown();
    } else if (["ArrowDown", "Enter", " "].includes(event.key)) {
      event.preventDefault();
      if (!dropdown) openDropdown();
      optionNodes()[0]?.focus({ preventScroll: true });
    }
  });
  listen(
    main,
    "click",
    (event: MouseEvent) => {
      const option = (event.target as Element | null)?.closest<HTMLElement>(
        "[data-local-business-dropdown] .ds-dropdown-option"
      );
      if (!option) return;
      event.preventDefault();
      event.stopPropagation();
      chooseType(option.dataset.value ?? "");
    },
    true
  );
  listen(
    main,
    "keydown",
    (event: KeyboardEvent) => {
      if (!dropdown) return;
      const options = optionNodes();
      const at = options.indexOf(document.activeElement as HTMLElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        options[(at + 1) % options.length]?.focus({ preventScroll: true });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        options[(at - 1 + options.length) % options.length]?.focus({
          preventScroll: true,
        });
      } else if ((event.key === "Enter" || event.key === " ") && at >= 0) {
        event.preventDefault();
        event.stopPropagation();
        chooseType(options[at].dataset.value ?? "");
        type.focus({ preventScroll: true });
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeDropdown();
        type.focus({ preventScroll: true });
      }
    },
    true
  );

  // ---- date of establishment --------------------------------------------------
  const calendarHost = date.closest<HTMLElement>(".dp__main");
  const menuHost = calendarHost?.lastElementChild as HTMLElement | null;
  let calendarOpen = false;
  let overlay: Overlay = null;
  let cursor = new Date(min.getFullYear(), min.getMonth(), 1);
  const selectedDate = () => parseBusinessIso(state.establishment);
  const syncDate = () => {
    const picked = selectedDate();
    date.value = picked ? formatBusinessDate(picked) : "";
    syncFilled(date);
  };
  const clampCursor = (next: Date) => {
    const lo = new Date(min.getFullYear(), min.getMonth(), 1);
    const hi = new Date(max.getFullYear(), max.getMonth(), 1);
    return next < lo ? lo : next > hi ? hi : next;
  };
  const renderCalendar = () => {
    if (!menuHost) return;
    menuHost.innerHTML = businessCalendarMenuHtml({
      cursor,
      selected: selectedDate(),
      min,
      max,
      overlay,
    });
    const active = menuHost.querySelector<HTMLElement>(
      ".dp__overlay_cell_active"
    );
    const container = menuHost.querySelector<HTMLElement>(
      ".dp__overlay_container"
    );
    if (active && container)
      container.scrollTop = Math.max(
        0,
        active.offsetTop - container.clientHeight / 2
      );
  };
  function closeCalendar() {
    if (!calendarOpen) return;
    calendarOpen = false;
    overlay = null;
    if (menuHost) menuHost.innerHTML = "<!---->";
    const field = date as HTMLInputElement;
    wrapperOf(field)?.classList.remove("ds-base-input__wrapper--focus");
    field.classList.remove("ds-base-input__field--focus");
  }
  const openCalendar = () => {
    if (calendarOpen) return;
    closeDropdown();
    calendarOpen = true;
    overlay = null;
    cursor = clampCursor(
      selectedDate()
        ? new Date(selectedDate()!.getFullYear(), selectedDate()!.getMonth(), 1)
        : new Date(min.getFullYear(), min.getMonth(), 1)
    );
    wrapperOf(date)?.classList.add("ds-base-input__wrapper--focus");
    date.classList.add("ds-base-input__field--focus");
    renderCalendar();
  };
  const dateWrapper = wrapperOf(date);
  if (dateWrapper)
    listen(dateWrapper, "click", (event: Event) => {
      event.preventDefault();
      if (calendarOpen) closeCalendar();
      else openCalendar();
    });
  listen(date, "keydown", (event: KeyboardEvent) => {
    if (
      event.key === "Enter" ||
      event.key === " " ||
      event.key === "ArrowDown"
    ) {
      event.preventDefault();
      openCalendar();
    } else if (event.key === "Escape") closeCalendar();
  });
  if (menuHost)
    listen(menuHost, "click", (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      event.preventDefault();
      event.stopPropagation();
      const nav = target.closest<HTMLElement>("[data-dp-element^='action-']");
      if (nav) {
        if (nav.getAttribute("aria-disabled") === "true") return;
        const step = nav.dataset.dpElement === "action-prev" ? -1 : 1;
        cursor = clampCursor(
          new Date(cursor.getFullYear(), cursor.getMonth() + step, 1)
        );
        renderCalendar();
        return;
      }
      const toggle = target.closest<HTMLElement>(
        "[data-dp-element^='overlay-']"
      );
      if (toggle) {
        overlay =
          toggle.dataset.dpElement === "overlay-year" ? "year" : "month";
        renderCalendar();
        return;
      }
      if (target.closest(".dp__overlay_action")) {
        overlay = null;
        renderCalendar();
        return;
      }
      const overlayCellNode = target.closest<HTMLElement>(".dp__overlay_col");
      if (overlayCellNode && overlay) {
        if (overlayCellNode.getAttribute("aria-disabled") === "true") return;
        const label = overlayCellNode.dataset.testId ?? "";
        if (overlay === "year")
          cursor = clampCursor(new Date(Number(label), cursor.getMonth(), 1));
        else {
          const month = MONTHS.indexOf(label);
          if (month >= 0)
            cursor = clampCursor(new Date(cursor.getFullYear(), month, 1));
        }
        overlay = null;
        renderCalendar();
        return;
      }
      const day = target.closest<HTMLElement>("[data-local-business-date]");
      if (day && day.getAttribute("aria-disabled") !== "true") {
        state.establishment = day.dataset.localBusinessDate ?? "";
        syncDate();
        clearError(date);
        closeCalendar();
      }
    });
  if (menuHost)
    listen(menuHost, "keydown", (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === "Escape") {
        event.stopPropagation();
        if (overlay) {
          overlay = null;
          renderCalendar();
        } else {
          closeCalendar();
          date.focus({ preventScroll: true });
        }
      } else if ((event.key === "Enter" || event.key === " ") && target) {
        event.preventDefault();
        target.click();
        const cellNode = target.closest<HTMLElement>(
          "[data-local-business-date]"
        );
        if (cellNode) date.focus({ preventScroll: true });
      }
    });

  // ---- outside clicks -------------------------------------------------------------
  listen(
    document,
    "click",
    (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (
        dropdown &&
        !dropdown.contains(target) &&
        !selectHost?.contains(target)
      )
        closeDropdown();
      if (calendarOpen && !calendarHost?.contains(target)) closeCalendar();
    },
    true
  );

  // ---- marketing checkbox ---------------------------------------------------------
  const checkmark = q<HTMLElement>(main, ".ds-base-checkbox__checkmark");
  const syncAgreement = () => {
    if (agreement) agreement.checked = state.marketing;
    if (checkmark)
      checkmark.innerHTML = state.marketing ? CHECKBOX_SVG : "<!---->";
  };
  if (agreement)
    listen(agreement, "change", () => {
      state.marketing = agreement.checked;
      syncAgreement();
    });

  // ---- need help ----------------------------------------------------------------------
  const helpModal = q<HTMLElement>(main, "[data-local-help-modal]");
  const helpButton = q<HTMLElement>(main, '[data-test="need-help-button"]');
  const closeHelp = () => {
    if (helpModal) helpModal.style.display = "none";
  };
  if (helpButton && helpModal) {
    listen(helpButton, "click", (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      helpModal.style.display = "";
    });
    listen(helpModal, "click", (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target) return;
      if (
        target.closest(".ds-modal__close-btn") ||
        target.classList.contains("ds-modal__backdrop")
      ) {
        event.preventDefault();
        event.stopPropagation();
        closeHelp();
        return;
      }
      if (target.closest("button.ds-base-button--outline")) {
        event.preventDefault();
        event.stopPropagation();
        // User request: no external hand-off (tel:) from this site.
      }
    });
    listen(document, "keydown", (event: KeyboardEvent) => {
      if (event.key === "Escape" && helpModal.style.display !== "none")
        closeHelp();
    });
  }

  // ---- prefill (RAM draft) ----------------------------------------------------------------
  company.value = draft.companyName.replace(TEXT_MASK, "").slice(0, 100);
  poBox.value = draft.poBox.replace(TEXT_MASK, "").slice(0, 200);
  office.value = draft.officeAddress.replace(TEXT_MASK, "").slice(0, 200);
  turnover.value = formatBusinessTurnover(draft.turnover);
  email.value = draft.email;
  [company, poBox, office, turnover, email].forEach(syncFilled);
  syncType();
  syncDate();
  syncAgreement();
  setPhone(draft.phone.replace(/\D/g, "").slice(0, 8));

  // ---- continue ----------------------------------------------------------------------------------
  const collect = () => ({
    companyName: company.value,
    businessType: state.businessType,
    poBox: poBox.value,
    officeAddress: office.value,
    establishment: state.establishment,
    turnover: turnover.value.replace(/\D/g, ""),
    email: email.value,
    phone: businessPhoneDigits(phone.value),
  });
  const onSubmit = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    closeDropdown();
    closeCalendar();
    const values = collect();
    const errors = validateBusinessDetails(values);
    const order: Array<[keyof BusinessDetailsErrors, HTMLInputElement]> = [
      ["companyName", company],
      ["businessType", type],
      ["poBox", poBox],
      ["officeAddress", office],
      ["establishment", date],
      ["turnover", turnover],
      ["email", email],
      ["phone", phone],
    ];
    order.forEach(([key, field]) => clearError(field));
    let first: HTMLInputElement | null = null;
    order.forEach(([key, field]) => {
      const message = errors[key];
      if (!message) return;
      setError(field, message);
      first ??= field;
    });
    // a different business type has its own cover / add-on cards
    if (businessDetailsDraft().businessType !== values.businessType)
      resetBusinessCoverage();
    saveBusinessDetailsDraft({
      ...values,
      marketing: state.marketing,
    });
    const firstField = first as HTMLInputElement | null;
    if (firstField) {
      firstField.focus({ preventScroll: false });
      return;
    }
    if (Number(values.turnover) > BUSINESS_DETAILS_MAX_TURNOVER) {
      // the source sends the company details for a callback and ends the flow
      setBusinessLeadMode(true);
      context.navigate(`/${context.locale}/bs-inquiry/coverage/result`);
      return;
    }
    setBusinessLeadMode(false);
    context.navigate(`/${context.locale}/bs-inquiry/coverage/selection`);
  };
  listen(form, "submit", onSubmit, true);
  if (button)
    listen(
      button,
      "click",
      (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
        onSubmit(event);
      },
      true
    );

  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;
    saveBusinessDetailsDraft({ ...collect(), marketing: state.marketing });
    disposers.forEach(dispose => dispose());
  };
}
