import { classifyLocalFormControl } from "../local-form-controls";
import { isCompleteProductPhone } from "../source-phone-rules";
import { installHomePhoneInput } from "./home-phone-input";
import { installLifeClassicDatepicker } from "../life-classic-datepicker";
import {
  formatLifeClassicBirth,
  formatLifeClassicBirthEdit,
  parseLifeClassicBirth,
} from "../life-classic-date-rules";
import { SCHOOL_LEVELS, type SchoolLevel } from "../school-quote-controls";
import {
  getSchoolFlowDetails,
  saveSchoolFlowDetails,
  type SchoolFlowDetails,
} from "./school-flow-session";
import {
  installSchoolCheckboxIcon,
  installSchoolQuote,
  toggleSchoolCoverageItem,
} from "./school-quote-page";

export type SchoolLocale = "ar" | "en";

export interface SchoolPortalMessages {
  back: string;
  personalDetails: string;
  contactDetails: string;
  dateOfBirth: string;
  qid: string;
  email: string;
  continue: string;
  fillField: string;
  invalidPhone: string;
}

/**
 * Values copied from the checked-in public portal message resources. The
 * school flow has no Arabic-specific component keys in its public source
 * bundle, so school-only labels/options remain source English rather than
 * being guessed here. `invalidPhone` intentionally stays the captured source
 * error because portal-messages-ar has no exact "Invalid format" entry.
 */
export const SCHOOL_PORTAL_MESSAGES: Readonly<
  Record<SchoolLocale, Readonly<SchoolPortalMessages>>
> = Object.freeze({
  en: Object.freeze({
    back: "Go back", // text.qic.go_back.button
    personalDetails: "Personal details", // text.life.confirm_and_pay.personal_details.title
    contactDetails: "Contact details", // text.life.confirm_and_pay.contact_details.title
    dateOfBirth: "Date of birth", // text.landing.life.sequre_classic.phone_form.date_of_birth_text
    qid: "QID number", // text.confirm_policy.qid.placeholder
    email: "Email", // text.qic.common.email.placeholder
    continue: "Continue", // text.qic.continue.button
    fillField: "Fill in the field", // text.qic.error.fill_field
    invalidPhone: "Invalid format", // captured school validation copy
  }),
  ar: Object.freeze({
    back: "عودة", // text.qic.go_back.button
    personalDetails: "المعلومات الشخصية", // text.life.confirm_and_pay.personal_details.title
    contactDetails: "بيانات التواصل", // text.life.confirm_and_pay.contact_details.title
    dateOfBirth: "تاريخ الميلاد", // text.landing.life.sequre_classic.phone_form.date_of_birth_text
    qid: "رقم البطاقة القطرية", // text.confirm_policy.qid.placeholder
    email: "البريد الإلكتروني", // text.qic.common.email.placeholder
    continue: "متابعة", // text.qic.continue.button
    fillField: "املأ الحقل", // text.qic.error.fill_field
    invalidPhone: "Invalid format", // no exact Arabic portal key; source capture retained
  }),
});

export function schoolPortalMessages(
  locale: SchoolLocale
): Readonly<SchoolPortalMessages> {
  return SCHOOL_PORTAL_MESSAGES[locale];
}

export interface SchoolControlContext {
  locale: SchoolLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export const SCHOOL_SOURCE_QUERY_KEYS = [
  "typeOfSchooling",
  "instituteName",
  "sumInsured",
  "policyFromDate",
] as const;

export const SCHOOL_REQUIRED_VALIDATION_MESSAGES = [
  "Fill in the field",
  "Fill in the field",
  "Fill in the field",
  "Fill in the field",
  "Fill in the field",
  "Fill in the field",
  "Fill in the field",
  "Invalid format",
  "Fill in the field",
] as const;

export const SCHOOL_REQUIRED_VALIDATION_MESSAGES_AR = [
  "املأ الحقل",
  "املأ الحقل",
  "املأ الحقل",
  "املأ الحقل",
  "املأ الحقل",
  "املأ الحقل",
  "املأ الحقل",
  "Invalid format",
  "املأ الحقل",
] as const;

export function schoolValidationMessages(
  locale: SchoolLocale
): readonly string[] {
  return locale === "ar"
    ? SCHOOL_REQUIRED_VALIDATION_MESSAGES_AR
    : SCHOOL_REQUIRED_VALIDATION_MESSAGES;
}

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
] as const;

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const installedRoots = new WeakMap<HTMLElement, () => void>();

type CalendarDay = {
  iso: string;
  day: number;
  selectable: boolean;
  today: boolean;
};

type ElementSnapshot = {
  className: string;
  style: string;
  attributes: Map<string, string | null>;
};

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function isoDate(year: number, month: number, day: number): string {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

export function schoolTodayIso(date = new Date()): string {
  return isoDate(date.getFullYear(), date.getMonth(), date.getDate());
}

export function schoolDisplayDateToIso(value: string): string | null {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, day, month, year] = match;
  const candidate = `${year}-${month}-${day}`;
  const parsed = new Date(`${candidate}T00:00:00Z`);
  if (
    parsed.getUTCFullYear() !== Number(year) ||
    parsed.getUTCMonth() + 1 !== Number(month) ||
    parsed.getUTCDate() !== Number(day)
  )
    return null;
  return candidate;
}

export function schoolIsoToDisplayDate(iso: string): string | null {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}

export function schoolCalendarDays(
  year: number,
  month: number,
  today = schoolTodayIso(),
  max = "2030-12-31"
): readonly CalendarDay[] {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const result: CalendarDay[] = [];
  for (let slot = 0; slot < 42; slot += 1) {
    const day = slot - firstWeekday + 1;
    if (day < 1 || day > daysInMonth) continue;
    const date = isoDate(year, month, day);
    result.push({
      iso: date,
      day,
      selectable: date >= today && date <= max,
      today: date === today,
    });
  }
  return result;
}

export function schoolQuerySuffix(search: string): string {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  const source = new URLSearchParams(raw);
  const filtered = new URLSearchParams();
  for (const key of SCHOOL_SOURCE_QUERY_KEYS) {
    const value = source.get(key);
    if (value !== null) filtered.set(key, value);
  }
  const query = filtered.toString();
  return query ? `?${query}` : "";
}

export function schoolBackPath(locale: SchoolLocale, search: string): string {
  return `/${locale}/school-fees/about${schoolQuerySuffix(search)}`;
}

