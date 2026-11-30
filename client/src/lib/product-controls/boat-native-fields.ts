export type BoatNativeFieldKind =
  | "name"
  | "registration"
  | "chassis"
  | "capacity"
  | "engines"
  | "full-name"
  | "qid";

export type BoatNativeLocale = "ar" | "en";
export type BoatNativeFieldValues = Record<string, string>;

export type BoatNativeFieldOptions = {
  locale: BoatNativeLocale;
  kind: BoatNativeFieldKind;
  initialValues?: Record<string, string>;
  onValid: (values: BoatNativeFieldValues) => void;
};

const DETAILS_MAIN_SELECTOR = 'main[data-product-id="boat-flow-details"]';
const ERROR_SCOPE_ATTRIBUTE = "data-v-78b5afd8";

const FIELD_KEYS: Record<BoatNativeFieldKind, readonly string[]> = {
  name: ["name"],
  registration: ["registration"],
  chassis: ["chassis"],
  capacity: ["capacity"],
  engines: ["engines"],
  "full-name": ["firstName", "lastName"],
  qid: ["qid"],
};

const EMPTY_MESSAGES: Record<BoatNativeLocale, string> = {
  ar: "املأ الخانة",
  en: "Fill the field",
};

const INVALID_MESSAGES: Record<BoatNativeLocale, string> = {
  ar: "صيغة غير صالحة",
  en: "Invalid format",
};

const QID_INVALID_MESSAGES: Record<BoatNativeLocale, string> = {
  ar: "بطاقة الهوية القطرية المكونة من 11 حرفًا",
  en: "Qatar ID of 11 characters",
};

const installedForms = new WeakMap<HTMLFormElement, () => void>();

/** Source v-mask normalizes Arabic-Indic and Persian digits for masked inputs. */
export function normalizeBoatDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x06f0));
}

/** Applies the saved text-mask # contract: ASCII digits only, guide=false. */
export function maskBoatDigits(value: string, slots: number): string {
  return normalizeBoatDigits(value).replace(/\D/g, "").slice(0, slots);
}

/** Applies the saved text-mask N contract without uppercasing the model. */
export function maskBoatAlphaNumeric(value: string, slots = 50): string {
  return normalizeBoatDigits(value)
    .replace(/[^a-z0-9]/gi, "")
    .slice(0, slots);
}

export function maskBoatRegistration(value: string): string {
  return maskBoatDigits(value, 5);
}

export function maskBoatChassis(value: string): string {
  return maskBoatAlphaNumeric(value, 50);
}

export function maskBoatQid(value: string): string {
  return maskBoatDigits(value, 11);
}

export function maskBoatEngines(value: string): string {
  return maskBoatDigits(value, 6);
}

/** Exact BaseInput.formatThousandSep behavior from vendor module 86887. */
export function formatBoatCapacity(value: string): string {
  if (!value) return "";
  let numberValue = Number(
    value.toString().replace(/[A-Za-z]|[\u0621-\u064a]/g, "")
  );
  if (Number.isNaN(numberValue)) numberValue = 0;
  return numberValue.toString().replace(/(\d)(?=(\d\d\d)+(?!\d))/g, "$1,");
}

/** Exact BaseInput.parseThousandSep behavior: commas only are removed. */
export function parseBoatCapacity(value: string): string {
  return value.replace(/,/g, "");
}

/** Source mw trims strings before applying req; this is not req(value) alone. */
export function boatRequiredString(value: string): boolean {
  return value.trim().length > 0;
}

