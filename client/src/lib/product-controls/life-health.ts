import {
  lifeClassicBirthError,
  formatLifeClassicBirthEdit,
} from "../life-classic-date-rules";
import { installLifeClassicDatepicker } from "../life-classic-datepicker";
import { installLifeClassicStickyForm } from "../life-classic-sticky-form";
import {
  formatLifeClassicPhoneEdit,
  lifeClassicPhonePasteDigits,
} from "../life-classic-phone-input";
import { captureForPath } from "../original-flow-pages";
import {
  installLifeClassicFlowPlansControls,
  isLifeClassicFlowPlansRoute,
} from "../life-classic-flow-plans-controls";
import { installLifeClassicFlowLimitsControls } from "../life-classic-flow-limits-controls";
import { installLifeClassicPersonalDetailsControls } from "../life-classic-personal-details-controls";
import { installLifeClassicWorkInfoControls } from "../life-classic-work-info-controls";
import { installLifeClassicKycInfoControls } from "../life-classic-kyc-info-controls";
import { installLifeClassicBeneficiaryInfoControls } from "../life-classic-beneficiary-info-controls";
import { installLifeClassicCheckOutControls } from "../life-classic-check-out-controls";
import {
  isLifeClassicBeneficiaryInfoRoute,
  isLifeClassicCheckOutRoute,
  isLifeClassicFlowLimitsRoute,
  isLifeClassicKycInfoRoute,
  isLifeClassicPersonalDetailsRoute,
  isLifeClassicWorkInfoRoute,
} from "../life-classic-reference-flow";

export type LifeHealthLocale = "ar" | "en";

export interface LifeHealthControlsContext {
  locale: LifeHealthLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export type LifeClassicPreviewBranch = "plans" | "plus";

/** The public route handler branches at age 64; this is not a quote calculation. */
export const LIFE_CLASSIC_BRANCH_AGE = 64;

const COPY = {
  ar: {
    dateRequired: "املأ الحقل",
    phoneRequired: "أدخل رقم جوالك",
    dateAdult: "التغطية متاحة فقط للبالغين الذين تبلغ أعمارهم 18 عاماً أو أكثر",
    dateUnder70: "التغطية متاحة فقط للبالغين الذين تقل أعمارهم عن 70 عاماً",
    phoneIncomplete: "يجب أن يتكون من 11 رقم",
    phoneStart: "يجب أن يبدأ بالأرقام 3، 5، 6، 7",
    boundary:
      "هذه معاينة محلية فقط؛ لم يتم إرسال عرض سعر أو رمز تحقق أو بيانات شخصية.",
  },
  en: {
    dateRequired: "Fill in the field",
    phoneRequired: "Enter your mobile number",
    dateAdult: "Coverage is available only for adults aged 18 and above",
    dateUnder70: "Coverage is available only for adults under 70",
    phoneIncomplete: "It has to consist of 11 digits",
    phoneStart: "It has to start with 3, 5, 6, 7",
    boundary:
      "Local preview only; no quote, OTP, or personal data was submitted.",
  },
} as const;

type CleanupAction = () => void;

const installedRoots = new WeakMap<HTMLElement, CleanupAction>();

function rememberOnce(
  element: Element,
  key: string,
  restore: CleanupAction,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  let keys = seen.get(element);
  if (!keys) {
    keys = new Set<string>();
    seen.set(element, keys);
  }
  if (keys.has(key)) return;
  keys.add(key);
  actions.push(restore);
}

function rememberAttribute(
  element: Element,
  name: string,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const hadAttribute = element.hasAttribute(name);
  const oldValue = element.getAttribute(name);
  rememberOnce(
    element,
    `attribute:${name}`,
    () => {
      if (hadAttribute) element.setAttribute(name, oldValue ?? "");
      else element.removeAttribute(name);
    },
    seen,
    actions
  );
}

function rememberClass(
  element: Element,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldClassName = element.className;
  rememberOnce(
    element,
    "className",
    () => {
      element.className = oldClassName;
    },
    seen,
    actions
  );
}

function rememberProperty<T>(
  element: Element,
  key: string,
  read: () => T,
  restore: (value: T) => void,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldValue = read();
  rememberOnce(
    element,
    `property:${key}`,
    () => restore(oldValue),
    seen,
    actions
  );
}

function rememberHtml(
  element: Element,
  seen: WeakMap<Element, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldHtml = element.innerHTML;
  rememberOnce(
    element,
    "innerHTML",
    () => {
      element.innerHTML = oldHtml;
    },
    seen,
    actions
  );
}

function flowScope(root: HTMLElement): HTMLElement {
  if (
    root.matches(
      'main[data-product-id="life-health-flow-classic"], main[data-original-flow-product="life-health"]'
    )
  )
    return root;

  return (
    root.querySelector<HTMLElement>(
      'main[data-product-id="life-health-flow-classic"], main[data-original-flow-product="life-health"]'
    ) ?? root
  );
}

function parseLifeClassicDate(value: string): {
  year: number;
  month: number;
  day: number;
} | null {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  const [, dayText, monthText, yearText] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  )
    return null;
  return { year, month, day };
}