export function schoolPersonalDetailsPath(
  locale: SchoolLocale,
  search: string
): string {
  return `/${locale}/school-fees/personal-details${schoolQuerySuffix(search)}`;
}

export function schoolQuotePath(locale: SchoolLocale, search: string): string {
  return `/${locale}/school-fees/quote${schoolQuerySuffix(search)}`;
}

/** Personal-details data-test ids, in source FlowPersonalDetailsWidget order. */
export const SCHOOL_DETAIL_FIELDS: ReadonlyArray<
  readonly [Exclude<keyof SchoolFlowDetails, "phone" | "agreement">, string]
> = [
  ["parentName", "personal-details-parent-full-name-input"],
  ["parentDob", "personal-details-parent-date-of-birth-input"],
  ["qid", "personal-details-qatar-id-input"],
  ["qidExpiry", "personal-details-qatar-id-expiry-date-input"],
  ["childName", "personal-details-child-full-name-input"],
  ["childDob", "personal-details-child-date-of-birth-input"],
  ["instituteName", "personal-details-institute-name-input"],
  ["email", "personal-details-email-input-input"],
];

function flowScope(root: HTMLElement): HTMLElement {
  return (
    root.querySelector<HTMLElement>(
      'main[data-original-flow-product="school"], main[data-product-id^="school-flow"]'
    ) ?? root
  );
}

function isAboutFlow(scope: HTMLElement, route: string): boolean {
  return (
    route.split("?")[0].endsWith("school-fees/about") ||
    scope.matches('[data-product-id="school-flow-about"]') ||
    Boolean(scope.querySelector('[data-sf-role="calendar"]'))
  );
}

function isPersonalDetailsFlow(scope: HTMLElement, route: string): boolean {
  return (
    route.split("?")[0].endsWith("school-fees/personal-details") ||
    scope.matches('[data-product-id="school-flow-personal-details"]') ||
    Boolean(scope.querySelector('[data-test="personal-details"]'))
  );
}

function isQuoteFlow(scope: HTMLElement, route: string): boolean {
  return (
    route.split("?")[0].endsWith("school-fees/quote") ||
    scope.matches('[data-product-id="school-flow-quote"]')
  );
}

function isRecoveredLandingFlow(scope: HTMLElement): boolean {
  return scope.matches('[data-product-id="school-flow-landing"]');
}

function isRecoveredRateTableFlow(scope: HTMLElement): boolean {
  return (
    scope.matches('[data-product-id="school-flow-rate-table"]') ||
    Boolean(scope.querySelector('[data-sf-action="rate-table"]'))
  );
}

function addListener(
  target: EventTarget,
  type: string,
  handler: EventListener,
  options: AddEventListenerOptions | boolean,
  cleanups: Array<() => void>
): void {
  target.addEventListener(type, handler, options);
  cleanups.push(() => target.removeEventListener(type, handler, options));
}

function snapshotElement(
  element: Element,
  snapshots: Map<Element, ElementSnapshot>,
  attributes: readonly string[] = []
): void {
  if (snapshots.has(element)) return;
  snapshots.set(element, {
    className: element instanceof HTMLElement ? element.className : "",
    style:
      element instanceof HTMLElement
        ? (element.getAttribute("style") ?? "")
        : "",
    attributes: new Map(
      attributes.map(name => [name, element.getAttribute(name)])
    ),
  });
}

