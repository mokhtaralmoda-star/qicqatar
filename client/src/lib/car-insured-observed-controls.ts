import { getCarQuoteState, patchCarQuoteState } from "./car-quote-state";
import {
  formatLifeClassicBirth,
  formatLifeClassicBirthEdit,
  parseLifeClassicBirth,
} from "./life-classic-date-rules";
import { installLifeClassicDatepicker } from "./life-classic-datepicker";

export type ObservedInsuredCompanyLocale = "ar" | "en";

export type ObservedInsuredCompanyControlsContext = {
  locale: ObservedInsuredCompanyLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
  /** Optional parent registry check; navigate is never called when it returns false. */
  isRouteRegistered?: (path: string) => boolean;
};

type ObservedFieldName =
  | "companyName"
  | "expiry"
  | "gender"
  | "fullName"
  | "email"
  | "vin";
type ObservedBranch = "company" | "personal";
type ObservedField = HTMLInputElement;

const CURRENT_ROUTE = "car-insurance/flow/insured-info";
const NEXT_ROUTE = "car-insurance/flow/policy-date";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]{2,}$/;
const VIN_ALLOWED = /^[A-Z0-9]+$/i;
const VIN_LENGTH = 17;
const EXPIRY_MAX_YEARS = 25;
const MONTHS = {
  en: [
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
  ],
  ar: [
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
  ],
} as const;
const VIN_INAPPROPRIATE_LETTERS = /[IOQ]/i;

const COPY = {
  ar: {
    required: "املأ الحقل",
    invalidFormat: "حقل غير صحيح",
    docExpired: "الوثيقة منتهية الصلاحية",
    expiryLabel: "تاريخ صلاحية البطاقة القطرية",
    vinLength: "يجب أن يتكون من 17 رمز",
    vinFormat: "إستخدم رقما وحرفا لاتينيا على الأقل\nلا تستخدم الرموز",
    vinLetters: "لا يمكن أن يحتوي رقم القاعدة على الأحرف I أو O أو Q",
    noSubmit:
      "تم إيقاف الإرسال المحلي؛ لم تُرسل بيانات الشركة أو السيارة إلى الخدمة الأصلية.",
    routeMissing: "الخطوة التالية غير متاحة في هذه المعاينة المحلية.",
  },
  en: {
    required: "Fill in the field",
    invalidFormat: "Invalid format",
    docExpired: "Document expired",
    expiryLabel: "QID expiry date",
    vinLength: "It has to consist of 17 symbols",
    vinFormat:
      "Use at least one Latin letter and one digit without special characters",
    vinLetters: "Chassis number can't contain the letters I, O, or Q",
    noSubmit:
      "Local submission is disabled; no company or car data was sent to the original service.",
    routeMissing: "The next step is not available in this local preview.",
  },
} as const;

const installedRoots = new WeakMap<HTMLElement, () => void>();