/** Calculate age only for the source-backed branch preview; no customer data is stored. */
export function lifeClassicAgeAt(
  value: string,
  asOf = new Date()
): number | null {
  const parsed = parseLifeClassicDate(value);
  if (!parsed) return null;
  const year = asOf.getUTCFullYear();
  const month = asOf.getUTCMonth() + 1;
  const day = asOf.getUTCDate();
  let age = year - parsed.year;
  if (month < parsed.month || (month === parsed.month && day < parsed.day))
    age -= 1;
  return age >= 0 ? age : null;
}

/** Return the static public handler edge without claiming that plans were reached. */
export function lifeClassicPreviewBranch(
  value: string,
  asOf = new Date()
): LifeClassicPreviewBranch | null {
  const age = lifeClassicAgeAt(value, asOf);
  if (age === null) return null;
  return age <= LIFE_CLASSIC_BRANCH_AGE ? "plans" : "plus";
}

/**
 * The public validator's full-digit rule: 974 + a Qatar local number starting
 * with 3, 5, 6, or 7 and containing at least eight local digits. There is no
 * invented max length here because the public source published none.
 */
export function isLifeHealthQatarPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  if (!/^974[3567]/.test(digits)) return false;
  return digits.slice(3).length >= 8;
}

function errorListFor(
  field: HTMLInputElement,
  message: string,
  seen: WeakMap<Element, Set<string>>,
  restoreActions: CleanupAction[]
): void {
  const component = field.closest<HTMLElement>(
    '[data-test="InputDateQC"], [data-test="PhoneQC"]'
  );
  const baseInput = field.closest<HTMLElement>(".ds-base-input");
  if (!baseInput) return;

  const wrapper = baseInput.querySelector<HTMLElement>(
    ".ds-base-input__wrapper"
  );
  const label = baseInput.querySelector<HTMLElement>(".ds-base-input__label");
  if (wrapper) {
    rememberClass(wrapper, seen, restoreActions);
    wrapper.classList.add("ds-base-input__wrapper--error");
  }
  if (label) {
    rememberClass(label, seen, restoreActions);
    label.classList.add("ds-base-input__label--error");
  }
  rememberAttribute(field, "aria-invalid", seen, restoreActions);
  field.setAttribute("aria-invalid", "true");

  if (component?.matches('[data-test="PhoneQC"]')) {
    rememberClass(component, seen, restoreActions);
    component.classList.add("ds-base-phone-input--error");
  }

  let list = baseInput.querySelector<HTMLElement>("ul.ds-errors-list");
  if (!list) {
    list = baseInput.ownerDocument.createElement("ul");
    list.className = "ds-errors-list text-small-regular";
    list.setAttribute("data-v-71767c25", "");
    list.setAttribute("data-v-aef2441b", "");
    baseInput.appendChild(list);
    const createdList = list;
    restoreActions.push(() => createdList.remove());
  } else {
    rememberHtml(list, seen, restoreActions);
  }

  list.textContent = "";
  const item = baseInput.ownerDocument.createElement("li");
  item.className = "ds-errors-list__item";
  item.setAttribute("data-test", "ErrorsListItem");
  item.setAttribute("data-v-71767c25", "");
  item.textContent = message;
  list.appendChild(item);
}