function restoreSnapshots(snapshots: Map<Element, ElementSnapshot>): void {
  for (const [element, snapshot] of snapshots) {
    if (element instanceof HTMLElement) {
      element.className = snapshot.className;
      if (snapshot.style) element.setAttribute("style", snapshot.style);
      else element.removeAttribute("style");
    }
    for (const [name, value] of snapshot.attributes) {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
  }
}

function sourceSearchForRoute(
  context: SchoolControlContext,
  scope: HTMLElement
): string {
  const routeQuery = context.route.indexOf("?");
  if (routeQuery >= 0) return context.route.slice(routeQuery);
  return scope.ownerDocument.defaultView?.location.search ?? "";
}

function installSchoolCalendar(
  scope: HTMLElement,
  cleanups: Array<() => void>
): () => void {
  const input = scope.querySelector<HTMLInputElement>(
    'input[data-sf-role="start-date"]'
  );
  const calendar = scope.querySelector<HTMLElement>(
    '[data-sf-role="calendar"]'
  );
  const days = calendar?.querySelector<HTMLElement>(
    '[data-sf-role="calendar-days"]'
  );
  if (!input || !calendar || !days) return () => {};

  const snapshots = new Map<Element, ElementSnapshot>();
  const originalDays = days.innerHTML;
  const monthButton = calendar.querySelector<HTMLButtonElement>(
    '[data-sf-role="calendar-month-btn"]'
  );
  const yearButton = calendar.querySelector<HTMLButtonElement>(
    '[data-sf-role="calendar-year-btn"]'
  );
  const monthPicker = calendar.querySelector<HTMLElement>(
    '[data-sf-role="calendar-month-picker"]'
  );
  const calendarGrid = calendar.querySelector<HTMLElement>(
    '[data-sf-role="calendar-grid"]'
  );
  const pickerTitle = calendar.querySelector<HTMLElement>(
    '[data-sf-role="calendar-picker-title"]'
  );
  const previousButton = calendar.querySelector<HTMLButtonElement>(
    '[data-sf-role="calendar-nav-prev"]'
  );
  const nextButton = calendar.querySelector<HTMLButtonElement>(
    '[data-sf-role="calendar-nav-next"]'
  );
  const backButton = calendar.querySelector<HTMLButtonElement>(
    '[data-sf-role="calendar-back"]'
  );
  const todayButton = calendar.querySelector<HTMLButtonElement>(
    '[data-sf-role="calendar-today"]'
  );

  snapshotElement(input, snapshots, ["disabled", "readonly", "aria-disabled"]);
  input.disabled = false;
  input.readOnly = false;
  input.removeAttribute("aria-disabled");

  snapshotElement(calendar, snapshots, ["aria-hidden"]);
  calendar.setAttribute("aria-hidden", "true");
  snapshotElement(days, snapshots);
  for (const element of [
    monthButton,
    yearButton,
    monthPicker,
    calendarGrid,
    pickerTitle,
    previousButton,
    nextButton,
    backButton,
    todayButton,
  ]) {
    if (element)
      snapshotElement(element, snapshots, [
        "hidden",
        "disabled",
        "aria-hidden",
      ]);
  }

  const minDate = schoolTodayIso();
  const maxDate = input.max || "2030-12-31";
  const fromInput = schoolDisplayDateToIso(input.value);
  const initial = fromInput ? new Date(`${fromInput}T00:00:00Z`) : new Date();
  let viewYear = initial.getUTCFullYear();
  let viewMonth = initial.getUTCMonth();
  let pickerOpen = false;
  let opened = false;

  const setLabel = (button: HTMLButtonElement | null, value: string) => {
    button
      ?.querySelector<HTMLElement>(".sf-date-button-label")
      ?.replaceChildren(button.ownerDocument.createTextNode(value));
  };

  const setPickerMode = (open: boolean) => {
    pickerOpen = open;
    if (monthPicker) {
      monthPicker.hidden = open ? false : true;
      monthPicker.style.display = open ? "block" : "none";
    }
    if (calendarGrid) calendarGrid.style.display = open ? "none" : "";
    if (pickerTitle) pickerTitle.style.display = open ? "block" : "none";
    if (backButton) {
      backButton.hidden = !open;
      backButton.style.display = open ? "block" : "none";
    }
  };

  const render = () => {
    setLabel(monthButton, MONTHS[viewMonth]);
    setLabel(yearButton, String(viewYear));
    const dayItems = schoolCalendarDays(viewYear, viewMonth, minDate, maxDate);
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay();
    const dayBySlot = new Map<number, CalendarDay>();
    dayItems.forEach((day, index) => dayBySlot.set(index + firstWeekday, day));

    days.replaceChildren();
    const rowClass =
      days.querySelector<HTMLElement>(".sf-calendar-week")?.className ??
      "sf-calendar-week";
    const dayClass =
      days.querySelector<HTMLElement>(".sf-calendar-day-item")?.className ??
      "sf-calendar-day-item";
    for (let slot = 0; slot < 42; slot += 1) {
      if (slot % 7 === 0) {
        const row = scope.ownerDocument.createElement("div");
        row.className = rowClass;
        row.setAttribute("role", "row");
        days.append(row);
      }
      const row = days.lastElementChild as HTMLElement;
      const day = dayBySlot.get(slot);
      if (!day) {
        const empty = scope.ownerDocument.createElement("div");
        empty.className = `${dayClass} is-empty`;
        empty.setAttribute("aria-hidden", "true");
        row.append(empty);
        continue;
      }
      const button = scope.ownerDocument.createElement("button");
      button.className = dayClass
        .split(/\s+/)
        .filter(
          token =>
            token &&
            token !== "is-disabled" &&
            token !== "is-today" &&
            token !== "is-selected"
        )
        .join(" ");
      if (!day.selectable) button.classList.add("is-disabled");
      if (day.today) button.classList.add("is-today");
      if (input.value === schoolIsoToDisplayDate(day.iso))
        button.classList.add("is-selected");
      button.type = "button";
      button.role = "gridcell";
      button.tabIndex = day.selectable ? 0 : -1;
      button.disabled = !day.selectable;
      button.dataset.sfValue = day.iso;
      button.setAttribute(
        "aria-label",
        `${WEEKDAYS[new Date(`${day.iso}T00:00:00Z`).getUTCDay()]}, ${MONTHS[viewMonth]} ${day.day}, ${viewYear}`
      );
      const label = scope.ownerDocument.createElement("div");
      label.textContent = String(day.day);
      button.append(label);
      row.append(button);
    }

    if (previousButton) {
      const atMinimum =
        viewYear === Number(minDate.slice(0, 4)) &&
        viewMonth === Number(minDate.slice(5, 7)) - 1;
      previousButton.disabled = atMinimum;
      previousButton.classList.toggle("is-disabled", atMinimum);
    }
    if (nextButton) {
      const maxYear = Number(maxDate.slice(0, 4));
      const maxMonth = Number(maxDate.slice(5, 7)) - 1;
      const atMaximum = viewYear === maxYear && viewMonth === maxMonth;
      nextButton.disabled = atMaximum;
      nextButton.classList.toggle("is-disabled", atMaximum);
    }
  };

  const open = () => {
    const selected = schoolDisplayDateToIso(input.value);
    const date = selected ? new Date(`${selected}T00:00:00Z`) : new Date();
    viewYear = date.getUTCFullYear();
    viewMonth = date.getUTCMonth();
    opened = true;
    calendar.style.display = "block";
    calendar.setAttribute("aria-hidden", "false");
    setPickerMode(false);
    render();
  };

  const close = () => {
    opened = false;
    calendar.style.display = "none";
    calendar.setAttribute("aria-hidden", "true");
    setPickerMode(false);
  };

  const dateInputClick = (event: Event) => {
    event.stopPropagation();
    open();
  };
  addListener(input, "focus", dateInputClick, true, cleanups);
  addListener(input, "click", dateInputClick, true, cleanups);

  const calendarClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const day = target.closest<HTMLButtonElement>("button[data-sf-value]");
    if (day && day.closest('[data-sf-role="calendar-days"]')) {
      event.preventDefault();
      event.stopPropagation();
      if (day.disabled) return;
      const next = schoolIsoToDisplayDate(day.dataset.sfValue ?? "");
      if (!next) return;
      input.value = next;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      close();
      return;
    }
    const monthOption = target.closest<HTMLButtonElement>(
      '[data-sf-role="calendar-month-option"]'
    );
    if (monthOption) {
      event.preventDefault();
      event.stopPropagation();
      const month = Number(monthOption.dataset.sfValue);
      if (Number.isInteger(month) && month >= 0 && month <= 11)
        viewMonth = month;
      setPickerMode(false);
      render();
      return;
    }
    const yearOption = target.closest<HTMLButtonElement>(
      '[data-sf-role="calendar-year-option"]'
    );
    if (yearOption) {
      event.preventDefault();
      event.stopPropagation();
      const year = Number(yearOption.dataset.sfValue);
      if (Number.isInteger(year) && year >= 2026 && year <= 2037)
        viewYear = year;
      setPickerMode(false);
      render();
      return;
    }
    if (target.closest('[data-sf-role="calendar-nav-prev"]')) {
      event.preventDefault();
      event.stopPropagation();
      if (!previousButton?.disabled) {
        viewMonth -= 1;
        if (viewMonth < 0) {
          viewMonth = 11;
          viewYear -= 1;
        }
        render();
      }
      return;
    }
    if (target.closest('[data-sf-role="calendar-nav-next"]')) {
      event.preventDefault();
      event.stopPropagation();
      if (!nextButton?.disabled) {
        viewMonth += 1;
        if (viewMonth > 11) {
          viewMonth = 0;
          viewYear += 1;
        }
        render();
      }
      return;
    }
    if (target.closest('[data-sf-role="calendar-month-btn"]')) {
      event.preventDefault();
      event.stopPropagation();
      setPickerMode(true);
      return;
    }
    if (target.closest('[data-sf-role="calendar-year-btn"]')) {
      event.preventDefault();
      event.stopPropagation();
      setPickerMode(true);
      return;
    }
    if (target.closest('[data-sf-role="calendar-back"]')) {
      event.preventDefault();
      event.stopPropagation();
      setPickerMode(false);
      render();
      return;
    }
    if (target.closest('[data-sf-role="calendar-today"]')) {
      event.preventDefault();
      event.stopPropagation();
      input.value = schoolIsoToDisplayDate(minDate) ?? input.value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      close();
    }
  };
  addListener(calendar, "click", calendarClick, true, cleanups);

  const documentClick = (event: Event) => {
    if (!opened) return;
    const target = event.target;
    if (
      target instanceof Node &&
      !calendar.contains(target) &&
      target !== input
    )
      close();
  };
  addListener(scope.ownerDocument, "click", documentClick, true, cleanups);

  const escape = (event: Event) => {
    if (opened && event instanceof KeyboardEvent && event.key === "Escape")
      close();
  };
  addListener(scope.ownerDocument, "keydown", escape, true, cleanups);

  render();
  close();

  return () => {
    days.innerHTML = originalDays;
    restoreSnapshots(snapshots);
  };
}

