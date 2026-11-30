/**
 * Local-only form control support for captured original pages.
 *
 * This module deliberately only changes native controls in the supplied DOM. It
 * does not submit, validate, persist, or observe values outside that DOM.
 */

export type LocalFormControlKind =
  | "ordinary"
  | "phone"
  | "sensitive"
  | "non-input";

export interface LocalFormControlDescriptor {
  tagName: string;
  type?: string | null;
  name?: string | null;
  id?: string | null;
  dataTest?: string | null;
  ariaLabel?: string | null;
  labelText?: string | null;
  labelledByText?: string | null;
  localPhone?: boolean;
}

type LocalFormControl =
  | HTMLInputElement
  | HTMLTextAreaElement
  | HTMLSelectElement;
type CheckableControl = HTMLInputElement;

type AttributeSnapshot = {
  present: boolean;
  value: string | null;
};

type StyleSnapshot = {
  element: Element;
  classes: string[];
};

type CheckedRecord = {
  field: CheckableControl;
  label: Element | null;
  group: Element | null;
};

type CheckedGroup = {
  records: CheckedRecord[];
  tokensByTarget: Map<Element, Set<string>>;
  groupTokens: Set<string>;
};

const textualInputTypes = new Set(["text", "email", "number", "search", "url"]);
const ordinaryInputTypes = new Set([...textualInputTypes, "checkbox", "radio"]);
const nonInputTypes = new Set([
  "button",
  "color",
  "date",
  "datetime-local",
  "file",
  "hidden",
  "image",
  "month",
  "range",
  "reset",
  "submit",
  "time",
  "week",
]);
const disabledClassPattern = /(?:--disabled$|^is-disabled$)/;
const checkedClassPattern = /(?:--checked$|--selected$)/;

const sensitiveTerms = [
  // Authentication and one-time codes.
  "password",
  "passcode",
  "pin",
  "otp",
  "one time",
  "verification code",
  "authentication code",
  "authorization code",
  "auth code",
  "security code",
  "captcha",
  // Identity documents and identifiers.
  "qid",
  "qatar id",
  "civil id",
  "national id",
  "identity card",
  "identity number",
  "passport",
  // Financial account and card details.
  "credit card",
  "card number",
  "cardholder",
  "cvv",
  "cvc",
  "iban",
  "bank",
  "bank account",
  "account number",
  "routing number",
  "sort code",
  "swift",
  // Health and birth information.
  "medical",
  "health",
  "illness",
  "disease",
  "diagnosis",
  "medication",
  "allergy",
  "date of birth",
  "birth date",
  "birthdate",
  "dob",
  "expiry",
  "expiration",
  // Common Arabic field labels in the captured pages.
  "كلمة المرور",
  "رمز التحقق",
  "رمز المصادقة",
  "الهوية",
  "الرقم المدني",
  "جواز السفر",
  "بطاقة ائتمانية",
  "رمز الأمان",
  "الحساب البنكي",
  "المصرف",
  "طبي",
  "صحي",
  "تاريخ الميلاد",
  "انتهاء",
];

const phoneTerms = [
  "phone",
  "phone number",
  "mobile",
  "mobile number",
  "telephone",
  "telephone number",
  "tel",
  "contact number",
  "رقم الهاتف",
  "الهاتف",
  "الجوال",
  "المحمول",
];