function markLocalDateField(
  field: HTMLInputElement | null,
  localField: "date-of-birth" | "phone",
  seen: WeakMap<Element, Set<string>>,
  restoreActions: CleanupAction[]
): void {
  if (!field) return;
  rememberProperty(
    field,
    "disabled",
    () => field.disabled,
    value => {
      field.disabled = value;
    },
    seen,
    restoreActions
  );
  rememberAttribute(field, "aria-disabled", seen, restoreActions);
  rememberAttribute(field, "data-local-field", seen, restoreActions);
  rememberProperty(
    field,
    "readOnly",
    () => field.readOnly,
    value => {
      field.readOnly = value;
    },
    seen,
    restoreActions
  );
  ["autocomplete", "data-private", "data-hj-suppress"].forEach(name =>
    rememberAttribute(field, name, seen, restoreActions)
  );
  field.disabled = false;
  field.readOnly = false;
  field.removeAttribute("aria-disabled");
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");
  field.setAttribute("data-local-field", localField);
}

function markLocalPhoneField(
  field: HTMLInputElement | null,
  seen: WeakMap<Element, Set<string>>,
  restoreActions: CleanupAction[]
): void {
  if (!field) return;
  rememberProperty(
    field,
    "disabled",
    () => field.disabled,
    value => {
      field.disabled = value;
    },
    seen,
    restoreActions
  );
  rememberProperty(
    field,
    "readOnly",
    () => field.readOnly,
    value => {
      field.readOnly = value;
    },
    seen,
    restoreActions
  );
  [
    "aria-disabled",
    "data-local-field",
    "data-local-phone",
    "data-local-phone-owner",
    "autocomplete",
    "data-private",
    "data-hj-suppress",
  ].forEach(name => rememberAttribute(field, name, seen, restoreActions));
  field.disabled = false;
  field.readOnly = false;
  field.removeAttribute("aria-disabled");
  field.setAttribute("data-local-field", "phone");
  field.setAttribute("data-local-phone", "true");
  field.setAttribute("data-local-phone-owner", "life-classic");
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");
}

export function isLifeClassicControlsRoute(route: string): boolean {
  const logical = route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(ar|en)\//, "");
  return (
    logical === "life-classic" || logical === "life-health-protection/flow"
  );
}

/** The screen is a local reference view, not a personalised pricing result. */
export function lifeClassicPlansPreviewPath(
  locale: LifeHealthLocale
): string | null {
  const path = `/${locale}/life-classic/flow/plans`;
  return captureForPath(path)?.productId === "life-health" ? path : null;
}

/**
 * Install the local Classic gate. Valid input can open a registered reference
 * plans screen without sending a lead, carrying field values, or pricing a quote.
 * The two fields remain DOM-only and are cleared when this screen is left.
 */