export const SCHOOL_QID_SELECTOR =
  'input[data-test="personal-details-qatar-id-input"]';
const schoolSensitiveSelectors = [
  'input[type="password"]',
  'input[type="file"]',
].join(",");

function isSchoolSensitiveControl(control: Element): boolean {
  // User-requested source InputQC entry (v62): value stays in this DOM only.
  if (control.matches(SCHOOL_QID_SELECTOR)) return false;
  if (
    control.matches(schoolSensitiveSelectors) ||
    control.closest(schoolSensitiveSelectors)
  )
    return true;
  return classifyLocalFormControl(control) === "sensitive";
}

function controlValue(control: Element | null): string {
  if (
    control instanceof HTMLInputElement ||
    control instanceof HTMLTextAreaElement ||
    control instanceof HTMLSelectElement
  )
    return control.value;
  return "";
}

function controlInside(field: Element): Element {
  return field.matches("input, textarea, select")
    ? field
    : (field.querySelector("input, textarea, select") ?? field);
}

function setSchoolText(
  element: Element | null,
  value: string,
  snapshots: Map<Element, ElementSnapshot>,
  preserveLeadingArrow = false
): void {
  if (!element) return;
  snapshotElement(element, snapshots);
  if (!preserveLeadingArrow || element.childNodes.length === 1) {
    element.textContent = value;
    return;
  }
  const textNode = Array.from(element.childNodes)
    .reverse()
    .find((node): node is Text => node.nodeType === Node.TEXT_NODE);
  if (!textNode) {
    element.append(element.ownerDocument.createTextNode(value));
    return;
  }
  const prefix = textNode.nodeValue?.match(/^\s*(?:←|→)?\s*/)?.[0] ?? "";
  textNode.nodeValue = `${prefix}${value}`;
}

function schoolFieldLabel(
  scope: HTMLElement,
  testId: string
): HTMLElement | null {
  const control = scope.querySelector(`[data-test="${testId}"]`);
  return (
    control
      ?.closest<HTMLElement>(".personal-details__field")
      ?.querySelector<HTMLElement>("label") ?? null
  );
}

function localizeSchoolPersonalDetails(
  scope: HTMLElement,
  locale: SchoolLocale,
  snapshots: Map<Element, ElementSnapshot>
): void {
  const messages = schoolPortalMessages(locale);
  snapshotElement(scope, snapshots, ["lang", "dir"]);
  scope.setAttribute("lang", locale);
  scope.setAttribute("dir", locale === "ar" ? "rtl" : "ltr");
  // The EN template is the captured source page (03-personal-details-empty-en):
  // "Back", "Parent’s date of birth" and "Child’s date of birth" stay exact.
  if (locale === "en") return;
  setSchoolText(
    scope.querySelector<HTMLElement>("[data-test=personal-details-back]"),
    messages.back,
    snapshots,
    true
  );
  setSchoolText(
    scope.querySelector<HTMLElement>(".flow-section__heading"),
    messages.personalDetails,
    snapshots
  );
  const progressTitles = Array.from(
    scope.querySelectorAll<HTMLElement>(".ds-progress-bar-named__title")
  );
  setSchoolText(progressTitles[1] ?? null, messages.personalDetails, snapshots);
  setSchoolText(
    scope.querySelector<HTMLElement>(".personal-details__annotation span"),
    messages.contactDetails,
    snapshots
  );
  setSchoolText(
    schoolFieldLabel(scope, "personal-details-parent-date-of-birth-input"),
    messages.dateOfBirth,
    snapshots
  );
  setSchoolText(
    schoolFieldLabel(scope, "personal-details-child-date-of-birth-input"),
    messages.dateOfBirth,
    snapshots
  );
  setSchoolText(
    schoolFieldLabel(scope, "personal-details-qatar-id-input"),
    messages.qid,
    snapshots
  );
  setSchoolText(
    schoolFieldLabel(scope, "personal-details-email-input-input"),
    messages.email,
    snapshots
  );
  setSchoolText(
    scope.querySelector<HTMLElement>(
      'button[data-original-flow-gate] span, button[data-local-action="preview-only"] span'
    ),
    messages.continue,
    snapshots
  );

  scope.querySelectorAll<HTMLElement>(".ds-errors-list__item").forEach(item => {
    const text = item.textContent?.trim();
    if (text === "Fill in the field")
      setSchoolText(item, messages.fillField, snapshots);
    else if (text === "Invalid format")
      setSchoolText(item, messages.invalidPhone, snapshots);
  });
}