function cleanRoute(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

function isObservedRoute(route: string): boolean {
  return cleanRoute(route) === CURRENT_ROUTE;
}

function mainFor(root: HTMLElement): HTMLElement | null {
  const selector =
    'main[data-original-flow-product="car"][data-product-id="car-flow-insured-info"][data-source-provenance="observed"]:is([data-source-branch="company"],[data-source-branch="personal"])';
  return root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
}
function branchOf(main: HTMLElement): ObservedBranch {
  return main.dataset.sourceBranch === "personal" ? "personal" : "company";
}
function fieldsOf(branch: ObservedBranch): ObservedFieldName[] {
  return branch === "personal"
    ? ["expiry", "gender", "fullName", "email", "vin"]
    : ["companyName", "email", "vin"];
}

function field(
  main: HTMLElement,
  name: ObservedFieldName
): ObservedField | null {
  return main.querySelector<ObservedField>(`[data-local-field="${name}"]`);
}

function fieldRoot(input: ObservedField): HTMLElement | null {
  return input.closest<HTMLElement>(".ds-base-input");
}

function fieldWrapper(input: ObservedField): HTMLElement | null {
  return (
    fieldRoot(input)?.querySelector<HTMLElement>(".ds-base-input__wrapper") ??
    null
  );
}

function fieldLabel(input: ObservedField): HTMLElement | null {
  return (
    fieldRoot(input)?.querySelector<HTMLElement>(".ds-base-input__label") ??
    null
  );
}

function fieldError(input: ObservedField): HTMLElement | null {
  return (
    fieldRoot(input)?.querySelector<HTMLElement>(
      `[data-local-error-for="${input.dataset.localField ?? ""}"]`
    ) ?? null
  );
}

function updateVisualState(input: ObservedField): void {
  const wrapper = fieldWrapper(input);
  const filled = input.value.length > 0;
  wrapper?.classList.toggle("ds-base-input__wrapper--filled", filled);
  input.classList.toggle("ds-base-input__field--filled", filled);
}

function updateFocusState(input: ObservedField, focused: boolean): void {
  fieldWrapper(input)?.classList.toggle(
    "ds-base-input__wrapper--focus",
    focused
  );
  input.classList.toggle("ds-base-input__field--focus", focused);
}

function setError(input: ObservedField, message: string): void {
  const root = fieldRoot(input);
  const wrapper = fieldWrapper(input);
  const label = fieldLabel(input);
  input.setCustomValidity(message);
  wrapper?.classList.toggle("ds-base-input__wrapper--error", Boolean(message));
  label?.classList.toggle("ds-base-input__label--error", Boolean(message));
  if (!root) return;
  fieldError(input)?.remove();
  if (!message) return;
  // Source ErrorsList markup (red, start-aligned), same as the other car pages.
  const list = document.createElement("ul");
  list.className = "ds-errors-list text-small-regular";
  list.dataset.localErrorFor = input.dataset.localField ?? "";
  list.setAttribute("data-v-71767c25", "");
  const item = document.createElement("li");
  item.className = "ds-errors-list__item";
  item.setAttribute("data-v-71767c25", "");
  item.textContent = message;
  list.append(item);
  root.append(list);
}
function clearError(input: ObservedField): void {
  setError(input, "");
}

/** Public source email regex, with no locally invented domain list. */
export function isObservedInsuredEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

/** Source EmailInputQC character normalization without domain suggestions. */
export function normalizeObservedInsuredEmail(value: string): string {
  let normalized = value.replace(/[^A-Za-z0-9_\-.@+]/g, "");
  if (normalized.startsWith("@") || normalized.startsWith("."))
    normalized = normalized.slice(1);
  const parts = normalized.split("@");
  if (parts.length > 2)
    normalized = `${parts[0]}@${parts.slice(1).join("").replace(/@/g, "")}`;
  return normalized
    .replace(/\.{2,}/g, ".")
    .replace(/\.@/g, "@")
    .replace(/@\./g, "@");
}

/** Source VIN mask normalization: uppercase A-Z/0-9 and at most 17 symbols. */
export function normalizeObservedInsuredVin(value: string): string {
  return value
    .replace(/[^A-Za-z0-9]/g, "")
    .toUpperCase()
    .slice(0, VIN_LENGTH);
}

export function observedInsuredVinError(
  value: string,
  locale: ObservedInsuredCompanyLocale
): string | null {
  const copy = COPY[locale];
  if (!value) return copy.required;
  if (!VIN_ALLOWED.test(value)) return copy.vinFormat;
  if (value.length !== VIN_LENGTH) return copy.vinLength;
  if (!/[A-Z]/i.test(value) || !/\d/.test(value)) return copy.vinFormat;
  if (VIN_INAPPROPRIATE_LETTERS.test(value)) return copy.vinLetters;
  return null;
}

function validateCompany(
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale
): boolean {
  const value = input.value.trim();
  const error = !value
    ? COPY[locale].required
    : value.length > 60
      ? COPY[locale].invalidFormat
      : null;
  setError(input, error ?? "");
  return !error;
}

/** Source display after picking/blur: "28 Nov 2026" / "‏28 نوفمبر 2026". */
export function formatObservedExpiry(
  date: Date,
  locale: ObservedInsuredCompanyLocale
): string {
  const text = `${date.getDate()} ${MONTHS[locale][date.getMonth()]} ${date.getFullYear()}`;
  return locale === "ar" ? `\u200f${text}` : text;
}
/** Accepts the editable DD/MM/YYYY form and the formatted display form. */
export function parseObservedExpiry(value: string): Date | null {
  const plain = parseLifeClassicBirth(value);
  if (plain) return plain;
  const match = value
    .replace(/\u200f/g, "")
    .trim()
    .match(/^(\d{1,2}) (\S+) (\d{4})$/);
  if (!match) return null;
  const month = [...MONTHS.en, ...MONTHS.ar].findIndex(
    name => name === match[2]
  );
  if (month < 0) return null;
  const date = new Date(Number(match[3]), month % 12, Number(match[1]));
  return date.getMonth() === month % 12 && date.getDate() === Number(match[1])
    ? date
    : null;
}
function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}
/** Expiry must be a real date that is not in the past (source qic.error.doc_expired). */
export function observedInsuredExpiryError(
  value: string,
  locale: ObservedInsuredCompanyLocale,
  today: Date = startOfToday()
): string | null {
  if (!value.trim()) return COPY[locale].required;
  const date = parseObservedExpiry(value);
  if (!date) return COPY[locale].required;
  if (date.getTime() < today.getTime()) return COPY[locale].docExpired;
  if (date.getTime() > expiryBounds(today).max.getTime())
    return COPY[locale].invalidFormat;
  return null;
}
/** Calendar bounds: from today up to EXPIRY_MAX_YEARS ahead. */
export function expiryBounds(today: Date = startOfToday()): {
  min: Date;
  max: Date;
} {
  return {
    min: today,
    max: new Date(
      today.getFullYear() + EXPIRY_MAX_YEARS,
      today.getMonth(),
      today.getDate()
    ),
  };
}
function validateExpiry(
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale
): boolean {
  const error = observedInsuredExpiryError(input.value, locale);
  setError(input, error ?? "");
  return !error;
}
/** Source full-name mask: letters, spaces, dash and apostrophe only. */
export function normalizeObservedFullName(value: string): string {
  return value.replace(/[^\p{L}\p{M} '\-]/gu, "");
}
function validateRequired(
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale
): boolean {
  const error = input.value.trim() ? null : COPY[locale].required;
  setError(input, error ?? "");
  return !error;
}
function validateEmail(
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale
): boolean {
  const value = input.value.trim();
  const error = !value
    ? COPY[locale].required
    : isObservedInsuredEmail(value)
      ? null
      : COPY[locale].invalidFormat;
  setError(input, error ?? "");
  return !error;
}

function validateVin(
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale
): boolean {
  const error = observedInsuredVinError(input.value, locale);
  setError(input, error ?? "");
  return !error;
}

function enforceCivilIdDisabled(main: HTMLElement): void {
  const civil = main.querySelector<HTMLInputElement>(
    '[data-test="insured-info-userid"]'
  );
  if (!civil) return;
  // Prefilled from the RAM-only value typed on more-details (never stored/sent).
  civil.value = getCarQuoteState().qid ?? "";
  civil.disabled = true;
  civil.setAttribute("aria-disabled", "true");
  civil
    .closest<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.add("ds-base-input__wrapper--disabled");
}

function modal(main: HTMLElement, name: string): HTMLElement | null {
  return main.querySelector<HTMLElement>(
    `[data-local-modal="${CSS.escape(name)}"]`
  );
}

function openModal(main: HTMLElement, name: string): void {
  const target = modal(main, name);
  if (!target) return;
  target.hidden = false;
  target.setAttribute("aria-hidden", "false");
}

function closeModal(main: HTMLElement, name: string): void {
  const target = modal(main, name);
  if (!target) return;
  target.hidden = true;
  target.setAttribute("aria-hidden", "true");
}

function installFieldListeners(
  main: HTMLElement,
  input: ObservedField,
  listeners: Array<() => void>
): void {
  const add = (type: string, handler: EventListener) => {
    input.addEventListener(type, handler);
    listeners.push(() => input.removeEventListener(type, handler));
  };
  const onFocus = () => {
    updateFocusState(input, true);
    clearError(input);
  };
  const onBlur = () => updateFocusState(input, false);
  const onInput = () => {
    if (input.dataset.localField === "email") {
      const normalized = normalizeObservedInsuredEmail(input.value);
      if (normalized !== input.value) input.value = normalized;
    }
    if (input.dataset.localField === "expiry" && /^[\d/]*$/.test(input.value)) {
      const edit = formatLifeClassicBirthEdit(
        input.value,
        input.selectionStart ?? input.value.length,
        input.selectionEnd ?? input.value.length
      );
      if (input.value !== edit.value) input.value = edit.value;
      if (input.ownerDocument.activeElement === input)
        input.setSelectionRange(edit.start, edit.end);
    }
    if (input.dataset.localField === "fullName") {
      const normalized = normalizeObservedFullName(input.value);
      if (normalized !== input.value) input.value = normalized;
    }
    if (input.dataset.localField === "vin") {
      const normalized = normalizeObservedInsuredVin(input.value);
      if (normalized !== input.value) input.value = normalized;
    }
    updateVisualState(input);
    clearError(input);
  };
  add("focus", onFocus);
  add("blur", onBlur);
  add("input", onInput);
  updateVisualState(input);
  void main;
}

function isRevealed(main: HTMLElement): boolean {
  return main.dataset.localExtraRevealed === "true";
}
function revealExtra(main: HTMLElement): void {
  main.dataset.localExtraRevealed = "true";
  main
    .querySelectorAll<HTMLElement>('[data-local-reveal="personal-extra"]')
    .forEach(node => {
      node.hidden = false;
      node.style.removeProperty("display");
    });
}
/**
 * Returns true only when the page may move on. Like the source, the first valid
 * Continue of an unknown individual reveals Gender + Full name (both empty and
 * flagged) instead of navigating.
 */
function validateAll(
  main: HTMLElement,
  locale: ObservedInsuredCompanyLocale
): boolean {
  enforceCivilIdDisabled(main);
  const personal = branchOf(main) === "personal";
  const first = field(main, personal ? "expiry" : "companyName");
  const email = field(main, "email");
  const vin = field(main, "vin");
  if (!first || !email || !vin) return false;
  const firstValid = personal
    ? validateExpiry(first, locale)
    : validateCompany(first, locale);
  const gender = personal ? field(main, "gender") : null;
  const fullName = personal ? field(main, "fullName") : null;
  const extraShown = personal && isRevealed(main);
  const genderValid =
    extraShown && gender ? validateRequired(gender, locale) : true;
  const nameValid =
    extraShown && fullName ? validateRequired(fullName, locale) : true;
  const emailValid = validateEmail(email, locale);
  const vinValid = !vin.value ? true : validateVin(vin, locale);
  const valid =
    firstValid && genderValid && nameValid && emailValid && vinValid;
  if (valid && personal && !extraShown && gender && fullName) {
    revealExtra(main);
    validateRequired(gender, locale);
    validateRequired(fullName, locale);
    return false;
  }
  return valid;
}
/** Source-like Male/Female dropdown for the readonly Gender input. */
function installGender(
  main: HTMLElement,
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale,
  listeners: Array<() => void>
): void {
  const select = input.closest<HTMLElement>(".ds-base-select");
  if (!select) return;
  input.disabled = false;
  input.removeAttribute("aria-disabled");
  const options = (select.dataset.localGenderOptions ?? "").split("|");
  const arrow = select.querySelector<SVGElement>(".ds-base-select__arrow");
  let popup: HTMLElement | null = null;
  const close = () => {
    popup?.remove();
    popup = null;
    arrow?.classList.remove("ds-base-select__arrow--active");
    updateFocusState(input, false);
  };
  const choose = (label: string) => {
    input.value = label;
    updateVisualState(input);
    clearError(input);
    close();
  };
  const open = () => {
    if (popup) return close();
    const next = document.createElement("div");
    next.className = `ds-base-dropdown ds-base-select__dropdown${locale === "ar" ? " ds-base-dropdown--rtl" : ""}`;
    next.dataset.test = "insured-info-gender-dropdown";
    next.style.setProperty("--v2f8120d8", `${options.length * 49 + 1}px`);
    next.style.marginTop = "4px";
    next.style.marginBottom = "-5px";
    const inner = document.createElement("div");
    inner.className = "ds-base-dropdown__inner";
    options.forEach((label, index) => {
      const row = document.createElement("div");
      row.className =
        "ds-dropdown-option text-small-medium ds-base-dropdown__option ds-base-dropdown__option--divider";
      row.dataset.test = `DropdownOptionQC-${index}`;
      row.setAttribute("role", "option");
      const innerSpan = document.createElement("span");
      innerSpan.className = "ds-dropdown-option__inner";
      const text = document.createElement("span");
      text.className = "ds-dropdown-option__label";
      text.textContent = label;
      innerSpan.append(text);
      row.append(innerSpan);
      row.addEventListener("click", event => {
        event.stopPropagation();
        choose(label);
      });
      inner.append(row);
    });
    next.append(inner);
    select.append(next);
    popup = next;
    arrow?.classList.add("ds-base-select__arrow--active");
    updateFocusState(input, true);
    clearError(input);
  };
  const wrapper = fieldWrapper(input);
  const onWrapperClick = () => open();
  const onOutside = (event: Event) => {
    const target = event.target;
    if (popup && target instanceof Node && !select.contains(target)) close();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") close();
    else if (
      event.target === input &&
      (event.key === "Enter" || event.key === " " || event.key === "ArrowDown")
    ) {
      event.preventDefault();
      if (!popup) open();
    }
  };
  wrapper?.addEventListener("click", onWrapperClick);
  document.addEventListener("pointerdown", onOutside, true);
  input.addEventListener("keydown", onKey);
  listeners.push(() => {
    wrapper?.removeEventListener("click", onWrapperClick);
    document.removeEventListener("pointerdown", onOutside, true);
    input.removeEventListener("keydown", onKey);
    close();
  });
  void main;
}
/** Calendar-icon picker and mask for the individual QID expiry date. */
function installExpiry(
  main: HTMLElement,
  input: ObservedField,
  locale: ObservedInsuredCompanyLocale,
  listeners: Array<() => void>
): void {
  const calendar = input.closest<HTMLElement>(".ds-base-calendar");
  // vue-datepicker forces `.dp__main * { direction: var(--dp-direction, ltr) }`.
  calendar?.style.setProperty(
    "--dp-direction",
    locale === "ar" ? "rtl" : "ltr"
  );
  // The generic preview layer disables date-like names; this field is the
  // source's editable QID expiry input.
  input.disabled = false;
  input.removeAttribute("aria-disabled");
  input.autocomplete = "off";
  input.inputMode = "numeric";
  input.maxLength = 10;
  // Source: the field shows "28 Nov 2026" when idle and DD/MM/YYYY while editing.
  const toEditable = () => {
    const date = parseObservedExpiry(input.value);
    if (date && !/^\d{2}\/\d{2}\/\d{4}$/.test(input.value))
      input.value = formatLifeClassicBirth(date);
  };
  const onFocus = () => {
    input.placeholder = "DD/MM/YYYY";
  };
  const onBlur = () => {
    if (!input.value) input.placeholder = " ";
    const date = parseObservedExpiry(input.value);
    if (date) input.value = formatObservedExpiry(date, locale);
    updateVisualState(input);
  };
  // Gender + Full name appear as soon as the expiry date is a valid date.
  const revealOnValid = () => {
    if (
      !isRevealed(main) &&
      observedInsuredExpiryError(input.value, locale) === null
    )
      revealExtra(main);
  };
  input.addEventListener("input", revealOnValid);
  input.addEventListener("change", revealOnValid);
  input.addEventListener("blur", revealOnValid);
  input.addEventListener("focus", onFocus);
  input.addEventListener("blur", onBlur);
  input.addEventListener("pointerdown", toEditable);
  input.addEventListener("keydown", toEditable);
  const wrapper = fieldWrapper(input);
  // The calendar icon sits outside the input; the source opens the picker on it.
  const onWrapperClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || target === input) return;
    if (target.closest(".insured-info__date-hint")) return;
    input.focus({ preventScroll: true });
    input.click();
  };
  wrapper?.addEventListener("click", onWrapperClick);
  const today = startOfToday();
  const removePicker = installLifeClassicDatepicker(main, input, {
    locale,
    scopeSelector: 'main[data-product-id="car-flow-insured-info"]',
    bounds: expiryBounds(today),
    defaultDate: today,
    parse: parseObservedExpiry,
    format: date => formatObservedExpiry(date, locale),
    calendarLabel: COPY[locale].expiryLabel,
  });
  listeners.push(() => {
    input.removeEventListener("input", revealOnValid);
    input.removeEventListener("change", revealOnValid);
    input.removeEventListener("blur", revealOnValid);
    input.removeEventListener("focus", onFocus);
    input.removeEventListener("blur", onBlur);
    input.removeEventListener("pointerdown", toEditable);
    input.removeEventListener("keydown", toEditable);
    wrapper?.removeEventListener("click", onWrapperClick);
    removePicker();
  });
}
/**
 * Install only local behavior for the observed company branch. It never imports
 * the source app, performs lookup/fetch/storage, or submits a form.
 */