export function installLifeHealthControls(
  root: HTMLElement,
  context: LifeHealthControlsContext
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();
  if (isLifeClassicCheckOutRoute(context.route))
    return installLifeClassicCheckOutControls(root, context);
  if (isLifeClassicBeneficiaryInfoRoute(context.route))
    return installLifeClassicBeneficiaryInfoControls(root, context);
  if (isLifeClassicKycInfoRoute(context.route))
    return installLifeClassicKycInfoControls(root, context);
  if (isLifeClassicWorkInfoRoute(context.route))
    return installLifeClassicWorkInfoControls(root, context);
  if (isLifeClassicPersonalDetailsRoute(context.route))
    return installLifeClassicPersonalDetailsControls(root, context);
  if (isLifeClassicFlowLimitsRoute(context.route))
    return installLifeClassicFlowLimitsControls(root, context);
  if (isLifeClassicFlowPlansRoute(context.route))
    return installLifeClassicFlowPlansControls(root, context);
  if (!isLifeClassicControlsRoute(context.route)) return () => {};

  const scope = flowScope(root);
  const gateButtons = Array.from(
    scope.querySelectorAll<HTMLElement>(
      '[data-original-flow-gate], [data-local-action="preview"]'
    )
  );
  if (gateButtons.length === 0) return () => {};

  const seen = new WeakMap<Element, Set<string>>();
  const restoreActions: CleanupAction[] = [];
  const listenerRemovals: CleanupAction[] = [];

  scope
    .querySelectorAll<HTMLElement>(
      '[data-test="ar-lang-header"], [data-test="en-lang-header"]'
    )
    .forEach(button => {
      rememberAttribute(
        button,
        "data-original-flow-language",
        seen,
        restoreActions
      );
      button.setAttribute(
        "data-original-flow-language",
        context.locale === "ar" ? "en" : "ar"
      );
    });

  const dateInput =
    scope.querySelector<HTMLInputElement>(
      'input[data-local-field="date-of-birth"]'
    ) ??
    scope.querySelector<HTMLInputElement>(
      '[data-test="InputDateQC"] input[data-test="InputQC"], [data-test="InputDateQC"] input'
    );
  const phoneInput =
    scope.querySelector<HTMLInputElement>('input[data-local-field="phone"]') ??
    scope.querySelector<HTMLInputElement>(
      'input[data-local-phone], input[data-test="PhoneQC-input"], [data-test="PhoneQC"] input'
    );
  const phoneComponent = phoneInput?.closest<HTMLElement>(
    '[data-test="PhoneQC"]'
  );

  markLocalDateField(dateInput, "date-of-birth", seen, restoreActions);
  markLocalPhoneField(phoneInput, seen, restoreActions);
  if (phoneComponent) {
    rememberAttribute(phoneComponent, "data-local-field", seen, restoreActions);
    rememberAttribute(
      phoneComponent,
      "data-local-prefix",
      seen,
      restoreActions
    );
    phoneComponent.setAttribute("data-local-field", "phone");
    phoneComponent.setAttribute("data-local-prefix", "+974");
  }

  const clearValidation = (field: HTMLInputElement | null) => {
    if (!field) return;
    const component = field.closest<HTMLElement>(
      '[data-test="InputDateQC"], [data-test="PhoneQC"]'
    );
    const base = field.closest<HTMLElement>(".ds-base-input");
    [
      component,
      base?.querySelector<HTMLElement>(".ds-base-input__wrapper"),
      base?.querySelector<HTMLElement>(".ds-base-input__label"),
    ].forEach(element => {
      if (!element) return;
      rememberClass(element, seen, restoreActions);
      element.classList.remove(
        "ds-base-phone-input--error",
        "ds-base-input__wrapper--error",
        "ds-base-input__label--error",
        "ds-base-input__wrapper--loading-overlay"
      );
    });
    rememberAttribute(field, "aria-invalid", seen, restoreActions);
    field.removeAttribute("aria-invalid");
    field.setCustomValidity("");
    const list = base?.querySelector<HTMLElement>("ul.ds-errors-list");
    if (list?.parentElement) {
      const parent = list.parentElement;
      const next = list.nextSibling;
      rememberOnce(
        list,
        "placement",
        () => {
          parent.insertBefore(list, next?.parentNode === parent ? next : null);
        },
        seen,
        restoreActions
      );
      list.remove();
    }
  };

  // Imported templates contain a source validation snapshot, not the pristine gate.
  clearValidation(dateInput);
  clearValidation(phoneInput);
  const dateComponent = dateInput?.closest<HTMLElement>(
    '[data-test="InputDateQC"]'
  );
  if (dateComponent) {
    rememberAttribute(dateComponent, "style", seen, restoreActions);
    // Vue Datepicker's .dp__main * rule otherwise defaults all descendants to LTR.
    dateComponent.style.setProperty(
      "--dp-direction",
      context.locale === "ar" ? "rtl" : "ltr"
    );
  }
  listenerRemovals.push(installLifeClassicStickyForm(scope));
  let touched = false;
  const cleanupDatepicker = dateInput
    ? installLifeClassicDatepicker(scope, dateInput, { locale: context.locale })
    : () => {};
  listenerRemovals.push(cleanupDatepicker);
  const copy = COPY[context.locale];
  const validateDate = () => {
    if (!dateInput) return false;
    clearValidation(dateInput);
    const error = lifeClassicBirthError(dateInput.value);
    if (!error) return true;
    errorListFor(
      dateInput,
      error === "adult"
        ? copy.dateAdult
        : error === "under70"
          ? copy.dateUnder70
          : copy.dateRequired,
      seen,
      restoreActions
    );
    return false;
  };
  const phoneDigits = () => {
    const digits = (phoneInput?.value ?? "").replace(/\D/g, "");
    return digits.startsWith("974") ? digits.slice(3) : digits;
  };
  const validatePhone = () => {
    if (!phoneInput) return false;
    clearValidation(phoneInput);
    const digits = phoneDigits();
    const message = !digits
      ? copy.phoneRequired
      : digits.length < 8
        ? copy.phoneIncomplete
        : !isLifeHealthQatarPhone(phoneInput.value)
          ? copy.phoneStart
          : null;
    if (!message) return true;
    errorListFor(phoneInput, message, seen, restoreActions);
    return false;
  };
  const renderPhone = (preserveSelection = false) => {
    if (!phoneInput) return;
    const digits = phoneDigits();
    rememberClass(phoneInput, seen, restoreActions);
    phoneInput.classList.toggle(
      "ds-base-input__field--only-placeholder",
      !digits
    );
    const edit = formatLifeClassicPhoneEdit(
      phoneInput.value,
      phoneInput.selectionStart ?? phoneInput.value.length,
      phoneInput.selectionEnd ?? phoneInput.value.length
    );
    if (phoneInput.value !== edit.value) phoneInput.value = edit.value;
    if (
      preserveSelection &&
      phoneInput.ownerDocument.activeElement === phoneInput
    )
      phoneInput.setSelectionRange(edit.start, edit.end);
    const letters = phoneComponent?.querySelectorAll<HTMLElement>(
      ".ds-base-input__input-placeholder-letter"
    );
    letters?.forEach((letter, index) => {
      rememberClass(letter, seen, restoreActions);
      letter.classList.toggle(
        "ds-base-input__input-placeholder-letter--hidden",
        index < phoneInput.value.length
      );
    });
  };
  if (phoneInput) {
    const base = phoneInput.closest(".ds-base-input");
    if (base) {
      rememberAttribute(base, "data-client-phone", seen, restoreActions);
      base.removeAttribute("data-client-phone");
    }
    rememberAttribute(phoneInput, "type", seen, restoreActions);
    phoneInput.type = "text";
    rememberAttribute(phoneInput, "placeholder", seen, restoreActions);
    phoneInput.placeholder = " ";
    renderPhone();
  }
  const phoneWrapper = phoneInput?.closest(".ds-base-input__wrapper");
  if (phoneWrapper && phoneInput) {
    const focusPhone = (event: Event) => {
      // Placeholder/country-lock layers live outside the input's narrow box.
      // Like DSBaseInput's wrapper click handler, they must focus the real input.
      if (event.target === phoneInput) return;
      phoneInput.focus({ preventScroll: true });
      phoneInput.setSelectionRange(
        phoneInput.value.length,
        phoneInput.value.length
      );
    };
    phoneWrapper.addEventListener("click", focusPhone);
    listenerRemovals.push(() =>
      phoneWrapper.removeEventListener("click", focusPhone)
    );
  }
  if (phoneInput) {
    const protectPrefix = (event: InputEvent) => {
      if (!phoneInput.value.startsWith("+974 ") || event.isComposing) return;
      const start = phoneInput.selectionStart ?? 5;
      const end = phoneInput.selectionEnd ?? start;
      if (
        event.inputType.startsWith("delete") &&
        start === end &&
        (start < 5 || (start === 5 && event.inputType.endsWith("Backward")))
      ) {
        event.preventDefault();
        phoneInput.setSelectionRange(5, 5);
      } else if (start < 5) {
        phoneInput.setSelectionRange(5, Math.max(5, end));
      }
    };
    const handlePaste = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData("text");
      if (text === undefined) return;
      event.preventDefault();
      const digits = lifeClassicPhonePasteDigits(text);
      if (!digits) return;
      const start = Math.max(
        5,
        phoneInput.selectionStart ?? phoneInput.value.length
      );
      const end = Math.max(start, phoneInput.selectionEnd ?? start);
      phoneInput.setRangeText(digits, start, end, "end");
      renderPhone(true);
      if (touched) validatePhone();
    };
    phoneInput.addEventListener("beforeinput", protectPrefix);
    phoneInput.addEventListener("paste", handlePaste);
    listenerRemovals.push(() => {
      phoneInput.removeEventListener("beforeinput", protectPrefix);
      phoneInput.removeEventListener("paste", handlePaste);
    });
  }
  const listen = (
    field: HTMLInputElement | null,
    event: string,
    callback: () => void
  ) => {
    if (!field) return;
    field.addEventListener(event, callback);
    listenerRemovals.push(() => field.removeEventListener(event, callback));
  };
  listen(dateInput, "input", () => {
    if (dateInput) {
      const edit = formatLifeClassicBirthEdit(
        dateInput.value,
        dateInput.selectionStart ?? dateInput.value.length,
        dateInput.selectionEnd ?? dateInput.value.length
      );
      if (dateInput.value !== edit.value) dateInput.value = edit.value;
      if (dateInput.ownerDocument.activeElement === dateInput)
        dateInput.setSelectionRange(edit.start, edit.end);
    }
    if (touched) validateDate();
  });
  listen(dateInput, "change", () => {
    if (touched) validateDate();
  });
  listen(phoneInput, "input", () => {
    renderPhone(true);
    if (touched) validatePhone();
  });
  listen(phoneInput, "blur", () => {
    renderPhone();
    if (touched) validatePhone();
  });

  gateButtons.forEach(button => {
    rememberAttribute(
      button,
      "data-local-non-submitting",
      seen,
      restoreActions
    );
    button.setAttribute("data-local-non-submitting", "true");
  });

  const showValidation = () => {
    touched = true;
    const dateValid = validateDate();
    const phoneValid = validatePhone();
    return dateValid && phoneValid;
  };

  const advanceToPlans = () => {
    if (!showValidation()) return;
    const next = lifeClassicPlansPreviewPath(context.locale);
    if (!next) {
      context.onNotice(COPY[context.locale].boundary);
      return;
    }
    // No DOB/phone, derived age, or source session is placed in the route/state.
    context.navigate(next);
  };

  const handleGate = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const gate = target.closest<HTMLElement>(
      '[data-original-flow-gate], [data-local-action="preview"]'
    );
    if (!gate || !scope.contains(gate)) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    advanceToPlans();
  };

  const handleSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !scope.contains(form)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    advanceToPlans();
  };

  const handleFieldEnter = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.isComposing || event.defaultPrevented)
      return;
    if (event.target !== dateInput && event.target !== phoneInput) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    advanceToPlans();
  };

  root.addEventListener("click", handleGate, true);
  root.addEventListener("submit", handleSubmit, true);
  root.addEventListener("keydown", handleFieldEnter);
  listenerRemovals.push(() =>
    root.removeEventListener("click", handleGate, true)
  );
  listenerRemovals.push(() =>
    root.removeEventListener("submit", handleSubmit, true)
  );
  listenerRemovals.push(() =>
    root.removeEventListener("keydown", handleFieldEnter)
  );

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    listenerRemovals.forEach(remove => remove());
    if (dateInput) dateInput.value = "";
    if (phoneInput) phoneInput.value = "";
    for (let index = restoreActions.length - 1; index >= 0; index -= 1)
      restoreActions[index]();
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}