function setLocalSchoolControl(
  control: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
): void {
  const sensitive = isSchoolSensitiveControl(control);
  control.setAttribute("autocomplete", "off");
  control.setAttribute("data-private", "true");
  control.setAttribute("data-hj-suppress", "");
  if (sensitive) {
    control.disabled = true;
    control.setAttribute("aria-disabled", "true");
    return;
  }
  control.disabled = false;
  control.removeAttribute("aria-disabled");
  if (
    control instanceof HTMLInputElement ||
    control instanceof HTMLTextAreaElement
  )
    control.readOnly = false;
}
const SCHOOL_PHONE_SELECTOR =
  '[data-test="personal-details-phone-input-input"]';

function clearSchoolFieldError(
  field: Element,
  snapshots: Map<Element, ElementSnapshot>
): void {
  const base = field.matches(".ds-base-input")
    ? field
    : (field.querySelector<HTMLElement>(".ds-base-input") ??
      field.closest<HTMLElement>(".ds-base-input") ??
      field);
  const inputWrapper = base.querySelector<HTMLElement>(
    ".ds-base-input__wrapper"
  );
  const label = base.querySelector<HTMLElement>(".ds-base-input__label");
  for (const element of [base, inputWrapper, label]) {
    if (element) snapshotElement(element, snapshots);
  }
  controlInside(field).removeAttribute("aria-invalid");
  inputWrapper?.classList.remove("ds-base-input__wrapper--error");
  label?.classList.remove("ds-base-input__label--error");
  base.querySelector("ul.ds-errors-list")?.remove();
  field.classList.remove("ds-base-phone-input--error");
  field
    .querySelector(".ds-base-phone-input__country-select")
    ?.classList.remove("ds-base-phone-input__country-select--error");
}

function markSchoolFieldError(
  field: Element,
  message: string,
  createdErrors: HTMLElement[],
  snapshots: Map<Element, ElementSnapshot>
): void {
  const base = field.matches(".ds-base-input")
    ? field
    : (field.querySelector<HTMLElement>(".ds-base-input") ??
      field.closest<HTMLElement>(".ds-base-input") ??
      field);
  const inputWrapper = base.querySelector<HTMLElement>(
    ".ds-base-input__wrapper"
  );
  const label = base.querySelector<HTMLElement>(".ds-base-input__label");
  for (const element of [base, inputWrapper, label]) {
    if (!element) continue;
    snapshotElement(element, snapshots);
  }
  inputWrapper?.classList.add("ds-base-input__wrapper--error");
  label?.classList.add("ds-base-input__label--error");
  if (base.querySelector("ul.ds-errors-list")) return;
  const list = base.ownerDocument.createElement("ul");
  list.className = "ds-errors-list text-small-regular";
  list.dataset.schoolLocalError = "true";
  const item = base.ownerDocument.createElement("li");
  item.className = "ds-errors-list__item";
  item.dataset.schoolLocalError = "true";
  item.textContent = message;
  list.append(item);
  base.append(list);
  createdErrors.push(list);
}

/**
 * Source InputQC `max-length: 11` + qatarIdValidator (required, minLength 11,
 * /^(2|3)/, /^(?!.*00000$)/) with the source school_fees.personal_details.qid
 * messages; the first failing rule is shown, like Vuelidate's errors list.
 */
export function schoolQidError(value: string, locale: SchoolLocale): string {
  const ar = locale === "ar";
  if (!value.trim()) return schoolPortalMessages(locale).fillField;
  if (value.length < 11)
    return ar ? "يجب أن يتكون من 11 رقم" : "It has to consist of 11 digits";
  if (!/^(2|3)/.test(value) || /00000$/.test(value))
    return ar
      ? "يجب أن يبدأ بالرقم 2 أو 3 وألا تكون آخر خمسة أرقام أصفاراً"
      : "It has to start with 2 or 3 and the last five digits can't be with 0";
  return "";
}
export type SchoolDateField = "parentDob" | "qidExpiry" | "childDob";

/**
 * Source CalendarQC props (reference/v61-school-datepickers/source-excerpt.txt):
 * parent age 18–60 opening at 01/01/1991, child age 3–25 opening at
 * 01/01/2010, QID expiry from today to the component default 31/12/2031.
 */
export const SCHOOL_DATE_FIELDS: Readonly<
  Record<
    SchoolDateField,
    {
      testId: string;
      age?: { min: number; max: number };
      startDate?: readonly [number, number, number];
      footer?: string;
    }
  >
> = Object.freeze({
  parentDob: {
    testId: "personal-details-parent-date-of-birth-input",
    age: { min: 18, max: 60 },
    startDate: [1991, 0, 1],
    footer: "Age must be between 18 and 60",
  },
  qidExpiry: { testId: "personal-details-qatar-id-expiry-date-input" },
  childDob: {
    testId: "personal-details-child-date-of-birth-input",
    age: { min: 3, max: 25 },
    startDate: [2010, 0, 1],
    footer: "Age must be between 3 and 25",
  },
});

const yearsAgo = (today: Date, years: number) =>
  new Date(today.getFullYear() - years, today.getMonth(), today.getDate());

export function schoolDateBounds(
  field: SchoolDateField,
  now = new Date()
): { min: Date; max: Date; start: Date } {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const config = SCHOOL_DATE_FIELDS[field];
  if (!config.age)
    return { min: today, max: new Date(2031, 11, 31), start: today };
  const [year, month, day] = config.startDate ?? [today.getFullYear(), 0, 1];
  return {
    min: yearsAgo(today, config.age.max),
    max: yearsAgo(today, config.age.min),
    start: new Date(year, month, day),
  };
}

/** "" when valid; otherwise the source validation copy for the field. */
export function schoolDateError(
  field: SchoolDateField,
  value: string,
  locale: SchoolLocale,
  now = new Date()
): string {
  const messages = schoolPortalMessages(locale);
  if (!value.trim()) return messages.fillField;
  const config = SCHOOL_DATE_FIELDS[field];
  const date = parseLifeClassicBirth(value);
  const { min, max } = schoolDateBounds(field, now);
  if (date && date >= min && date <= max) return "";
  // QID expiry has only the source "required" rule; an unusable date is empty.
  return config.footer ?? messages.fillField;
}

