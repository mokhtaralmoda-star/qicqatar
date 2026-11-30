import {
  formatLifeClassicBirth,
  formatLifeClassicBirthEdit,
  parseLifeClassicBirth,
} from "./life-classic-date-rules";
import { installLifeClassicDatepicker } from "./life-classic-datepicker";

export type CarDobLocale = "ar" | "en";

/** Source `qic.error.dob_limit` range: coverage for adults aged 18 to 100. */
export const CAR_DOB_MIN_AGE = 18;
export const CAR_DOB_MAX_AGE = 100;
/** The source calendar opens on January 1983 when the field is empty. */
const CAR_DOB_DEFAULT = new Date(1983, 0, 1);

const MESSAGES = {
  ar: {
    fillField: "املأ الحقل",
    qidDigits: "يجب أن يتكون من 8 أو 11 رقمًا",
    dobLimit: "التغطية متاحة فقط للبالغين بين أعمار 18 إلى 100 عاماً",
    dobLabel: "تاريخ ميلادك",
    dobQidOnly: "تاريخ الميلاد: خاص برقم البطاقة القطرية فقط",
    calendarLabel: "تاريخ ميلادك",
  },
  en: {
    fillField: "Fill in the field",
    qidDigits: "It has to consist of 8 or 11 digits",
    dobLimit: "Coverage is available only for adults aged 18 to 100",
    dobLabel: "Date of birth",
    dobQidOnly: "Date of birth: for QID number only",
    calendarLabel: "Date of birth",
  },
} as const;

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function yearsBefore(date: Date, years: number): Date {
  const year = date.getFullYear() - years;
  const day = Math.min(
    date.getDate(),
    new Date(year, date.getMonth() + 1, 0).getDate()
  );
  return new Date(year, date.getMonth(), day);
}

/** Calendar bounds: oldest = still 100 today, youngest = turned 18 today. */
export function carDobBounds(today = new Date()): { min: Date; max: Date } {
  const min = yearsBefore(startOfDay(today), CAR_DOB_MAX_AGE + 1);
  min.setDate(min.getDate() + 1);
  return { min, max: yearsBefore(startOfDay(today), CAR_DOB_MIN_AGE) };
}

export type CarQidError = "required" | "digits" | null;

/** QID (11 digits) or company number (8 digits), like the source validator. */
export function carQidError(value: string): CarQidError {
  if (!value.trim()) return "required";
  return value.length === 8 || value.length === 11 ? null : "digits";
}

export type CarDobError = "required" | "limit" | null;

export function carDobError(value: string, today = new Date()): CarDobError {
  const date = parseLifeClassicBirth(value);
  if (!date) return "required";
  const { min, max } = carDobBounds(today);
  return date.getTime() < min.getTime() || date.getTime() > max.getTime()
    ? "limit"
    : null;
}

function baseOf(element: Element | null): HTMLElement | null {
  if (!element) return null;
  return element.matches(".ds-base-input")
    ? (element as HTMLElement)
    : (element.querySelector<HTMLElement>(".ds-base-input") ??
        element.closest<HTMLElement>(".ds-base-input"));
}

function clearError(field: Element | null): void {
  const base = baseOf(field);
  if (!base) return;
  base
    .querySelector(".ds-base-input__wrapper")
    ?.classList.remove("ds-base-input__wrapper--error");
  base
    .querySelector(".ds-base-input__label")
    ?.classList.remove("ds-base-input__label--error");
  base.querySelector("ul.ds-errors-list[data-local-car-error]")?.remove();
  base.querySelector("input")?.removeAttribute("aria-invalid");
}

function showError(field: Element | null, message: string): void {
  const base = baseOf(field);
  if (!base) return;
  clearError(field);
  base
    .querySelector(".ds-base-input__wrapper")
    ?.classList.add("ds-base-input__wrapper--error");
  base
    .querySelector(".ds-base-input__label")
    ?.classList.add("ds-base-input__label--error");
  base.querySelector("input")?.setAttribute("aria-invalid", "true");
  const list = base.ownerDocument.createElement("ul");
  list.className = "ds-errors-list text-small-regular";
  list.dataset.localCarError = "true";
  // Scoped-style hook of the source ErrorsList component (red text, start-aligned).
  list.setAttribute("data-v-71767c25", "");
  const item = base.ownerDocument.createElement("li");
  item.className = "ds-errors-list__item";
  item.setAttribute("data-v-71767c25", "");
  item.textContent = message;
  list.append(item);
  base.append(list);
}

export type CarMoreDetailsDob = {
  /** Show/hide/enable the DOB field for the current QID value. */
  sync: () => void;
  /** Validate QID + DOB like the source Continue; true when the form may proceed. */
  validate: () => boolean;
  cleanup: () => void;
};

/**
 * Source behaviour (observed on qic.online/car-insurance/flow/more-details): the
 * date-of-birth field stays hidden until an 11-digit QID is entered, then shows
 * enabled with the label "Date of birth" and a calendar icon. If the QID later
 * has fewer digits, the field stays visible but disabled with the "for QID
 * number only" label. Errors appear on Continue only. Nothing is sent anywhere.
 */