function normalize(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .toLocaleLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function hasTerm(
  signals: readonly string[],
  terms: readonly string[]
): boolean {
  return signals.some(signal => {
    const paddedSignal = ` ${signal} `;
    return terms.some(term => {
      const normalizedTerm = normalize(term);
      return paddedSignal.includes(` ${normalizedTerm} `);
    });
  });
}

function descriptorSignals(descriptor: LocalFormControlDescriptor): string[] {
  return [
    descriptor.name,
    descriptor.id,
    descriptor.dataTest,
    descriptor.ariaLabel,
    descriptor.labelText,
    descriptor.labelledByText,
  ]
    .filter((value): value is string => Boolean(value?.trim()))
    .map(normalize);
}

function inputType(descriptor: LocalFormControlDescriptor): string {
  return normalize(descriptor.type ?? "text") || "text";
}

/**
 * Pure classification used by the DOM adapter and by Node-environment tests.
 * Only the field's own identifying attributes and associated label text belong
 * in the descriptor; ancestor form text must not be passed here.
 */
export function classifyLocalFormControlDescriptor(
  descriptor: LocalFormControlDescriptor
): LocalFormControlKind {
  const tagName = normalize(descriptor.tagName);
  if (!(tagName === "input" || tagName === "textarea" || tagName === "select"))
    return "non-input";

  const type = inputType(descriptor);
  if (tagName === "input" && type === "password") return "sensitive";

  const signals = descriptorSignals(descriptor);
  if (hasTerm(signals, sensitiveTerms)) return "sensitive";
  if (tagName === "input" && nonInputTypes.has(type)) return "non-input";
  if (
    (tagName === "input" && type === "tel") ||
    descriptor.localPhone === true ||
    hasTerm(signals, phoneTerms)
  )
    return "phone";

  if (tagName === "input" && !ordinaryInputTypes.has(type)) return "non-input";
  return "ordinary";
}

function isFormControl(element: Element): element is LocalFormControl {
  const tagName = element.tagName.toLowerCase();
  return tagName === "input" || tagName === "textarea" || tagName === "select";
}

function isInputControl(
  element: LocalFormControl
): element is HTMLInputElement {
  return element.tagName.toLowerCase() === "input";
}

function getAttribute(element: Element, name: string): string | null {
  return element.getAttribute(name);
}

function associatedLabel(field: Element): Element | null {
  const nested =
    typeof field.closest === "function" ? field.closest("label") : null;
  if (nested) return nested;

  const id = getAttribute(field, "id");
  const ownerDocument = field.ownerDocument;
  if (!id || !ownerDocument) return null;
  for (const label of Array.from(ownerDocument.querySelectorAll("label"))) {
    if (label.htmlFor === id) return label;
  }
  return null;
}

function labelledByText(field: Element): string | null {
  const value = getAttribute(field, "aria-labelledby");
  const ownerDocument = field.ownerDocument;
  if (!value || !ownerDocument) return null;
  const text = value
    .split(/\s+/)
    .map(id => ownerDocument.getElementById(id)?.textContent?.trim() ?? "")
    .filter(Boolean)
    .join(" ");
  return text || null;
}

function descriptorFor(field: LocalFormControl): LocalFormControlDescriptor {
  const label = associatedLabel(field);
  return {
    tagName: field.tagName,
    type: field.tagName.toLowerCase() === "input" ? field.type : null,
    name: getAttribute(field, "name"),
    id: getAttribute(field, "id"),
    dataTest: getAttribute(field, "data-test"),
    ariaLabel: getAttribute(field, "aria-label"),
    labelText: label?.textContent?.trim() ?? null,
    labelledByText: labelledByText(field),
    localPhone: field.hasAttribute("data-local-phone"),
  };
}

/** Classify a real native form control using only its own metadata and labels. */
export function classifyLocalFormControl(field: Element): LocalFormControlKind {
  if (!isFormControl(field)) return "non-input";
  return classifyLocalFormControlDescriptor(descriptorFor(field));
}

function snapshotAttribute(element: Element, name: string): AttributeSnapshot {
  return {
    present: element.hasAttribute(name),
    value: element.getAttribute(name),
  };
}

function restoreAttribute(
  element: Element,
  name: string,
  snapshot: AttributeSnapshot
): void {
  if (snapshot.present) element.setAttribute(name, snapshot.value ?? "");
  else element.removeAttribute(name);
}

function classTokens(element: Element, pattern: RegExp): string[] {
  return Array.from(element.classList).filter(token => pattern.test(token));
}

function removeDisabledClasses(field: Element): StyleSnapshot[] {
  const snapshots: StyleSnapshot[] = [];
  const elements = [field, field.parentElement].filter(
    (element): element is Element => element !== null
  );
  for (const element of elements) {
    const classes = classTokens(element, disabledClassPattern);
    if (classes.length === 0) continue;
    classes.forEach(token => element.classList.remove(token));
    snapshots.push({ classes, element });
  }
  return snapshots;
}

function checkedLabel(field: CheckableControl): Element | null {
  return associatedLabel(field);
}

function checkedGroup(field: CheckableControl): Element | null {
  const semantic =
    typeof field.closest === "function"
      ? field.closest('fieldset, [role="group"], [role="radiogroup"]')
      : null;
  if (semantic) return semantic;
  const parent = field.parentElement;
  return parent &&
    parent.tagName.toLowerCase() !== "label" &&
    classTokens(parent, checkedClassPattern).length > 0
    ? parent
    : null;
}

function formOwner(field: CheckableControl): Element | null {
  return (
    field.form ??
    (typeof field.closest === "function" ? field.closest("form") : null)
  );
}

function sameRadioGroup(a: CheckableControl, b: CheckableControl): boolean {
  if (a.type.toLowerCase() !== "radio" || b.type.toLowerCase() !== "radio")
    return false;
  const groupA = checkedGroup(a);
  const groupB = checkedGroup(b);
  if (groupA && groupA === groupB) return true;
  const nameA = a.getAttribute("name") ?? "";
  const nameB = b.getAttribute("name") ?? "";
  return Boolean(nameA && nameA === nameB && formOwner(a) === formOwner(b));
}

function checkedState(field: CheckableControl): "true" | "false" | "mixed" {
  if (field.type.toLowerCase() === "checkbox" && field.indeterminate)
    return "mixed";
  return field.checked ? "true" : "false";
}

function createCheckedGroups(records: CheckedRecord[]): CheckedGroup[] {
  const groups: CheckedGroup[] = [];
  for (const record of records) {
    const existing =
      record.field.type.toLowerCase() === "radio"
        ? groups.find(group =>
            group.records.some(item => sameRadioGroup(item.field, record.field))
          )
        : null;
    if (existing) {
      existing.records.push(record);
      continue;
    }
    groups.push({
      groupTokens: new Set(
        record.group ? classTokens(record.group, checkedClassPattern) : []
      ),
      records: [record],
      tokensByTarget: new Map(),
    });
  }

  for (const group of groups) {
    for (const record of group.records) {
      const labelTokens = record.label
        ? classTokens(record.label, checkedClassPattern)
        : [];
      if (record.label) {
        group.tokensByTarget.set(record.label, new Set(labelTokens));
      }
      if (record.group) {
        for (const token of classTokens(record.group, checkedClassPattern))
          group.groupTokens.add(token);
      }
    }
  }
  return groups;
}

function synchronizeCheckedGroup(
  group: CheckedGroup,
  rememberClass: (element: Element, token: string) => void
): void {
  const anyChecked = group.records.some(record => record.field.checked);
  for (const record of group.records) {
    const shouldHave = record.field.checked;
    record.field.setAttribute("aria-checked", checkedState(record.field));
    if (record.label) {
      const tokens = group.tokensByTarget;
      const observedTokens = new Set<string>();
      for (const values of tokens.values())
        values.forEach(token => observedTokens.add(token));
      for (const token of observedTokens) {
        rememberClass(record.label, token);
        record.label.classList.toggle(token, shouldHave);
      }
    }
    if (record.group) {
      for (const token of group.groupTokens) {
        rememberClass(record.group, token);
        record.group.classList.toggle(token, anyChecked);
      }
    }
  }
}

function isTextualControl(
  field: LocalFormControl
): field is HTMLInputElement | HTMLTextAreaElement {
  if (field.tagName.toLowerCase() === "textarea") return true;
  return (
    field.tagName.toLowerCase() === "input" &&
    textualInputTypes.has(field.type.toLowerCase())
  );
}

/**
 * Enable safe, native local preview controls below `root`.
 *
 * The returned cleanup removes only listeners and changes made by this utility,
 * clears values typed into ordinary non-readonly text controls, and restores
 * the source disabled/privacy/style state. It never writes to storage or the
 * network.
 */
export function enableLocalPreviewControls(root: HTMLElement): () => void {
  const controls: LocalFormControl[] = [];
  if (isFormControl(root)) controls.push(root);
  root
    .querySelectorAll<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >("input, textarea, select")
    .forEach(control => {
      if (!controls.includes(control)) controls.push(control);
    });

  const cleanupActions: Array<() => void> = [];
  const ordinaryTextStates: Array<{
    field: HTMLInputElement | HTMLTextAreaElement;
    initialValue: string;
    initiallyReadOnly: boolean;
  }> = [];
  const classSnapshots: StyleSnapshot[] = [];
  const checkedClassSnapshots = new Map<Element, Map<string, boolean>>();
  const checkedRecords: CheckedRecord[] = [];
  const listeners: Array<{
    field: CheckableControl;
    listener: () => void;
  }> = [];

  const rememberCheckedClass = (element: Element, token: string) => {
    let tokens = checkedClassSnapshots.get(element);
    if (!tokens) {
      tokens = new Map();
      checkedClassSnapshots.set(element, tokens);
    }
    if (!tokens.has(token))
      tokens.set(token, element.classList.contains(token));
  };

  for (const field of controls) {
    const kind = classifyLocalFormControl(field);
    if (kind === "phone") continue;

    if (kind === "non-input") continue;

    const disabled = field.disabled;
    const autocomplete = snapshotAttribute(field, "autocomplete");
    const dataPrivate = snapshotAttribute(field, "data-private");
    const suppress = snapshotAttribute(field, "data-hj-suppress");
    const ariaDisabled = snapshotAttribute(field, "aria-disabled");

    field.setAttribute("autocomplete", "off");
    field.setAttribute("data-private", "true");
    field.setAttribute("data-hj-suppress", "");

    if (kind === "sensitive") {
      field.disabled = true;
      cleanupActions.push(() => {
        field.disabled = disabled;
        restoreAttribute(field, "autocomplete", autocomplete);
        restoreAttribute(field, "data-private", dataPrivate);
        restoreAttribute(field, "data-hj-suppress", suppress);
      });
      continue;
    }

    field.disabled = false;
    if (ariaDisabled.value === "true") field.removeAttribute("aria-disabled");
    classSnapshots.push(...removeDisabledClasses(field));
    if (isTextualControl(field)) {
      ordinaryTextStates.push({
        field,
        initialValue: field.value,
        initiallyReadOnly: field.readOnly,
      });
    }

    if (
      isInputControl(field) &&
      (field.type.toLowerCase() === "checkbox" ||
        field.type.toLowerCase() === "radio")
    ) {
      checkedRecords.push({
        field,
        group: checkedGroup(field),
        label: checkedLabel(field),
      });
    }

    cleanupActions.push(() => {
      field.disabled = disabled;
      restoreAttribute(field, "autocomplete", autocomplete);
      restoreAttribute(field, "data-private", dataPrivate);
      restoreAttribute(field, "data-hj-suppress", suppress);
      restoreAttribute(field, "aria-disabled", ariaDisabled);
    });
  }

  const checkedGroups = createCheckedGroups(checkedRecords);
  const synchronizeAllChecked = () => {
    checkedGroups.forEach(group =>
      synchronizeCheckedGroup(group, rememberCheckedClass)
    );
  };
  for (const record of checkedRecords) {
    const listener = () => synchronizeAllChecked();
    record.field.addEventListener("change", listener);
    listeners.push({ field: record.field, listener });
  }
  synchronizeAllChecked();

  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;

    listeners.forEach(({ field, listener }) =>
      field.removeEventListener("change", listener)
    );
    for (const state of ordinaryTextStates) {
      if (!state.initiallyReadOnly && state.field.value !== state.initialValue)
        state.field.value = "";
    }
    for (const [element, tokens] of checkedClassSnapshots) {
      for (const [token, wasPresent] of tokens) {
        element.classList.toggle(token, wasPresent);
      }
    }
    for (const snapshot of classSnapshots) {
      snapshot.classes.forEach(token => snapshot.element.classList.add(token));
    }
    cleanupActions.forEach(cleanup => cleanup());
  };
}