function installSchoolDatepickers(
  scope: HTMLElement,
  context: SchoolControlContext,
  snapshots: Map<Element, ElementSnapshot>
): () => void {
  const cleanups: Array<() => void> = [];
  (Object.keys(SCHOOL_DATE_FIELDS) as SchoolDateField[]).forEach(field => {
    const config = SCHOOL_DATE_FIELDS[field];
    const component = scope.querySelector<HTMLElement>(
      `[data-test="${config.testId}"]`
    );
    const input = component?.querySelector<HTMLInputElement>("input");
    const root = component?.closest<HTMLElement>(".personal-details__field");
    if (!component || !input || !root) return;
    snapshotElement(input, snapshots, [
      "inputmode",
      "maxlength",
      "placeholder",
      "aria-label",
    ]);
    input.inputMode = "numeric";
    input.maxLength = 10;
    const label =
      component.querySelector<HTMLElement>("label")?.textContent?.trim() ?? "";
    const { min, max, start } = schoolDateBounds(field);
    const removePicker = installLifeClassicDatepicker(root, input, {
      locale: context.locale,
      scopeSelector: ".personal-details__field",
      bounds: { min, max },
      defaultDate: start,
      parse: parseLifeClassicBirth,
      format: formatLifeClassicBirth,
      calendarLabel: label,
      footerText: config.footer ? () => config.footer ?? "" : undefined,
      viewportBottom: () => scope.ownerDocument.defaultView?.innerHeight,
    });
    const wrapper = component.querySelector<HTMLElement>(
      ".ds-base-input__wrapper"
    );
    // The calendar icon sits outside the input's parent; source opens on it.
    const openFromIcon = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element) || target === input) return;
      input.focus({ preventScroll: true });
      input.click();
    };
    // Source CalendarQC manual input: DD/MM/YYYY mask, placeholder on focus.
    const onInput = () => {
      const edit = formatLifeClassicBirthEdit(
        input.value,
        input.selectionStart ?? input.value.length,
        input.selectionEnd ?? input.value.length
      );
      if (input.value !== edit.value) input.value = edit.value;
      if (input.ownerDocument.activeElement === input)
        input.setSelectionRange(edit.start, edit.end);
      if (!schoolDateError(field, input.value, context.locale))
        clearSchoolFieldError(component, snapshots);
    };
    const onChange = () => {
      if (!schoolDateError(field, input.value, context.locale))
        clearSchoolFieldError(component, snapshots);
    };
    const onFocus = () => {
      input.placeholder = "DD/MM/YYYY";
    };
    const onBlur = () => {
      input.placeholder = " ";
    };
    wrapper?.addEventListener("click", openFromIcon);
    input.addEventListener("input", onInput);
    input.addEventListener("change", onChange);
    input.addEventListener("focus", onFocus);
    input.addEventListener("blur", onBlur);
    cleanups.push(() => {
      wrapper?.removeEventListener("click", openFromIcon);
      input.removeEventListener("input", onInput);
      input.removeEventListener("change", onChange);
      input.removeEventListener("focus", onFocus);
      input.removeEventListener("blur", onBlur);
      removePicker();
    });
  });
  return () => cleanups.splice(0).forEach(cleanup => cleanup());
}

/** Source emailValidator: required + unanchored format regex, "Invalid format". */
export const SCHOOL_EMAIL_PATTERN =
  /[A-Za-z0-9_\-.]+@[A-Za-z0-9_\-.]+\.[A-Za-z]{2,4}/;

export function schoolEmailError(value: string, locale: SchoolLocale): string {
  const messages = schoolPortalMessages(locale);
  if (!value.trim()) return messages.fillField;
  return SCHOOL_EMAIL_PATTERN.test(value) ? "" : messages.invalidPhone;
}

/** Returns true when every source rule passes (Vuelidate $validate()). */
function validateSchoolPersonalDetails(
  scope: HTMLElement,
  locale: SchoolLocale,
  snapshots: Map<Element, ElementSnapshot>,
  createdErrors: HTMLElement[]
): boolean {
  const messages = schoolPortalMessages(locale);
  let valid = true;
  const requiredFields: Array<[string, string]> = [
    ["personal-details-parent-full-name-input", messages.fillField],
    ["personal-details-parent-date-of-birth-input", messages.fillField],
    ["personal-details-qatar-id-input", messages.fillField],
    ["personal-details-qatar-id-expiry-date-input", messages.fillField],
    ["personal-details-child-full-name-input", messages.fillField],
    ["personal-details-child-date-of-birth-input", messages.fillField],
    ["personal-details-institute-name-input", messages.fillField],
    ["personal-details-email-input-input", messages.fillField],
  ];
  const dateFields = new Map(
    (Object.keys(SCHOOL_DATE_FIELDS) as SchoolDateField[]).map(
      field => [SCHOOL_DATE_FIELDS[field].testId, field] as const
    )
  );
  for (const [testId, fillMessage] of requiredFields) {
    const field = scope.querySelector<HTMLElement>(`[data-test="${testId}"]`);
    if (!field) continue;
    const control = controlInside(field);
    const dateField = dateFields.get(testId);
    let message = fillMessage;
    if (testId === "personal-details-qatar-id-input") {
      message = schoolQidError(controlValue(control), locale);
      clearSchoolFieldError(field, snapshots);
      if (!message) continue;
    } else if (testId === "personal-details-email-input-input") {
      message = schoolEmailError(controlValue(control), locale);
      clearSchoolFieldError(field, snapshots);
      if (!message) continue;
    } else if (dateField) {
      message = schoolDateError(dateField, controlValue(control), locale);
      if (!message) {
        clearSchoolFieldError(field, snapshots);
        continue;
      }
      // A different message may replace a previous one (e.g. empty → age).
      clearSchoolFieldError(field, snapshots);
    } else if (controlValue(control).trim()) {
      clearSchoolFieldError(field, snapshots);
      continue;
    }
    valid = false;
    markSchoolFieldError(field, message, createdErrors, snapshots);
  }

  const phone = scope.querySelector<HTMLElement>(
    '[data-test="personal-details-phone-input"]'
  );
  if (!phone) return valid;
  const phoneInput = phone.querySelector<HTMLInputElement>(
    '[data-test="personal-details-phone-input-input"]'
  );
  snapshotElement(phone, snapshots);
  const phoneBase = phone.querySelector<HTMLElement>(".ds-base-input");
  const phoneInputWrapper = phone.querySelector<HTMLElement>(
    ".ds-base-input__wrapper"
  );
  for (const element of [phoneBase, phoneInputWrapper]) {
    if (element) snapshotElement(element, snapshots);
  }
  if (phoneInput && isCompleteProductPhone("school", phoneInput.value)) {
    clearSchoolFieldError(phone, snapshots);
    return valid;
  }
  phone.classList.add("ds-base-phone-input--error");
  phoneInputWrapper?.classList.add("ds-base-input__wrapper--error");
  const country = phone.querySelector<HTMLElement>(
    ".ds-base-phone-input__country-select"
  );
  if (country) {
    snapshotElement(country, snapshots);
    country.classList.add("ds-base-phone-input__country-select--error");
  }
  if (phoneInput && !phone.querySelector("ul.ds-errors-list")) {
    const list = phone.ownerDocument.createElement("ul");
    list.className = "ds-errors-list text-small-regular";
    list.dataset.schoolLocalError = "true";
    const item = phone.ownerDocument.createElement("li");
    item.className = "ds-errors-list__item";
    item.dataset.schoolLocalError = "true";
    item.textContent = messages.invalidPhone;
    list.append(item);
    phoneBase?.append(list);
    createdErrors.push(list);
  }
  return false;
}