const FULL_NAME_INPUT = /^[a-zA-Z\u0621-\u064a\s'-]*$/;
const FULL_NAME_SEPARATOR_ONLY = /^[\s_'-]+$/;
const FULL_NAME_EDGE_CHARS = /^[\s_'-]+|[\s_'-]+$/g;

export function acceptsBoatFullNameInput(value: string): boolean {
  return FULL_NAME_INPUT.test(value);
}

export function validBoatFullNameFormat(value: string): boolean {
  return !FULL_NAME_SEPARATOR_ONLY.test(value);
}

/** Source submit trim: leading/trailing whitespace, underscore, hyphen, apostrophe. */
export function trimBoatFullName(value: string): string {
  return value.replace(FULL_NAME_EDGE_CHARS, "");
}

export function isBoatQidValid(value: string): boolean {
  return boatRequiredString(value) && /^[23][0-9]{10}$/.test(value);
}

export function isBoatNativeFieldValid(
  kind: BoatNativeFieldKind,
  field: string,
  value: string
): boolean {
  switch (kind) {
    case "name":
    case "chassis":
    case "capacity":
    case "engines":
      return boatRequiredString(value);
    case "registration":
      return (
        boatRequiredString(value) && value.length >= 3 && value.length <= 5
      );
    case "qid":
      return isBoatQidValid(value);
    case "full-name":
      return boatRequiredString(value) && validBoatFullNameFormat(value);
    default:
      return field.length > 0;
  }
}

export function maskBoatNativeField(
  kind: BoatNativeFieldKind,
  value: string
): string {
  switch (kind) {
    case "registration":
      return maskBoatRegistration(value);
    case "chassis":
      return maskBoatChassis(value);
    case "engines":
      return maskBoatEngines(value);
    case "qid":
      return maskBoatQid(value);
    default:
      return value;
  }
}

function fieldSelector(key: string): string {
  return `input[data-local-boat-field="${key}"]`;
}

function findScope(root: HTMLElement): HTMLElement {
  if (root.matches(DETAILS_MAIN_SELECTOR)) return root;
  return root.querySelector<HTMLElement>(DETAILS_MAIN_SELECTOR) ?? root;
}

function findForm(
  root: HTMLElement,
  kind: BoatNativeFieldKind
): HTMLFormElement | null {
  const scope = findScope(root);
  const formSelector = `form[data-local-boat-field-form="${kind}"]`;
  if (scope.matches("form") && scope.matches(formSelector))
    return scope as HTMLFormElement;
  const marked = scope.querySelector<HTMLFormElement>(formSelector);
  if (marked) return marked;
  for (const key of FIELD_KEYS[kind]) {
    const input = scope.querySelector<HTMLInputElement>(fieldSelector(key));
    const form = input?.closest("form");
    if (form instanceof HTMLFormElement) return form;
  }
  return null;
}

function displayValue(kind: BoatNativeFieldKind, value: string): string {
  return kind === "capacity" ? formatBoatCapacity(value) : value;
}

function clearSelection(input: HTMLInputElement, value: string): void {
  try {
    const caret = Math.min(input.selectionStart ?? value.length, value.length);
    input.setSelectionRange(caret, caret);
  } catch {
    // Selection APIs are unavailable in a few non-browser test doubles.
  }
}

function sourceErrorMessage(
  locale: BoatNativeLocale,
  kind: BoatNativeFieldKind,
  value: string
): string {
  if (!value.length) return EMPTY_MESSAGES[locale];
  if (kind === "qid" && value.length < 11) return QID_INVALID_MESSAGES[locale];
  return INVALID_MESSAGES[locale];
}

function copyValues(
  kind: BoatNativeFieldKind,
  values: Map<string, string>
): BoatNativeFieldValues {
  const result: BoatNativeFieldValues = {};
  for (const key of FIELD_KEYS[kind]) {
    const value = values.get(key) ?? "";
    result[key] = kind === "full-name" ? trimBoatFullName(value) : value;
  }
  return result;
}

/**
 * Owns only the existing source-shaped field form inside the details main.
 * The data-local-* hooks, privacy attributes, and hidden initial error nodes are
 * deliberate native integration deltas; they do not change the source visuals.
 */
export function installBoatNativeFields(
  root: HTMLElement,
  options: BoatNativeFieldOptions
): () => void {
  const form = findForm(root, options.kind);
  if (!form) return () => {};

  const existing = installedForms.get(form);
  if (existing) existing();

  let originalMarkup = form.innerHTML;
  const originalAttributes = Array.from(form.attributes).map(attribute => ({
    name: attribute.name,
    value: attribute.value,
  }));
  const values = new Map<string, string>();
  const touched = new Map<string, boolean>();
  const focused = new Map<string, boolean>();
  const inputs = new Map<string, HTMLInputElement>();
  const fields = new Map<string, HTMLElement>();
  const errors = new Map<string, HTMLElement>();
  const clears = new Map<string, HTMLButtonElement>();
  let disposed = false;
  let callback = options.onValid;

  for (const key of FIELD_KEYS[options.kind]) {
    const input = form.querySelector<HTMLInputElement>(fieldSelector(key));
    if (!input) return () => {};
    input.disabled = false;
    const field = input.closest<HTMLElement>(".placeholder-container");
    if (!field) return () => {};
    const error = field.querySelector<HTMLElement>(".error-input-message");
    if (!error) return () => {};
    const clear = field.querySelector<HTMLButtonElement>("button.clearInput");
    const supplied = options.initialValues?.[key] ?? "";
    const initial =
      options.kind === "full-name"
        ? supplied
        : maskBoatNativeField(options.kind, supplied);
    values.set(key, initial);
    touched.set(key, false);
    focused.set(key, false);
    inputs.set(key, input);
    fields.set(key, field);
    errors.set(key, error);
    if (clear) clears.set(key, clear);

    if (
      options.kind === "name" ||
      options.kind === "full-name" ||
      options.kind === "qid"
    ) {
      input.setAttribute("data-private", "true");
      input.setAttribute("data-hj-suppress", "");
      input.setAttribute("autocomplete", "off");
    }
  }

  const renderField = (key: string): void => {
    const input = inputs.get(key);
    const field = fields.get(key);
    const error = errors.get(key);
    if (!input || !field || !error) return;
    const value = values.get(key) ?? "";
    const valid = isBoatNativeFieldValid(options.kind, key, value);
    const invalid = Boolean(touched.get(key)) && !valid;
    input.value = displayValue(options.kind, value);
    input.classList.toggle("acceptInp", valid && options.kind !== "engines");
    input.classList.toggle(
      "focus",
      Boolean(focused.get(key)) && options.kind === "engines"
    );
    input.setAttribute("aria-invalid", String(invalid));
    field.classList.toggle("error", invalid);
    error.hidden = !invalid;
    error.textContent = invalid
      ? sourceErrorMessage(options.locale, options.kind, value)
      : "";
    const clear = clears.get(key);
    if (clear) clear.hidden = !focused.get(key) || value.length === 0;
  };

  const render = (): void => {
    for (const key of FIELD_KEYS[options.kind]) renderField(key);
    const counter = form.querySelector<HTMLElement>(".num-input");
    if (counter)
      counter.classList.toggle("show", Boolean(focused.get("engines")));
  };

  const setValueFromInput = (key: string): void => {
    const input = inputs.get(key);
    if (!input) return;
    const raw = input.value;
    const rawCaret = input.selectionStart ?? raw.length;
    const previous = values.get(key) ?? "";

    if (options.kind === "full-name" && !acceptsBoatFullNameInput(raw)) {
      touched.set(key, false); // BaseInput resets validation before the parent input gate.
      input.value = displayValue(options.kind, previous);
      clearSelection(input, input.value.slice(0, rawCaret));
      renderField(key);
      return;
    }

    let next = raw;
    if (options.kind === "registration") next = maskBoatRegistration(raw);
    else if (options.kind === "chassis") next = maskBoatChassis(raw);
    else if (options.kind === "engines") next = maskBoatEngines(raw);
    else if (options.kind === "qid") next = maskBoatQid(raw);
    else if (options.kind === "capacity") next = parseBoatCapacity(raw);

    values.set(key, next);
    touched.set(key, false); // BaseInput.onInput calls validation.$reset().
    renderField(key);

    const nextDisplay = displayValue(options.kind, next);
    let nextCaret = rawCaret;
    if (options.kind === "capacity") {
      const oldDisplay = displayValue(options.kind, previous);
      const commas =
        (nextDisplay.match(/,/g) ?? []).length -
        (oldDisplay.match(/,/g) ?? []).length;
      nextCaret = rawCaret + commas;
    } else if (options.kind !== "full-name" && options.kind !== "name") {
      nextCaret = maskBoatNativeField(
        options.kind,
        raw.slice(0, rawCaret)
      ).length;
    }
    try {
      input.setSelectionRange(
        Math.max(0, Math.min(nextCaret, input.value.length)),
        Math.max(0, Math.min(nextCaret, input.value.length))
      );
    } catch {
      // Selection APIs are unavailable in a few non-browser test doubles.
    }
  };

  const clearField = (key: string): void => {
    const input = inputs.get(key);
    if (!input) return;
    values.set(key, "");
    input.value = "";
    // Source clearInput emits input but does not explicitly reset touched.
    renderField(key);
  };

  const changeEngines = (delta: number): void => {
    const input = inputs.get("engines");
    if (!input) return;
    const current = Number(values.get("engines") || 0);
    const next = Math.max(0, current + delta);
    values.set("engines", maskBoatEngines(String(next)));
    touched.set("engines", false);
    renderField("engines");
    input.focus({ preventScroll: true });
  };

  const submit = (): void => {
    for (const key of FIELD_KEYS[options.kind]) touched.set(key, true);
    render();
    const valid = FIELD_KEYS[options.kind].every(key =>
      isBoatNativeFieldValid(options.kind, key, values.get(key) ?? "")
    );
    if (valid) callback(copyValues(options.kind, values));
  };

  const requestSubmit = (): void => {
    if (typeof form.requestSubmit === "function") form.requestSubmit();
    else submit();
  };

  const onInput = (event: Event): void => {
    if (disposed || !(event.target instanceof HTMLInputElement)) return;
    const key = event.target.dataset.localBoatField;
    if (!key || !inputs.has(key)) return;
    setValueFromInput(key);
  };
  const onFocus = (event: FocusEvent): void => {
    if (!(event.target instanceof HTMLInputElement)) return;
    const key = event.target.dataset.localBoatField;
    if (!key || !inputs.has(key)) return;
    focused.set(key, true);
    renderField(key);
    render();
  };
  const onBlur = (event: FocusEvent): void => {
    if (!(event.target instanceof HTMLInputElement)) return;
    const key = event.target.dataset.localBoatField;
    if (!key || !inputs.has(key)) return;
    focused.set(key, false);
    renderField(key);
    render();
  };
  const onMouseDown = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const clear = event.target.closest("button.clearInput");
    if (clear && form.contains(clear)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const counter = event.target.closest<HTMLElement>(".num-input");
    if (!counter || !form.contains(counter)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.target.closest(".plus")) changeEngines(1);
    else if (event.target.closest(".minus")) changeEngines(-1);
  };
  const onClick = (event: MouseEvent): void => {
    if (disposed || !(event.target instanceof Element)) return;
    const clear = event.target.closest<HTMLButtonElement>("button.clearInput");
    if (clear && form.contains(clear)) {
      event.preventDefault();
      event.stopPropagation();
      const key = clear
        .closest<HTMLElement>(".placeholder-container")
        ?.querySelector<HTMLInputElement>("[data-local-boat-field]")
        ?.dataset.localBoatField;
      if (key) clearField(key);
      return;
    }
    if (event.target.closest(".num-input .plus, .num-input .minus")) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const button = event.target.closest<HTMLButtonElement>(
      'button[type="submit"], button.btn'
    );
    if (!button || !form.contains(button)) return;
    event.preventDefault();
    event.stopPropagation();
    requestSubmit();
  };
  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    if (!disposed) submit();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (disposed || event.key !== "Enter" || event.isComposing) return;
    if (
      !(event.target instanceof HTMLInputElement) ||
      !inputs.has(event.target.dataset.localBoatField ?? "")
    )
      return;
    event.preventDefault();
    event.stopPropagation();
    requestSubmit();
  };

  form.addEventListener("input", onInput);
  form.addEventListener("change", onInput);
  form.addEventListener("focus", onFocus, true);
  form.addEventListener("blur", onBlur, true);
  form.addEventListener("mousedown", onMouseDown, true);
  form.addEventListener("click", onClick, true);
  form.addEventListener("submit", onSubmit, true);
  form.addEventListener("keydown", onKeyDown, true);

  for (const key of FIELD_KEYS[options.kind]) {
    inputs.get(key)!.value = displayValue(options.kind, values.get(key) ?? "");
  }
  render();

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    form.removeEventListener("input", onInput);
    form.removeEventListener("change", onInput);
    form.removeEventListener("focus", onFocus, true);
    form.removeEventListener("blur", onBlur, true);
    form.removeEventListener("mousedown", onMouseDown, true);
    form.removeEventListener("click", onClick, true);
    form.removeEventListener("submit", onSubmit, true);
    form.removeEventListener("keydown", onKeyDown, true);
    form.innerHTML = originalMarkup;
    for (const attribute of Array.from(form.attributes))
      form.removeAttribute(attribute.name);
    for (const attribute of originalAttributes)
      form.setAttribute(attribute.name, attribute.value);
    installedForms.delete(form);
    originalMarkup = "";
    originalAttributes.length = 0;
    values.clear();
    touched.clear();
    focused.clear();
    inputs.clear();
    fields.clear();
    errors.clear();
    clears.clear();
    callback = () => {};
  };
  installedForms.set(form, dispose);
  return dispose;
}

export const BOAT_NATIVE_FIELD_CONTRACT = {
  detailsMainSelector: DETAILS_MAIN_SELECTOR,
  errorScopeAttribute: ERROR_SCOPE_ATTRIBUTE,
  fieldKeys: FIELD_KEYS,
  sourceDeltas: [
    "data-local-boat-field and data-local-boat-field-form hooks",
    "data-private/data-hj-suppress and autocomplete=off on name/full-name/QID inputs",
    "hidden initial error/clear controls for local rendering",
    "QID guide uses a LOCAL public-asset marker until the parent copies the guide",
  ],
} as const;