export type LifeClassicRecoveredPlanId = "plus" | "classic";

const RECOVERED_PLANS_COPY = {
  ar: {
    selected:
      "تم اختيار الخطة في معاينة محلية فقط؛ لم يبدأ عرض سعر ولم تُرسل بيانات.",
  },
  en: {
    selected:
      "Plan selected in local preview only; no quote started and no data was sent.",
  },
} as const;

const installedRecoveredPlanRoots = new WeakMap<HTMLElement, CleanupAction>();

export function isLifeHealthRecoveredPlansRoute(route: string): boolean {
  const logical = route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(ar|en)\//, "");
  return logical === "life-classic/coverage";
}

/**
 * Install only the recovered public plan-comparison controls. The source page
 * proves the two plan options and their order, but does not prove a safe local
 * quote transition; selection therefore stays a local visual state.
 */
export function installLifeHealthRecoveredPlansControls(
  root: HTMLElement,
  context: LifeHealthControlsContext
): () => void {
  const previous = installedRecoveredPlanRoots.get(root);
  if (previous) previous();

  if (!isLifeHealthRecoveredPlansRoute(context.route)) return () => {};

  const scope =
    root.querySelector<HTMLElement>(
      'main[data-original-flow-product="life-health"][data-source-template-recovered="true"]'
    ) ?? root;
  const planButtons = Array.from(
    scope.querySelectorAll<HTMLButtonElement>(
      'button[data-local-action="preview-plan"][data-plan-id]'
    )
  );
  const planColumns = Array.from(
    scope.querySelectorAll<HTMLElement>(".recovered-plan-column[data-plan-id]")
  );
  if (planButtons.length === 0 || planColumns.length === 0) return () => {};

  const seen = new WeakMap<Element, Set<string>>();
  const restoreActions: CleanupAction[] = [];
  const listenerRemovals: CleanupAction[] = [];

  const setSelected = (selected: LifeClassicRecoveredPlanId) => {
    planColumns.forEach(column => {
      const isSelected = column.getAttribute("data-plan-id") === selected;
      rememberAttribute(column, "data-selected", seen, restoreActions);
      column.setAttribute("data-selected", String(isSelected));
    });
    planButtons.forEach(button => {
      const isSelected = button.dataset.planId === selected;
      rememberAttribute(button, "aria-pressed", seen, restoreActions);
      button.setAttribute("aria-pressed", String(isSelected));
    });
  };

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const planButton = target.closest<HTMLButtonElement>(
      'button[data-local-action="preview-plan"][data-plan-id]'
    );
    if (planButton && scope.contains(planButton)) {
      const planId = planButton.dataset.planId;
      if (planId !== "plus" && planId !== "classic") return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      setSelected(planId);
      context.onNotice(RECOVERED_PLANS_COPY[context.locale].selected);
      return;
    }

    const back = target.closest<HTMLElement>(
      '[data-local-action="back-preview"][data-local-back-route]'
    );
    if (back && scope.contains(back)) {
      const route = back.dataset.localBackRoute;
      if (!route) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      context.navigate(route);
      return;
    }

    const language = target.closest<HTMLAnchorElement>(
      "a[data-original-flow-language][data-local-target-route]"
    );
    if (language && scope.contains(language)) {
      const locale = language.dataset.originalFlowLanguage;
      const targetRoute = language.dataset.localTargetRoute;
      if ((locale !== "ar" && locale !== "en") || !targetRoute) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      context.navigate(`/${locale}/${targetRoute}`);
    }
  };

  root.addEventListener("click", handleClick, true);
  listenerRemovals.push(() =>
    root.removeEventListener("click", handleClick, true)
  );

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    listenerRemovals.forEach(remove => remove());
    for (let index = restoreActions.length - 1; index >= 0; index -= 1)
      restoreActions[index]();
    installedRecoveredPlanRoots.delete(root);
  };

  installedRecoveredPlanRoots.set(root, cleanup);
  return cleanup;
}