function installSchoolPersonalDetails(
  scope: HTMLElement,
  context: SchoolControlContext,
  cleanups: Array<() => void>
): () => void {
  const snapshots = new Map<Element, ElementSnapshot>();
  const createdErrors: HTMLElement[] = [];
  localizeSchoolPersonalDetails(scope, context.locale, snapshots);
  const controls = Array.from(
    scope.querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >("input, textarea, select")
  );
  const ordinaryTextStates = controls.flatMap(control => {
    if (
      isSchoolSensitiveControl(control) ||
      !(
        control instanceof HTMLInputElement ||
        control instanceof HTMLTextAreaElement
      )
    )
      return [];
    return [
      {
        field: control,
        initialValue: control.value,
        initiallyReadOnly: control.readOnly,
      },
    ];
  });
  controls.forEach(control => {
    snapshotElement(control, snapshots, [
      "disabled",
      "readonly",
      "aria-disabled",
      "autocomplete",
      "data-private",
      "data-hj-suppress",
      "data-local-phone",
      "maxlength",
    ]);
    setLocalSchoolControl(control);
  });
  // Source InputQC max-length 11; typed value stays in this DOM only and is
  // cleared on leave. Live re-check once an error is shown (Vuelidate dirty).
  const qidInput = scope.querySelector<HTMLInputElement>(SCHOOL_QID_SELECTOR);
  const onQidInput = () => {
    if (!qidInput) return;
    const base = qidInput.closest(".ds-base-input");
    if (!base?.querySelector("ul.ds-errors-list")) return;
    const message = schoolQidError(qidInput.value, context.locale);
    clearSchoolFieldError(qidInput, snapshots);
    if (message)
      markSchoolFieldError(qidInput, message, createdErrors, snapshots);
  };
  if (qidInput) {
    qidInput.maxLength = 11;
    qidInput.addEventListener("input", onQidInput);
    cleanups.push(() => qidInput.removeEventListener("input", onQidInput));
  }
  // Source-native Qatar mask: dark "+974 " value plus grey "0000 0000"
  // placeholder letters. Not marked data-local-phone, so OriginalFlow's generic
  // phone pass leaves it alone. Digits stay in this DOM only.
  const phoneInput = scope.querySelector<HTMLInputElement>(
    SCHOOL_PHONE_SELECTOR
  );
  const phoneField = scope.querySelector<HTMLElement>(
    '[data-test="personal-details-phone-input"]'
  );
  // Snapshotted with the other controls above; restored by restoreSnapshots.
  phoneInput?.removeAttribute("data-local-phone");
  const phoneControl = phoneInput
    ? installHomePhoneInput(phoneInput, context.locale, () => {
        if (phoneField) clearSchoolFieldError(phoneField, snapshots);
      })
    : null;
  const removeDatepickers = installSchoolDatepickers(scope, context, snapshots);
  const agreementInput = scope.querySelector<HTMLInputElement>(
    'input[data-test="personal-details-agreement-checkbox"]'
  );
  const agreementInitial = agreementInput?.checked ?? false;

  // Source store prefill: values accepted by an earlier Continue (RAM only).
  const saved = getSchoolFlowDetails(context.locale);
  if (saved) {
    for (const [key, testId] of SCHOOL_DETAIL_FIELDS) {
      const field = scope.querySelector(`[data-test="${testId}"]`);
      const control = field ? controlInside(field) : null;
      if (
        control instanceof HTMLInputElement ||
        control instanceof HTMLTextAreaElement
      )
        control.value = saved[key];
    }
    if (saved.phone) phoneControl?.setValue(saved.phone);
    if (agreementInput) agreementInput.checked = saved.agreement;
  }
  const removeAgreementIcon = agreementInput
    ? installSchoolCheckboxIcon(agreementInput)
    : () => {};

  const collectDetails = (): SchoolFlowDetails => {
    const read = (testId: string) => {
      const field = scope.querySelector(`[data-test="${testId}"]`);
      return field ? controlValue(controlInside(field)).trim() : "";
    };
    const details = Object.fromEntries(
      SCHOOL_DETAIL_FIELDS.map(([key, testId]) => [key, read(testId)])
    ) as Omit<SchoolFlowDetails, "phone" | "agreement">;
    return {
      ...details,
      phone: phoneInput?.value.trim() ?? "",
      agreement: agreementInput?.checked ?? false,
    };
  };
  const gate = scope.querySelector<HTMLButtonElement>(
    'button[data-original-flow-gate], button[data-local-action="preview-only"]'
  );
  const gateDisabled = gate?.disabled ?? false;
  const gateAriaDisabled = gate?.getAttribute("aria-disabled") ?? null;
  if (gate) {
    // Source renders Continue as an enabled primary button; clicking an
    // incomplete form shows the captured inline errors (no submission).
    gate.disabled = false;
    gate.removeAttribute("aria-disabled");
  }

  const query = sourceSearchForRoute(context, scope);
  const click = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const back = target.closest<HTMLElement>(
      '[data-test="personal-details-back"]'
    );
    if (back && scope.contains(back)) {
      event.preventDefault();
      event.stopPropagation();
      context.navigate(schoolBackPath(context.locale, query));
      return;
    }

    const accordionButton = target.closest<HTMLButtonElement>(
      "button.what-covered-accordion__button"
    );
    if (accordionButton && scope.contains(accordionButton)) {
      event.preventDefault();
      event.stopPropagation();
      const list = accordionButton.closest(".what-covered-accordion__list");
      list
        ?.querySelectorAll<HTMLElement>(
          ".what-covered-accordion__item, .what-covered-accordion__content, .what-covered-accordion__icon svg"
        )
        .forEach(element => snapshotElement(element, snapshots));
      toggleSchoolCoverageItem(accordionButton);
      return;
    }

    const gateTarget = target.closest<HTMLElement>(
      '[data-original-flow-gate], button[data-local-action="preview-only"]'
    );
    if (gateTarget && scope.contains(gateTarget)) {
      event.preventDefault();
      event.stopPropagation();
      if (
        validateSchoolPersonalDetails(
          scope,
          context.locale,
          snapshots,
          createdErrors
        )
      ) {
        // Source: setPersonalDetails(store) then router push QUOTE.
        saveSchoolFlowDetails(context.locale, collectDetails());
        context.navigate(schoolQuotePath(context.locale, query));
      }
    }
  };
  addListener(scope, "click", click, true, cleanups);

  return () => {
    createdErrors.forEach(error => error.remove());
    phoneControl?.cleanup();
    removeDatepickers();
    removeAgreementIcon();
    if (agreementInput) agreementInput.checked = agreementInitial;
    for (const state of ordinaryTextStates) {
      if (!state.initiallyReadOnly && state.field.value !== state.initialValue)
        state.field.value = "";
    }
    if (gate) {
      gate.disabled = gateDisabled;
      if (gateAriaDisabled === null) gate.removeAttribute("aria-disabled");
      else gate.setAttribute("aria-disabled", gateAriaDisabled);
    }
    restoreSnapshots(snapshots);
  };
}