export function installObservedCarInsuredCompanyControls(
  root: HTMLElement,
  context: ObservedInsuredCompanyControlsContext
): () => void {
  if (!document.getElementById("qic-vin-hidden-style")) {
    const st = document.createElement("style");
    st.id = "qic-vin-hidden-style";
    st.textContent = ".qic-vin-hidden{display:none !important}";
    document.head.appendChild(st);
  }
  const hideVinBlock = () => {
    const root = document.querySelector(
      '[data-product-id="car-flow-insured-info"] [data-test="vin-input-root"]'
    );
    const section = root ? root.closest("section.rythm-wrap") : null;
    if (section) section.classList.add("qic-vin-hidden");
  };
  hideVinBlock();

  installedRoots.get(root)?.();
  if (!isObservedRoute(context.route)) return () => {};
  const main = mainFor(root);
  if (!main) return () => {};

  enforceCivilIdDisabled(main);
  const listeners: Array<() => void> = [];
  const branch = branchOf(main);
  fieldsOf(branch).forEach(name => {
    const input = field(main, name);
    if (input) installFieldListeners(main, input, listeners);
  });
  const expiry = branch === "personal" ? field(main, "expiry") : null;
  if (expiry) installExpiry(main, expiry, context.locale, listeners);
  const gender = branch === "personal" ? field(main, "gender") : null;
  if (gender) installGender(main, gender, context.locale, listeners);
  const fullName = branch === "personal" ? field(main, "fullName") : null;
  if (fullName) {
    fullName.disabled = false;
    fullName.removeAttribute("aria-disabled");
  }

  const add = (type: string, handler: EventListener) => {
    main.addEventListener(type, handler, true);
    listeners.push(() => main.removeEventListener(type, handler, true));
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const back = target.closest<HTMLElement>("[data-original-flow-back]");
    if (back && main.contains(back)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const path = back.getAttribute("data-original-flow-back");
      if (path) context.navigate(path);
      return;
    }

    const open = target.closest<HTMLElement>("[data-local-modal-open]");
    if (open && main.contains(open)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const name = open.getAttribute("data-local-modal-open");
      if (name) openModal(main, name);
      return;
    }

    const close = target.closest<HTMLElement>("[data-local-modal-close]");
    if (close && main.contains(close)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const name = close.getAttribute("data-local-modal-close");
      if (name) closeModal(main, name);
      return;
    }

    const proceed = target.closest<HTMLElement>(
      '[data-local-action="observed-insured-preview-next"]'
    );
    if (!proceed || !main.contains(proceed)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!validateAll(main, context.locale)) return;
    patchCarQuoteState({
      vin:
        field(main, "vin")?.value ||
        getCarQuoteState().vin ||
        (() => {
          try {
            return window.sessionStorage.getItem("qic-car-vin");
          } catch {
            return null;
          }
        })() ||
        null,
      email: field(main, "email")?.value ?? null,
      fullName:
        (branch === "personal"
          ? field(main, "fullName")
          : field(main, "companyName")
        )?.value ?? null,
      gender: branch === "personal" ? (field(main, "gender")?.value ?? null) : null,
    });
    const next = `/${context.locale}/${NEXT_ROUTE}`;
    if (context.isRouteRegistered && !context.isRouteRegistered(next)) {
      context.onNotice(COPY[context.locale].routeMissing);
      return;
    }
    context.onNotice(COPY[context.locale].noSubmit);
    context.navigate(next);
  };
  add("click", onClick as EventListener);

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const open = target.closest<HTMLElement>("[data-local-modal-open]");
    if (!open || !main.contains(open)) return;
    event.preventDefault();
    openModal(main, open.getAttribute("data-local-modal-open") ?? "");
  };
  add("keydown", onKeydown as EventListener);

  const onSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !main.contains(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    validateAll(main, context.locale);
  };
  add("submit", onSubmit as EventListener);

  const cleanup = () => {
    listeners.reverse().forEach(remove => remove());
    fieldsOf(branch).forEach(name => {
      const input = field(main, name);
      if (!input) return;
      input.value = "";
      clearError(input);
      updateFocusState(input, false);
      updateVisualState(input);
    });
    delete main.dataset.localExtraRevealed;
    main
      .querySelectorAll<HTMLElement>('[data-local-reveal="personal-extra"]')
      .forEach(node => {
        node.hidden = true;
        node.style.display = "none";
      });
    enforceCivilIdDisabled(main);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