export function installCarMoreDetailsDob(
  scope: HTMLElement,
  qid: HTMLInputElement | null,
  options: { locale: CarDobLocale }
): CarMoreDetailsDob {
  const noop: CarMoreDetailsDob = {
    sync: () => {},
    validate: () => true,
    cleanup: () => {},
  };
  const text = MESSAGES[options.locale];
  const qidRoot = scope.querySelector<HTMLElement>(
    '[data-test="qid-input-root"]'
  );
  const dobRoot = scope.querySelector<HTMLElement>(
    '[data-test="date-of-birth-input"]'
  );
  const dobInput = dobRoot?.querySelector<HTMLInputElement>(
    '[data-test="InputQC"]'
  );
  if (!qid || !qidRoot || !dobRoot || !dobInput) return noop;
  const host = dobRoot.closest<HTMLElement>("[data-sentry-mask]");
  const dobField = dobRoot.querySelector<HTMLElement>(
    '[data-test="InputQC-root"]'
  );
  if (!host || !dobField) return noop;
  const wrapper = dobField.querySelector<HTMLElement>(
    ".ds-base-input__wrapper"
  );
  const label = dobField.querySelector<HTMLElement>(".ds-base-input__label");
  const overlay = dobField.querySelector<HTMLElement>(
    ".ds-base-input__disabled-overlay"
  );
  const initialDisplay = host.style.display;
  // vue-datepicker forces `.dp__main * { direction: var(--dp-direction, ltr) }`.
  dobRoot.style.setProperty(
    "--dp-direction",
    options.locale === "ar" ? "rtl" : "ltr"
  );
  const bounds = carDobBounds();
  let shown = false;
  dobInput.autocomplete = "off";
  dobInput.inputMode = "numeric";
  dobInput.maxLength = 10;
  dobInput.dataset.private = "true";
  const setEnabled = (enabled: boolean) => {
    dobInput.disabled = !enabled;
    if (enabled) dobInput.removeAttribute("aria-disabled");
    else dobInput.setAttribute("aria-disabled", "true");
    wrapper?.classList.toggle("ds-base-input__wrapper--disabled", !enabled);
    if (overlay) overlay.style.display = enabled ? "none" : "";
    if (label) label.textContent = enabled ? text.dobLabel : text.dobQidOnly;
  };
  const sync = () => {
    const length = qid.value.length;
    if (length === 11) shown = true;
    host.style.display = shown ? "block" : "none";
    setEnabled(length === 11);
    if (length !== 11) {
      clearError(dobField);
      dobInput.value = "";
    }
  };
  const onQidInput = () => {
    clearError(qidRoot);
    sync();
  };
  const onDobInput = () => {
    const edit = formatLifeClassicBirthEdit(
      dobInput.value,
      dobInput.selectionStart ?? dobInput.value.length,
      dobInput.selectionEnd ?? dobInput.value.length
    );
    if (dobInput.value !== edit.value) dobInput.value = edit.value;
    if (dobInput.ownerDocument.activeElement === dobInput)
      dobInput.setSelectionRange(edit.start, edit.end);
    if (!carDobError(dobInput.value)) clearError(dobField);
  };
  const onFocus = () => {
    dobInput.placeholder = "DD/MM/YYYY";
  };
  const onBlur = () => {
    if (!dobInput.value) dobInput.placeholder = " ";
  };
  // The calendar icon sits outside the input; the source opens the picker on it.
  const onWrapperClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || target === dobInput) return;
    if (dobInput.disabled) return;
    dobInput.focus({ preventScroll: true });
    dobInput.click();
  };
  qid.addEventListener("input", onQidInput);
  dobInput.addEventListener("input", onDobInput);
  dobInput.addEventListener("change", onDobInput);
  dobInput.addEventListener("focus", onFocus);
  dobInput.addEventListener("blur", onBlur);
  wrapper?.addEventListener("click", onWrapperClick);
  const removePicker = installLifeClassicDatepicker(scope, dobInput, {
    locale: options.locale,
    scopeSelector: 'main[data-product-id="car-flow-more-details"]',
    bounds,
    defaultDate: CAR_DOB_DEFAULT,
    parse: parseLifeClassicBirth,
    format: formatLifeClassicBirth,
    calendarLabel: text.calendarLabel,
  });
  // Initial state: nothing typed yet, so the field stays hidden.
  dobInput.value = "";
  sync();
  const validate = () => {
    let valid = true;
    const qidProblem = carQidError(qid.value);
    clearError(qidRoot);
    clearError(dobField);
    if (qidProblem) {
      showError(
        qidRoot,
        qidProblem === "required" ? text.fillField : text.qidDigits
      );
      valid = false;
    }
    if (qid.value.length === 11) {
      const dobProblem = carDobError(dobInput.value);
      if (dobProblem) {
        showError(
          dobField,
          dobProblem === "required" ? text.fillField : text.dobLimit
        );
        valid = false;
      }
    }
    return valid;
  };
  const cleanup = () => {
    qid.removeEventListener("input", onQidInput);
    dobInput.removeEventListener("input", onDobInput);
    dobInput.removeEventListener("change", onDobInput);
    dobInput.removeEventListener("focus", onFocus);
    dobInput.removeEventListener("blur", onBlur);
    wrapper?.removeEventListener("click", onWrapperClick);
    removePicker();
    clearError(qidRoot);
    clearError(dobField);
    host.style.display = initialDisplay;
  };
  return { sync, validate, cleanup };
}