function installSchoolRecoveredNavigation(
  scope: HTMLElement,
  context: SchoolControlContext,
  cleanups: Array<() => void>
): () => void {
  const nextTriggers = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-original-flow-next]")
  );
  if (nextTriggers.length === 0) return () => {};

  const click = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLElement>("[data-original-flow-next]");
    if (!trigger || !scope.contains(trigger)) return;
    const route = trigger.dataset.originalFlowNext?.trim();
    if (!route) return;
    event.preventDefault();
    event.stopPropagation();
    const targetPath = route.startsWith("/")
      ? route
      : `/${context.locale}/${route}`;
    const query = schoolQuerySuffix(sourceSearchForRoute(context, scope));
    context.navigate(`${targetPath}${query}`);
  };
  addListener(scope, "click", click, true, cleanups);
  return () => {};
}

function installSchoolRecoveredRateTable(
  scope: HTMLElement,
  cleanups: Array<() => void>
): () => void {
  const modal = scope.querySelector<HTMLElement>(
    '[data-sf-action="rate-table"]'
  );
  if (!modal) return () => {};

  const snapshots = new Map<Element, ElementSnapshot>();
  snapshotElement(modal, snapshots, ["aria-hidden"]);
  const openTriggers = Array.from(
    scope.querySelectorAll<HTMLElement>('[data-sf-action="open-rate-table"]')
  );
  const closeTriggers = Array.from(
    modal.querySelectorAll<HTMLElement>(
      'button.qic-modal-close, [data-sf-action="close-modal"]'
    )
  );

  const setOpen = (open: boolean) => {
    modal.classList.toggle("is-hidden", !open);
    modal.setAttribute("aria-hidden", String(!open));
  };
  const open = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
  };
  const close = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    setOpen(false);
  };
  openTriggers.forEach(trigger =>
    addListener(trigger, "click", open, true, cleanups)
  );
  closeTriggers.forEach(trigger =>
    addListener(trigger, "click", close, true, cleanups)
  );
  addListener(
    modal,
    "click",
    event => {
      if (event.target === modal) close(event);
    },
    true,
    cleanups
  );
  addListener(
    scope.ownerDocument,
    "keydown",
    event => {
      if (
        event instanceof KeyboardEvent &&
        event.key === "Escape" &&
        !modal.classList.contains("is-hidden")
      )
        close(event);
    },
    true,
    cleanups
  );

  return () => restoreSnapshots(snapshots);
}

/**
 * Install only school-specific, local DOM behavior on an already-rendered source
 * fragment. This adapter never sends, stores, or reads customer data and never
 * enables sensitive identity, document, authentication, payment, or upload fields.
 *
 * Public quote inputs/calendar remain ordinary local controls; the personal-data
 * gate intentionally stays inert and reproduces only the captured empty errors.
 */
export function installSchoolControls(
  root: HTMLElement,
  context: SchoolControlContext
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();

  const scope = flowScope(root);
  const cleanups: Array<() => void> = [];
  const childCleanups: Array<() => void> = [];
  const localeSnapshots = new Map<Element, ElementSnapshot>();
  snapshotElement(scope, localeSnapshots, ["lang", "dir"]);
  scope.setAttribute("lang", context.locale);
  scope.setAttribute("dir", context.locale === "ar" ? "rtl" : "ltr");
  let restoreCalendar = () => {};
  let restorePersonal = () => {};
  let restoreRecoveredNavigation = () => {};
  let restoreRecoveredRateTable = () => {};
  let restoreQuote = () => {};

  if (isAboutFlow(scope, context.route)) {
    restoreCalendar = installSchoolCalendar(scope, childCleanups);
  }
  if (isQuoteFlow(scope, context.route)) {
    const query = schoolQuerySuffix(sourceSearchForRoute(context, scope));
    const details = getSchoolFlowDetails(context.locale);
    if (!details) {
      // Source QUOTE guard: without accepted personal details return to them.
      context.navigate(schoolPersonalDetailsPath(context.locale, query));
    } else {
      restoreQuote = installSchoolQuote(scope, {
        locale: context.locale,
        query,
        details,
        navigateBack: () =>
          context.navigate(schoolPersonalDetailsPath(context.locale, query)),
        onNotice: context.onNotice,
      });
    }
  } else if (isPersonalDetailsFlow(scope, context.route)) {
    restorePersonal = installSchoolPersonalDetails(
      scope,
      context,
      childCleanups
    );
  }
  if (isRecoveredLandingFlow(scope)) {
    restoreRecoveredNavigation = installSchoolRecoveredNavigation(
      scope,
      context,
      childCleanups
    );
  }
  if (isRecoveredRateTableFlow(scope)) {
    restoreRecoveredRateTable = installSchoolRecoveredRateTable(
      scope,
      childCleanups
    );
  }

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    childCleanups.forEach(remove => remove());
    restoreQuote();
    restorePersonal();
    restoreCalendar();
    restoreRecoveredNavigation();
    restoreRecoveredRateTable();
    cleanups.forEach(remove => remove());
    restoreSnapshots(localeSnapshots);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}

export { SCHOOL_LEVELS, type SchoolLevel };
