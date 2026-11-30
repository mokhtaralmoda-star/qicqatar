import {
  filterLifeClassicBeneficiaryEmail,
  filterLifeClassicBeneficiaryFullName,
  isLifeClassicBeneficiaryEmail,
  isValidLifeClassicBeneficiaryPhone,
  maskLifeClassicBeneficiaryQid,
} from "./life-classic-beneficiary-info-controls";
import { installLifeClassicDatepicker } from "./life-classic-datepicker";
import {
  formatLifeClassicBirth,
  formatLifeClassicBirthEdit,
  parseLifeClassicBirth,
} from "./life-classic-date-rules";
import {
  formatLifeClassicPhoneEdit,
  lifeClassicPhonePasteDigits,
} from "./life-classic-phone-input";
import { formatQatarPhone, qatarPhoneDigits } from "./local-phone";
import {
  parsePersonalPolicyDate,
  personalPolicyDateLabel,
  personalPolicyValidityLabel,
  qatarCalendarToday,
} from "./life-classic-personal-reference";
import { filterLifeClassicWorkText } from "./life-classic-work-info-controls";
import { CHECKOUT_EDIT_COPY } from "./life-classic-check-out-edit-markup";

export type CheckoutEditParty = "policyholder" | "beneficiary";

export type CheckoutEditField =
  | "gender"
  | "fullName"
  | "dob"
  | "qid"
  | "maritalStatus"
  | "policyStartDate"
  | "nationality"
  | "occupation"
  | "employer"
  | "workAddress"
  | "sourceOfFund"
  | "sourceDescription"
  | "relation"
  | "countryOfResidence"
  | "phone"
  | "email";

export type CheckoutEditValues = Record<CheckoutEditField, string>;

export interface LifeClassicCheckOutEditContext {
  locale: "ar" | "en";
  getValues: (party: CheckoutEditParty) => Partial<CheckoutEditValues>;
  onSave: (party: CheckoutEditParty, values: CheckoutEditValues) => void;
  onNotice: (message: string) => void;
  onOpen?: () => void;
}

export interface LifeClassicCheckOutEditController {
  open: (party: CheckoutEditParty, opener: HTMLElement) => void;
  close: () => void;
  cleanup: () => void;
}

export type CheckoutEditErrorKey = CheckoutEditField;

export type CheckoutEditValidationValues = Partial<CheckoutEditValues> & {
  selected?: Partial<Record<CheckoutEditField, boolean>>;
};

const allFields: readonly CheckoutEditField[] = [
  "gender",
  "fullName",
  "dob",
  "qid",
  "maritalStatus",
  "policyStartDate",
  "nationality",
  "occupation",
  "employer",
  "workAddress",
  "sourceOfFund",
  "sourceDescription",
  "relation",
  "countryOfResidence",
  "phone",
  "email",
];

const policyholderFields: readonly CheckoutEditField[] = [
  "gender",
  "fullName",
  "dob",
  "maritalStatus",
  "policyStartDate",
  "nationality",
  "occupation",
  "employer",
  "workAddress",
  "sourceOfFund",
  "sourceDescription",
  "phone",
  "email",
];

const beneficiaryFields: readonly CheckoutEditField[] = [
  "gender",
  "fullName",
  "dob",
  "qid",
  "relation",
  "countryOfResidence",
  "nationality",
  "phone",
  "email",
];

const selectKinds = [
  "maritalStatus",
  "nationality",
  "occupation",
  "sourceOfFund",
  "relation",
  "countryOfResidence",
] as const;

type SelectKind = (typeof selectKinds)[number];

const textKinds = [
  "fullName",
  "qid",
  "employer",
  "workAddress",
  "sourceDescription",
  "phone",
  "email",
] as const;

type TextKind = (typeof textKinds)[number];

type LocalElement = HTMLElement & {
  checked?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  maxLength?: number;
  value?: string;
  selectionStart?: number | null;
  selectionEnd?: number | null;
  setSelectionRange?: (start: number, end: number) => void;
};

type PartyDom = {
  party: CheckoutEditParty;
  content: HTMLElement | null;
  fields: Partial<Record<CheckoutEditField, HTMLInputElement>>;
  genders: HTMLInputElement[];
  selects: Partial<Record<SelectKind, HTMLElement>>;
  menus: Partial<Record<SelectKind, HTMLElement>>;
  searches: Partial<Record<SelectKind, HTMLInputElement>>;
  options: Partial<Record<SelectKind, HTMLElement[]>>;
  descriptionWrapper: HTMLElement | null;
  validity: HTMLElement | null;
  phoneGhosts: HTMLElement[];
  rawDob: string;
  policyDate: Date | null;
};

const installed = new WeakMap<HTMLElement, () => void>();

const emptyValues = (): CheckoutEditValues =>
  Object.fromEntries(allFields.map(field => [field, ""])) as CheckoutEditValues;

function isParty(value: string | undefined): value is CheckoutEditParty {
  return value === "policyholder" || value === "beneficiary";
}

function isSelectKind(value: string | undefined): value is SelectKind {
  return selectKinds.includes(value as SelectKind);
}

function isTextKind(value: string | undefined): value is TextKind {
  return textKinds.includes(value as TextKind);
}

function setAttribute(
  element: Element,
  name: string,
  value: string | null
): void {
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

function setHidden(element: HTMLElement, hidden: boolean): void {
  element.hidden = hidden;
  setAttribute(element, "hidden", hidden ? "" : null);
}

function addClass(element: Element, className: string): void {
  const classes = (element.getAttribute("class") ?? "")
    .split(/\s+/)
    .filter(Boolean);
  if (!classes.includes(className)) classes.push(className);
  element.setAttribute("class", classes.join(" "));
}

function removeClass(element: Element, className: string): void {
  element.setAttribute(
    "class",
    (element.getAttribute("class") ?? "")
      .split(/\s+/)
      .filter(name => name && name !== className)
      .join(" ")
  );
}

function asElement(target: EventTarget | null): HTMLElement | null {
  if (!target || typeof (target as HTMLElement).closest !== "function")
    return null;
  return target as HTMLElement;
}

function stop(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation?.();
}

function valueOf(element: HTMLElement | null | undefined): string {
  return String((element as LocalElement | null)?.value ?? "");
}

function validFullName(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.length >= 2 &&
    trimmed.split(/\s+/).filter(Boolean).length >= 2 &&
    trimmed === filterLifeClassicBeneficiaryFullName(trimmed)
  );
}

function normalizeDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));
}

function isValidQid(value: string): boolean {
  const qid = maskLifeClassicBeneficiaryQid(value);
  return qid.length === 11 && /^[23]/.test(qid);
}

function selectedValue(
  values: CheckoutEditValidationValues,
  field: CheckoutEditField
): boolean {
  return values.selected?.[field] ?? Boolean((values[field] ?? "").trim());
}

function hasValidPolicyDate(
  value: string,
  locale: "ar" | "en",
  today = qatarCalendarToday()
): boolean {
  const min = new Date(today);
  const max = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 364
  );
  return Boolean(parsePersonalPolicyDate(value, locale, min, max));
}

/**
 * Source-shaped edit validation. Locked DOB values are intentionally not
 * inspected: checkout receives them from the source and the popup renders
 * them disabled/read-only.
 */
export function validateLifeClassicCheckOutEdit(
  party: CheckoutEditParty,
  values: CheckoutEditValidationValues,
  locale: "ar" | "en" = "en",
  today = qatarCalendarToday()
): CheckoutEditErrorKey[] {
  const invalid: CheckoutEditErrorKey[] = [];
  if (values.gender !== "1" && values.gender !== "2") invalid.push("gender");
  if (!validFullName(values.fullName ?? "")) invalid.push("fullName");

  if (party === "policyholder") {
    if (!selectedValue(values, "maritalStatus")) invalid.push("maritalStatus");
    if (!hasValidPolicyDate(values.policyStartDate ?? "", locale, today))
      invalid.push("policyStartDate");
    if (!selectedValue(values, "nationality")) invalid.push("nationality");
    if (!selectedValue(values, "occupation")) invalid.push("occupation");
    if (!(values.employer ?? "").trim()) invalid.push("employer");
    if ((values.workAddress ?? "").trim().length < 3)
      invalid.push("workAddress");
    if (!selectedValue(values, "sourceOfFund")) invalid.push("sourceOfFund");
  } else {
    if (!isValidQid(values.qid ?? "")) invalid.push("qid");
    if (!selectedValue(values, "relation")) invalid.push("relation");
    if (!selectedValue(values, "countryOfResidence"))
      invalid.push("countryOfResidence");
    if (!selectedValue(values, "nationality")) invalid.push("nationality");
  }

  if (!isValidLifeClassicBeneficiaryPhone(values.phone ?? ""))
    invalid.push("phone");
  if (!isLifeClassicBeneficiaryEmail(values.email ?? "")) invalid.push("email");
  return invalid;
}

export const validateCheckoutEdit = validateLifeClassicCheckOutEdit;

function formatLongDate(locale: "ar" | "en", raw: string): string {
  const parsed = parseLifeClassicBirth(raw);
  if (!parsed) return "";
  return new Intl.DateTimeFormat(
    locale === "ar" ? "ar-QA-u-nu-latn" : "en-GB",
    {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }
  ).format(
    new Date(
      Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
    )
  );
}

function partyFields(party: CheckoutEditParty): readonly CheckoutEditField[] {
  return party === "policyholder" ? policyholderFields : beneficiaryFields;
}

function fieldSelector(field: CheckoutEditField): string {
  return `[data-local-checkout-edit-field="${field}"]`;
}

function selectSelector(kind: SelectKind): string {
  return `[data-local-checkout-edit-select="${kind}"]`;
}

function menuSelector(kind: SelectKind): string {
  return `[data-local-checkout-edit-menu="${kind}"]`;
}

function optionSelector(kind: SelectKind): string {
  return `[data-local-checkout-edit-option="${kind}"]`;
}

function searchSelector(kind: SelectKind): string {
  return `input[data-local-checkout-edit-search="${kind}"]`;
}

function markerDescendant(
  root: HTMLElement | null,
  attribute: string,
  value: string
): HTMLElement | null {
  if (!root) return null;
  const direct = root.querySelector<HTMLElement>(`[${attribute}="${value}"]`);
  if (direct) return direct;
  return (
    Array.from(root.querySelectorAll<HTMLElement>("*")).find(
      element => element.getAttribute(attribute) === value
    ) ?? null
  );
}

function makePartyDom(root: HTMLElement, party: CheckoutEditParty): PartyDom {
  const content = root.querySelector<HTMLElement>(
    `[data-local-checkout-edit-form="${party}"]`
  );
  const fields: Partial<Record<CheckoutEditField, HTMLInputElement>> = {};
  if (content) {
    for (const field of partyFields(party)) {
      const element =
        content.querySelector<HTMLInputElement>(fieldSelector(field)) ??
        (markerDescendant(
          content,
          "data-local-checkout-edit-field",
          field
        ) as HTMLInputElement | null);
      if (element) fields[field] = element;
    }
  }
  const genders = content
    ? Array.from(
        content.querySelectorAll<HTMLInputElement>(
          `${fieldSelector("gender")}[type="radio"]`
        )
      )
    : [];
  const selects: Partial<Record<SelectKind, HTMLElement>> = {};
  const menus: Partial<Record<SelectKind, HTMLElement>> = {};
  const searches: Partial<Record<SelectKind, HTMLInputElement>> = {};
  const options: Partial<Record<SelectKind, HTMLElement[]>> = {};
  for (const kind of selectKinds) {
    const select =
      content?.querySelector<HTMLElement>(selectSelector(kind)) ??
      markerDescendant(content, "data-local-checkout-edit-select", kind);
    const menu =
      content?.querySelector<HTMLElement>(menuSelector(kind)) ??
      markerDescendant(content, "data-local-checkout-edit-menu", kind);
    const search =
      content?.querySelector<HTMLInputElement>(searchSelector(kind)) ??
      (markerDescendant(
        content,
        "data-local-checkout-edit-search",
        kind
      ) as HTMLInputElement | null);
    if (select) selects[kind] = select;
    if (menu) menus[kind] = menu;
    if (search) searches[kind] = search;
    options[kind] = menu
      ? Array.from(menu.querySelectorAll<HTMLElement>(optionSelector(kind)))
          .length
        ? Array.from(menu.querySelectorAll<HTMLElement>(optionSelector(kind)))
        : Array.from(menu.querySelectorAll<HTMLElement>("*")).filter(
            option =>
              option.getAttribute("data-local-checkout-edit-option") === kind
          )
      : [];
  }
  return {
    party,
    content,
    fields,
    genders,
    selects,
    menus,
    searches,
    options,
    descriptionWrapper:
      content?.querySelector<HTMLElement>(
        "[data-local-checkout-edit-source-description]"
      ) ?? null,
    validity:
      content?.querySelector<HTMLElement>(
        "[data-local-checkout-edit-policy-validity]"
      ) ?? null,
    phoneGhosts: content
      ? Array.from(
          content.querySelectorAll<HTMLElement>(
            "[data-local-checkout-edit-phone-ghost]"
          )
        )
      : [],
    rawDob: "",
    policyDate: null,
  };
}

function rememberAttribute(
  element: Element,
  name: string,
  oldAttributes: WeakMap<Element, Map<string, string | null>>,
  restorers: Array<() => void>
): void {
  let attrs = oldAttributes.get(element);
  if (!attrs) {
    attrs = new Map<string, string | null>();
    oldAttributes.set(element, attrs);
  }
  if (attrs.has(name)) return;
  const old = element.getAttribute(name);
  attrs.set(name, old);
  restorers.push(() => setAttribute(element, name, old));
}

function rememberProperty(
  restore: () => void,
  restorers: Array<() => void>
): void {
  restorers.push(restore);
}

function setAriaExpanded(
  element: HTMLElement,
  value: boolean,
  oldAttributes: WeakMap<Element, Map<string, string | null>>,
  restorers: Array<() => void>
): void {
  rememberAttribute(element, "aria-expanded", oldAttributes, restorers);
  element.setAttribute("aria-expanded", String(value));
}

function setAriaSelected(
  element: HTMLElement,
  value: boolean,
  oldAttributes: WeakMap<Element, Map<string, string | null>>,
  restorers: Array<() => void>
): void {
  rememberAttribute(element, "aria-selected", oldAttributes, restorers);
  element.setAttribute("aria-selected", String(value));
}

function isVisible(element: HTMLElement): boolean {
  if (element.hidden || element.closest("[hidden]")) return false;
  return (
    typeof element.getClientRects !== "function" ||
    element.getClientRects().length > 0
  );
}

function focusableWithin(root: HTMLElement): HTMLElement[] {
  const selector =
    'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';
  const found = Array.from(root.querySelectorAll<HTMLElement>(selector));
  return found.filter(isVisible);
}

function fieldLabel(dom: PartyDom, kind: SelectKind): string {
  return (
    dom.selects[kind]?.querySelector<HTMLElement>(
      `[data-local-checkout-edit-label="${kind}"]`
    )?.textContent ?? ""
  );
}

function setFieldLabel(dom: PartyDom, kind: SelectKind, value: string): void {
  const label = dom.selects[kind]?.querySelector<HTMLElement>(
    `[data-local-checkout-edit-label="${kind}"]`
  );
  if (label) label.textContent = value;
}

function rawSelectValue(dom: PartyDom, kind: SelectKind): string {
  return dom.selects[kind]?.getAttribute("data-selected-value") ?? "";
}

function selectWasChosen(dom: PartyDom, kind: SelectKind): boolean {
  return dom.selects[kind]?.hasAttribute("data-selected-value") ?? false;
}

function normalizeInput(
  field: HTMLInputElement,
  filter: (value: string) => string
): void {
  const control = field as LocalElement;
  const oldValue = field.value;
  const start = control.selectionStart ?? oldValue.length;
  const end = control.selectionEnd ?? start;
  const next = filter(oldValue);
  if (next === oldValue) return;
  field.value = next;
  const nextStart = filter(oldValue.slice(0, start)).length;
  const nextEnd = filter(oldValue.slice(0, end)).length;
  control.setSelectionRange?.(nextStart, nextEnd);
}

function setCursor(field: HTMLInputElement, start: number, end: number): void {
  (field as LocalElement).setSelectionRange?.(start, end);
}

function policyBounds(today = qatarCalendarToday()): { min: Date; max: Date } {
  const min = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const max = new Date(min.getFullYear(), min.getMonth(), min.getDate() + 364);
  return { min, max };
}

function formatPhone(value: string): string {
  return formatLifeClassicPhoneEdit(value).value;
}

function selectedText(dom: PartyDom, kind: SelectKind): string {
  return fieldLabel(dom, kind).trim();
}

function sourceErrorMessage(
  locale: "ar" | "en",
  field: CheckoutEditErrorKey,
  value: string
): string {
  const ar = locale === "ar";
  if (field === "gender") return ar ? "يرجى تحديد الجنس" : "Choose gender";
  if (!value.trim())
    return field === "phone"
      ? ar
        ? "أدخل رقم جوالك"
        : "Enter your mobile number"
      : ar
        ? "املأ الحقل"
        : "Fill in the field";
  if (field === "fullName")
    return ar ? "أدخل اسمك الكامل" : "Enter your full name";
  if (field === "qid") {
    const qid = maskLifeClassicBeneficiaryQid(value);
    if (qid.length < 11)
      return ar ? "يجب أن يتكون من 11 رقم" : "It has to consist of 11 digits";
    return ar ? "يجب أن يبدأ بالرقم 2 أو 3" : "It has to start with 2 or 3";
  }
  if (field === "phone") {
    const digits = qatarPhoneDigits(value);
    if (!digits) return ar ? "أدخل رقم جوالك" : "Enter your mobile number";
    if (digits.length < 8)
      return ar ? "يجب أن يتكون من 11 رقم" : "Should consist of 11 digits";
    return ar
      ? "يجب أن يبدأ بالأرقام 3، 5، 6، 7"
      : "Should start with 3, 5, 6, 7";
  }
  if (field === "email")
    return ar ? "أدخل بريد إلكتروني صحيح" : "Enter a valid email";
  if (field === "workAddress")
    return ar
      ? "يجب أن يتكون عنوان العمل من 3 أحرف على الأقل"
      : "Work address must be at least 3 characters";
  if (field === "policyStartDate")
    return ar ? "اختر تاريخ بداية التأمين" : "Choose a policy start date";
  return ar ? "املأ الحقل" : "Fill in the field";
}

export function installLifeClassicCheckOutEditControls(
  root: HTMLElement,
  context: LifeClassicCheckOutEditContext
): LifeClassicCheckOutEditController {
  installed.get(root)?.();

  const dialog = root.matches("[data-local-checkout-edit-dialog]")
    ? root
    : root.querySelector<HTMLElement>("[data-local-checkout-edit-dialog]");
  if (!dialog) {
    return {
      open: () => {},
      close: () => {},
      cleanup: () => {},
    };
  }

  const document = root.ownerDocument;
  const forms: Record<CheckoutEditParty, PartyDom> = {
    policyholder: makePartyDom(dialog, "policyholder"),
    beneficiary: makePartyDom(dialog, "beneficiary"),
  };
  const title = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-title]"
  );
  const save = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-save]"
  );
  const closeButton = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-close]"
  );
  const backdrop = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-backdrop]"
  );
  const leave = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-leave]"
  );
  const keep = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-keep]"
  );
  const discard = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-discard]"
  );
  const leaveClose = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-leave-close]"
  );
  const footer = dialog.querySelector<HTMLElement>(
    "[data-local-checkout-edit-footer]"
  );

  const restorers: Array<() => void> = [];
  const oldAttributes = new WeakMap<Element, Map<string, string | null>>();
  const allPartyInputs: HTMLInputElement[] = [];
  const allSearches: HTMLInputElement[] = [];
  const allOptions: HTMLElement[] = [];
  const allSelects: HTMLElement[] = [];
  const originalProperties = new WeakSet<Element>();

  const rememberControl = (element: HTMLInputElement): void => {
    for (const name of [
      "disabled",
      "readonly",
      "maxlength",
      "autocomplete",
      "inputmode",
      "data-private",
      "data-hj-suppress",
    ])
      rememberAttribute(element, name, oldAttributes, restorers);
    const control = element as LocalElement;
    if (!originalProperties.has(element)) {
      originalProperties.add(element);
      const disabled = Boolean(control.disabled);
      const readOnly = Boolean(control.readOnly);
      const maxLength = control.maxLength;
      rememberProperty(() => {
        control.disabled = disabled;
        control.readOnly = readOnly;
        if (typeof maxLength === "number" && maxLength >= 0)
          control.maxLength = maxLength;
      }, restorers);
    }
    element.setAttribute("autocomplete", "off");
    element.setAttribute("data-private", "true");
    element.setAttribute("data-hj-suppress", "");
  };

  for (const party of ["policyholder", "beneficiary"] as const) {
    const dom = forms[party];
    if (dom.content) {
      rememberAttribute(dom.content, "hidden", oldAttributes, restorers);
      setHidden(dom.content, true);
    }
    for (const field of partyFields(party)) {
      const input = dom.fields[field];
      if (!input) continue;
      allPartyInputs.push(input);
      rememberControl(input);
      const control = input as LocalElement;
      if (field === "dob") {
        rememberProperty(() => {
          control.disabled = Boolean(control.disabled);
          control.readOnly = Boolean(control.readOnly);
        }, restorers);
        control.disabled = true;
        control.readOnly = true;
        input.setAttribute("disabled", "");
        input.setAttribute("readonly", "");
      } else {
        control.disabled = false;
        control.readOnly = false;
        input.removeAttribute("disabled");
        input.removeAttribute("readonly");
      }
      if (field === "employer") {
        control.maxLength = 50;
        input.setAttribute("maxlength", "50");
      } else if (field === "workAddress") {
        control.maxLength = 190;
        input.setAttribute("maxlength", "190");
      } else if (field === "sourceDescription") {
        control.maxLength = 50;
        input.setAttribute("maxlength", "50");
      } else if (field === "qid") {
        control.maxLength = 11;
        input.setAttribute("maxlength", "11");
        input.setAttribute("inputmode", "numeric");
      } else if (field === "phone") {
        control.maxLength = "+974 3123 4567".length;
        input.setAttribute("maxlength", String("+974 3123 4567".length));
        input.setAttribute("inputmode", "numeric");
      }
    }
    dom.genders.forEach(gender => {
      rememberControl(gender);
      allPartyInputs.push(gender);
      const control = gender as LocalElement;
      control.disabled = false;
      control.readOnly = false;
      gender.removeAttribute("disabled");
      gender.removeAttribute("readonly");
    });
    for (const kind of selectKinds) {
      const select = dom.selects[kind];
      const search = dom.searches[kind];
      if (select) {
        allSelects.push(select);
        for (const name of [
          "aria-expanded",
          "aria-invalid",
          "data-selected-value",
          "autocomplete",
          "data-private",
          "data-hj-suppress",
        ])
          rememberAttribute(select, name, oldAttributes, restorers);
        select.setAttribute("autocomplete", "off");
        select.setAttribute("data-private", "true");
        select.setAttribute("data-hj-suppress", "");
      }
      if (search) {
        allSearches.push(search);
        rememberControl(search);
        const searchControl = search as LocalElement;
        searchControl.maxLength = 60;
        search.setAttribute("maxlength", "60");
        searchControl.disabled = false;
        searchControl.readOnly = false;
        search.removeAttribute("disabled");
        search.removeAttribute("readonly");
      }
      for (const option of dom.options[kind] ?? []) {
        allOptions.push(option);
        for (const name of [
          "aria-selected",
          "hidden",
          "data-private",
          "data-hj-suppress",
        ])
          rememberAttribute(option, name, oldAttributes, restorers);
        option.setAttribute("data-private", "true");
        option.setAttribute("data-hj-suppress", "");
      }
      const menu = dom.menus[kind];
      if (menu) {
        rememberAttribute(menu, "hidden", oldAttributes, restorers);
        setHidden(menu, true);
      }
    }
    if (dom.descriptionWrapper) {
      rememberAttribute(
        dom.descriptionWrapper,
        "hidden",
        oldAttributes,
        restorers
      );
      setHidden(dom.descriptionWrapper, true);
    }
  }

  for (const element of [dialog, leave].filter((item): item is HTMLElement =>
    Boolean(item)
  )) {
    for (const name of ["hidden", "aria-hidden", "aria-modal"])
      rememberAttribute(element, name, oldAttributes, restorers);
  }
  setAttribute(dialog, "aria-hidden", "true");
  setAttribute(dialog, "aria-modal", "true");
  if (leave) setHidden(leave, true);

  let activeParty: CheckoutEditParty | null = null;
  let activeMenu: { party: CheckoutEditParty; kind: SelectKind } | null = null;
  let leaveOpen = false;
  let leaveReturnFocus: HTMLElement | null = null;
  let currentOpener: HTMLElement | null = null;
  let bodyOverflow: string | null = null;
  let calendarCleanup: () => void = () => {};
  let cleaned = false;

  const body = document.body as
    | (HTMLElement & { style?: CSSStyleDeclaration })
    | null;

  const lockBody = (): void => {
    if (!body?.style || bodyOverflow !== null) return;
    bodyOverflow = body.style.overflow;
    body.style.overflow = "hidden";
  };

  const restoreBody = (): void => {
    if (body?.style && bodyOverflow !== null)
      body.style.overflow = bodyOverflow;
    bodyOverflow = null;
  };

  const partyForTarget = (target: HTMLElement): PartyDom | null => {
    for (const party of ["policyholder", "beneficiary"] as const) {
      if (forms[party].content?.contains(target)) return forms[party];
    }
    return null;
  };

  const errorElements = (field: CheckoutEditErrorKey): HTMLElement[] =>
    activeParty
      ? Array.from(
          forms[activeParty].content?.querySelectorAll<HTMLElement>(
            `[data-local-checkout-edit-error="${field}"]`
          ) ?? []
        )
      : [];

  const controlFor = (
    dom: PartyDom,
    field: CheckoutEditErrorKey
  ): HTMLElement | null => {
    if (field === "gender") return dom.genders[0] ?? null;
    if (isSelectKind(field)) return dom.selects[field] ?? null;
    return dom.fields[field] ?? null;
  };

  const wrapperFor = (control: HTMLElement | null): HTMLElement | null =>
    control?.closest<HTMLElement>(
      ".ds-base-input__wrapper, .ds-base-radio-button, [data-local-checkout-edit-wrapper]"
    ) ?? null;

  const setError = (field: CheckoutEditErrorKey, invalid: boolean): void => {
    if (!activeParty) return;
    const dom = forms[activeParty];
    const control = controlFor(dom, field);
    if (control) {
      rememberAttribute(control, "aria-invalid", oldAttributes, restorers);
      if (invalid) control.setAttribute("aria-invalid", "true");
      else control.removeAttribute("aria-invalid");
      const wrapper = wrapperFor(control);
      if (wrapper) {
        rememberAttribute(wrapper, "class", oldAttributes, restorers);
        if (invalid) addClass(wrapper, "ds-base-input__wrapper--error");
        else removeClass(wrapper, "ds-base-input__wrapper--error");
      }
    }
    if (field === "gender") {
      dom.genders.forEach(gender => {
        const card = gender.closest<HTMLElement>(".ds-base-radio-button");
        if (!card) return;
        rememberAttribute(card, "class", oldAttributes, restorers);
        if (invalid) addClass(card, "ds-base-radio-button--error");
        else removeClass(card, "ds-base-radio-button--error");
      });
    }
    const value = fieldValue(dom, field);
    for (const error of errorElements(field)) {
      rememberAttribute(error, "hidden", oldAttributes, restorers);
      if (invalid) {
        error.textContent = sourceErrorMessage(context.locale, field, value);
        error.removeAttribute("hidden");
      } else {
        error.textContent = "";
        error.setAttribute("hidden", "");
      }
    }
  };

  const clearErrors = (): void => {
    allFields.forEach(field => setError(field, false));
  };

  const fieldValue = (dom: PartyDom, field: CheckoutEditField): string => {
    if (field === "gender")
      return dom.genders.find(gender => gender.checked)?.value ?? "";
    if (isSelectKind(field)) return selectedText(dom, field);
    if (field === "dob") return dom.rawDob;
    return valueOf(dom.fields[field]);
  };

  const selectedFlags = (
    dom: PartyDom
  ): Partial<Record<CheckoutEditField, boolean>> => {
    const result: Partial<Record<CheckoutEditField, boolean>> = {};
    for (const kind of selectKinds) result[kind] = selectWasChosen(dom, kind);
    return result;
  };

  const valuesForValidation = (dom: PartyDom): CheckoutEditValidationValues => {
    const values = emptyValues();
    for (const field of partyFields(dom.party))
      values[field] = fieldValue(dom, field);
    return { ...values, selected: selectedFlags(dom) };
  };

  const invalidFields = (dom: PartyDom): CheckoutEditErrorKey[] =>
    validateLifeClassicCheckOutEdit(
      dom.party,
      valuesForValidation(dom),
      context.locale,
      policyBounds().min
    );

  const allMenus = (): Array<{
    dom: PartyDom;
    kind: SelectKind;
    menu: HTMLElement;
  }> => {
    const result: Array<{
      dom: PartyDom;
      kind: SelectKind;
      menu: HTMLElement;
    }> = [];
    for (const party of ["policyholder", "beneficiary"] as const) {
      const dom = forms[party];
      for (const kind of selectKinds) {
        const menu = dom.menus[kind];
        if (menu) result.push({ dom, kind, menu });
      }
    }
    return result;
  };

  const closeMenus = (): void => {
    for (const { dom, kind, menu } of allMenus()) {
      setHidden(menu, true);
      const opener = dom.selects[kind];
      if (opener) setAriaExpanded(opener, false, oldAttributes, restorers);
      const search = dom.searches[kind];
      if (search) search.value = "";
      for (const option of dom.options[kind] ?? []) {
        setHidden(option, false);
      }
    }
    activeMenu = null;
  };

  const visibleOptions = (dom: PartyDom, kind: SelectKind): HTMLElement[] =>
    (dom.options[kind] ?? []).filter(
      option => !option.hidden && isVisible(option)
    );

  const filterOptions = (dom: PartyDom, kind: SelectKind): void => {
    const query = (dom.searches[kind]?.value ?? "")
      .slice(0, 60)
      .trim()
      .toLocaleLowerCase(context.locale);
    const search = dom.searches[kind];
    if (search && search.value.length > 60)
      search.value = search.value.slice(0, 60);
    for (const option of dom.options[kind] ?? []) {
      const text = (
        option.getAttribute("data-search-text") ?? ""
      ).toLocaleLowerCase(context.locale);
      setHidden(option, !text.includes(query));
    }
  };

  const anchorMenu = (dom: PartyDom, kind: SelectKind): void => {
    const menu = dom.menus[kind];
    const opener = dom.selects[kind];
    if (!menu || !opener || typeof opener.getBoundingClientRect !== "function")
      return;
    const openerRect = opener.getBoundingClientRect();
    const dialogRect =
      typeof dialog.getBoundingClientRect === "function"
        ? dialog.getBoundingClientRect()
        : {
            top: 0,
            right: window.innerWidth,
            bottom: window.innerHeight,
            left: 0,
            width: window.innerWidth,
          };
    const viewportWidth =
      document.defaultView?.innerWidth ||
      document.documentElement?.clientWidth ||
      1024;
    const viewportHeight =
      document.defaultView?.innerHeight ||
      document.documentElement?.clientHeight ||
      800;
    const footerTop =
      footer && typeof footer.getBoundingClientRect === "function"
        ? footer.getBoundingClientRect().top
        : viewportHeight - 8;
    const boundaryTop = Math.max(8, dialogRect.top + 8);
    const boundaryBottom = Math.min(
      viewportHeight - 8,
      footerTop - 8,
      dialogRect.bottom - 8
    );
    const width = Math.max(
      160,
      Math.min(openerRect.width || 240, viewportWidth - 16)
    );
    const below = Math.max(0, boundaryBottom - openerRect.bottom - 8);
    const above = Math.max(0, openerRect.top - boundaryTop - 8);
    const showAbove = below < 180 && above > below;
    const available = Math.max(120, showAbove ? above : below);
    const maxHeight = Math.min(360, available);
    let top = showAbove
      ? openerRect.top - maxHeight - 8
      : openerRect.bottom + 8;
    top = Math.max(boundaryTop, Math.min(top, boundaryBottom - maxHeight));
    let left = openerRect.left;
    const rightLimit = Math.max(
      dialogRect.left + 8,
      dialogRect.right - width - 8
    );
    left = Math.max(dialogRect.left + 8, Math.min(left, rightLimit));
    const values = {
      top: `${Math.round(top)}px`,
      left: `${Math.round(left)}px`,
      width: `${Math.round(width)}px`,
      maxHeight: `${Math.round(maxHeight)}px`,
    };
    menu.style.setProperty("--local-checkout-edit-menu-top", values.top);
    menu.style.setProperty("--local-checkout-edit-menu-left", values.left);
    menu.style.setProperty("--local-checkout-edit-menu-width", values.width);
    menu.style.setProperty(
      "--local-checkout-edit-menu-max-height",
      values.maxHeight
    );
    menu.style.top = values.top;
    menu.style.left = values.left;
    menu.style.width = values.width;
    menu.style.maxHeight = values.maxHeight;
  };

  const openMenu = (dom: PartyDom, kind: SelectKind): void => {
    const menu = dom.menus[kind];
    const opener = dom.selects[kind];
    if (!menu || !opener) return;
    closeMenus();
    setHidden(menu, false);
    setAriaExpanded(opener, true, oldAttributes, restorers);
    activeMenu = { party: dom.party, kind };
    filterOptions(dom, kind);
    anchorMenu(dom, kind);
    const search = dom.searches[kind];
    const list = menu.querySelector<HTMLElement>(".checkout-edit__options");
    if (search)
      search.readOnly =
        (document.defaultView?.innerWidth ?? 1024) <= 767 &&
        Boolean(list && list.scrollHeight <= list.clientHeight);
    dom.searches[kind]?.focus?.({ preventScroll: true });
  };

  const renderDescription = (dom: PartyDom): void => {
    if (!dom.descriptionWrapper) return;
    const shown =
      dom.party === "policyholder" &&
      rawSelectValue(dom, "sourceOfFund") === "06";
    setHidden(dom.descriptionWrapper, !shown);
    if (!shown && dom.fields.sourceDescription)
      dom.fields.sourceDescription.value = "";
  };

  const restoreSelect = (
    dom: PartyDom,
    kind: SelectKind,
    value: string | undefined
  ): void => {
    const opener = dom.selects[kind];
    if (!opener) return;
    setAttribute(opener, "data-selected-value", null);
    for (const option of dom.options[kind] ?? [])
      setAriaSelected(option, false, oldAttributes, restorers);
    const wanted = value ?? "";
    const option =
      (dom.options[kind] ?? []).find(
        item =>
          (item.getAttribute("data-label") ?? item.textContent ?? "") === wanted
      ) ??
      (dom.options[kind] ?? []).find(
        item => (item.getAttribute("data-value") ?? "") === wanted
      );
    if (option) {
      const raw = option.getAttribute("data-value");
      if (raw !== null) setAttribute(opener, "data-selected-value", raw);
      setFieldLabel(
        dom,
        kind,
        option.getAttribute("data-label") ?? option.textContent ?? ""
      );
      setAriaSelected(option, true, oldAttributes, restorers);
    } else {
      setFieldLabel(
        dom,
        kind,
        wanted || opener.getAttribute("data-placeholder") || ""
      );
    }
  };

  const restoreGender = (dom: PartyDom, value: string | undefined): void => {
    dom.genders.forEach(gender => {
      gender.checked = gender.value === value;
      const card = gender.closest<HTMLElement>(".ds-base-radio-button");
      if (card) {
        rememberAttribute(card, "class", oldAttributes, restorers);
        rememberAttribute(card, "aria-checked", oldAttributes, restorers);
        card.setAttribute("aria-checked", String(gender.checked));
        if (gender.checked) addClass(card, "ds-base-radio-button--checked");
        else removeClass(card, "ds-base-radio-button--checked");
      }
    });
  };

  const syncPhoneGhosts = (dom: PartyDom): void => {
    const phone = dom.fields.phone;
    if (!phone || !dom.phoneGhosts.length) return;
    const digits = qatarPhoneDigits(phone.value).length;
    for (const ghost of dom.phoneGhosts) {
      const index = Number(
        ghost.getAttribute("data-index") ??
          ghost.getAttribute("data-local-checkout-edit-phone-ghost")
      );
      const hide = Number.isFinite(index) ? index < digits : digits > 0;
      setHidden(ghost, hide);
    }
  };

  const restoreParty = (
    dom: PartyDom,
    values: Partial<CheckoutEditValues>
  ): void => {
    dom.rawDob = values.dob ?? "";
    dom.policyDate = null;
    restoreGender(dom, values.gender);
    for (const field of partyFields(dom.party)) {
      const input = dom.fields[field];
      if (!input || field === "gender" || isSelectKind(field)) continue;
      if (field === "dob") {
        input.value = formatLongDate(context.locale, dom.rawDob);
        continue;
      }
      if (field === "policyStartDate") continue;
      const value = values[field] ?? "";
      if (field === "qid") input.value = maskLifeClassicBeneficiaryQid(value);
      else if (field === "phone") input.value = value ? formatPhone(value) : "";
      else if (field === "email")
        input.value = filterLifeClassicBeneficiaryEmail(value);
      else if (field === "fullName")
        input.value = filterLifeClassicBeneficiaryFullName(value);
      else if (field === "employer")
        input.value = filterLifeClassicWorkText(value, 50);
      else if (field === "workAddress")
        input.value = filterLifeClassicWorkText(value, 190);
      else if (field === "sourceDescription")
        input.value = filterLifeClassicWorkText(value, 50);
      else input.value = value;
    }
    for (const kind of selectKinds) {
      if (partyFields(dom.party).includes(kind))
        restoreSelect(dom, kind, values[kind]);
    }
    syncPhoneGhosts(dom);
    renderDescription(dom);
    if (dom.fields.policyStartDate) {
      const bounds = policyBounds();
      const parsed = parsePersonalPolicyDate(
        values.policyStartDate ?? "",
        context.locale,
        bounds.min,
        bounds.max
      );
      dom.policyDate = parsed ?? new Date(bounds.min);
      dom.fields.policyStartDate.value = personalPolicyDateLabel(
        dom.policyDate,
        context.locale
      );
      if (dom.validity)
        dom.validity.textContent = personalPolicyValidityLabel(
          dom.policyDate,
          context.locale
        );
    }
  };

  const clearParty = (dom: PartyDom): void => {
    dom.rawDob = "";
    dom.policyDate = null;
    dom.genders.forEach(gender => {
      gender.checked = false;
      gender.removeAttribute("aria-invalid");
      const card = gender.closest<HTMLElement>(".ds-base-radio-button");
      if (card) {
        removeClass(card, "ds-base-radio-button--checked");
        removeClass(card, "ds-base-radio-button--error");
        card.removeAttribute("aria-checked");
      }
    });
    for (const input of Object.values(dom.fields)) {
      if (!input || input.dataset.localCheckoutEditField === "gender") continue;
      input.value = "";
      input.removeAttribute("aria-invalid");
    }
    for (const kind of selectKinds) {
      const opener = dom.selects[kind];
      if (opener) {
        opener.removeAttribute("data-selected-value");
        opener.removeAttribute("aria-invalid");
        setAriaExpanded(opener, false, oldAttributes, restorers);
      }
      setFieldLabel(dom, kind, "");
      for (const option of dom.options[kind] ?? []) {
        setAriaSelected(option, false, oldAttributes, restorers);
        setHidden(option, false);
      }
      const search = dom.searches[kind];
      if (search) search.value = "";
      const menu = dom.menus[kind];
      if (menu) setHidden(menu, true);
    }
    if (dom.descriptionWrapper) setHidden(dom.descriptionWrapper, true);
    if (dom.validity) dom.validity.textContent = "";
    syncPhoneGhosts(dom);
  };

  const currentValues = (dom: PartyDom): CheckoutEditValues => {
    const values = emptyValues();
    for (const field of partyFields(dom.party)) {
      if (field === "dob") values[field] = dom.rawDob;
      else if (field === "policyStartDate")
        values[field] = dom.policyDate
          ? formatLifeClassicBirth(dom.policyDate)
          : "";
      else values[field] = fieldValue(dom, field);
    }
    if (dom.fields.qid)
      values.qid = maskLifeClassicBeneficiaryQid(dom.fields.qid.value);
    if (dom.fields.phone) values.phone = formatPhone(dom.fields.phone.value);
    if (dom.fields.email)
      values.email = filterLifeClassicBeneficiaryEmail(dom.fields.email.value);
    return values;
  };

  const focusFirstInvalid = (
    dom: PartyDom,
    invalid: CheckoutEditErrorKey[]
  ): void => {
    for (const field of invalid) {
      const control = controlFor(dom, field);
      if (control && isVisible(control)) {
        control.focus?.({ preventScroll: true });
        return;
      }
    }
  };

  const validate = (dom: PartyDom): boolean => {
    const invalid = invalidFields(dom);
    clearErrors();
    invalid.forEach(field => setError(field, true));
    if (invalid.length) focusFirstInvalid(dom, invalid);
    return invalid.length === 0;
  };

  const installCalendar = (dom: PartyDom): void => {
    const input = dom.fields.policyStartDate;
    if (
      !input ||
      typeof window === "undefined" ||
      typeof document === "undefined"
    )
      return;
    const bounds = policyBounds();
    calendarCleanup = installLifeClassicDatepicker(dialog, input, {
      locale: context.locale,
      scopeSelector: "[data-local-checkout-edit-dialog]",
      bounds,
      defaultDate: dom.policyDate ?? bounds.min,
      relativeToDate: bounds.min,
      parse: value =>
        parsePersonalPolicyDate(value, context.locale, bounds.min, bounds.max),
      format: value => personalPolicyDateLabel(value, context.locale),
      calendarLabel:
        context.locale === "ar"
          ? "اختيار تاريخ بداية التأمين"
          : "Policy start date picker",
      footerText: () =>
        dom.policyDate
          ? personalPolicyValidityLabel(dom.policyDate, context.locale)
          : personalPolicyValidityLabel(bounds.min, context.locale),
      viewportBottom: () => {
        if (!footer || typeof footer.getClientRects !== "function")
          return undefined;
        if (!footer.getClientRects().length) return undefined;
        return footer.getBoundingClientRect().top;
      },
    });
  };

  const requestLeave = (): void => {
    if (!activeParty || !leave || leaveOpen) return;
    leaveReturnFocus = document.activeElement as HTMLElement | null;
    leaveOpen = true;
    setHidden(leave, false);
    setAttribute(leave, "aria-hidden", "false");
    (keep ?? leaveClose)?.focus?.({ preventScroll: true });
  };

  const closeLeave = (): void => {
    if (!leave) return;
    leaveOpen = false;
    setHidden(leave, true);
    setAttribute(leave, "aria-hidden", "true");
    leaveReturnFocus?.focus?.({ preventScroll: true });
    leaveReturnFocus = null;
  };

  const clearDraft = (): void => {
    closeMenus();
    calendarCleanup();
    calendarCleanup = () => {};
    for (const dom of Object.values(forms)) clearParty(dom);
    clearErrors();
  };

  const forceClose = (returnFocus = true): void => {
    if (!activeParty && dialog.hidden) return;
    closeLeave();
    clearDraft();
    for (const dom of Object.values(forms))
      if (dom.content) setHidden(dom.content, true);
    setHidden(dialog, true);
    setAttribute(dialog, "aria-hidden", "true");
    restoreBody();
    const opener = currentOpener;
    activeParty = null;
    currentOpener = null;
    if (returnFocus) opener?.focus?.({ preventScroll: true });
  };

  const open = (party: CheckoutEditParty, opener: HTMLElement): void => {
    if (cleaned) return;
    if (activeParty) forceClose(false);
    activeParty = party;
    currentOpener = opener;
    closeLeave();
    clearDraft();
    const dom = forms[party];
    restoreParty(dom, context.getValues(party));
    for (const item of Object.values(forms)) {
      if (item.content) setHidden(item.content, item.party !== party);
    }
    if (title) {
      title.textContent = CHECKOUT_EDIT_COPY[context.locale][party];
    }
    setHidden(dialog, false);
    setAttribute(dialog, "aria-hidden", "false");
    lockBody();
    installCalendar(dom);
    clearErrors();
    context.onOpen?.();
    const first = focusableWithin(dialog)[0] ?? closeButton;
    first?.focus?.({ preventScroll: true });
  };

  const saveDraft = (): void => {
    if (!activeParty || leaveOpen) return;
    const dom = forms[activeParty];
    if (!validate(dom)) return;
    const values = currentValues(dom);
    context.onSave(activeParty, values);
    forceClose();
  };

  const click = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !dialog.contains(target)) return;
    if (leaveOpen) {
      if (target.closest("[data-local-checkout-edit-keep]") === keep) {
        stop(event);
        closeLeave();
      } else if (
        target.closest("[data-local-checkout-edit-discard]") === discard
      ) {
        stop(event);
        forceClose();
      } else if (
        target.closest("[data-local-checkout-edit-leave-close]") &&
        leave?.contains(target)
      ) {
        stop(event);
        closeLeave();
      }
      return;
    }
    const menuClose = target.closest("[data-local-checkout-edit-menu-close]");
    if (
      activeMenu &&
      (menuClose || target === forms[activeMenu.party].menus[activeMenu.kind])
    ) {
      const opener = forms[activeMenu.party].selects[activeMenu.kind];
      stop(event);
      closeMenus();
      opener?.focus({ preventScroll: true });
      return;
    }
    const option = target.closest<HTMLElement>(
      "[data-local-checkout-edit-option]"
    );
    const dom = activeParty ? forms[activeParty] : null;
    if (option && dom?.content?.contains(option)) {
      const kind =
        option.getAttribute("data-local-checkout-edit-option") ?? undefined;
      if (!isSelectKind(kind)) return;
      stop(event);
      const opener = dom.selects[kind];
      if (!opener || !option.hasAttribute("data-value")) return;
      setFieldLabel(
        dom,
        kind,
        option.getAttribute("data-label") ?? option.textContent ?? ""
      );
      opener.setAttribute(
        "data-selected-value",
        option.getAttribute("data-value") ?? ""
      );
      for (const item of dom.options[kind] ?? [])
        setAriaSelected(item, item === option, oldAttributes, restorers);
      closeMenus();
      opener.focus?.({ preventScroll: true });
      if (kind === "sourceOfFund") renderDescription(dom);
      setError(kind, false);
      return;
    }
    const select = target.closest<HTMLElement>(
      "[data-local-checkout-edit-select]"
    );
    if (select && dom?.content?.contains(select)) {
      const kind =
        select.getAttribute("data-local-checkout-edit-select") ?? undefined;
      if (!isSelectKind(kind)) return;
      stop(event);
      if (activeMenu?.party === activeParty && activeMenu.kind === kind)
        closeMenus();
      else openMenu(dom, kind);
      return;
    }
    if (
      target === save ||
      target.closest("[data-local-checkout-edit-save]") === save
    ) {
      stop(event);
      saveDraft();
      return;
    }
    if (
      target === closeButton ||
      target.closest("[data-local-checkout-edit-close]") === closeButton ||
      target === backdrop ||
      target.closest("[data-local-checkout-edit-backdrop]") === backdrop
    ) {
      stop(event);
      requestLeave();
      return;
    }
    if (!target.closest("[data-local-checkout-edit-menu]")) closeMenus();
  };

  const input = (event: Event): void => {
    if ((event as InputEvent).isComposing) return;
    const target = asElement(event.target);
    if (
      !target ||
      !activeParty ||
      !forms[activeParty].content?.contains(target)
    )
      return;
    const dom = forms[activeParty];
    const search = Object.values(dom.searches).find(item => item === target);
    if (search) {
      const kind = search.dataset.localCheckoutEditSearch;
      if (isSelectKind(kind)) filterOptions(dom, kind);
      return;
    }
    const field = Object.entries(dom.fields).find(
      ([, item]) => item === target
    )?.[0] as CheckoutEditField | undefined;
    if (!field || field === "dob") return;
    const element = dom.fields[field];
    if (!element) return;
    if (field === "fullName")
      normalizeInput(element, filterLifeClassicBeneficiaryFullName);
    else if (field === "qid")
      normalizeInput(element, maskLifeClassicBeneficiaryQid);
    else if (field === "employer")
      normalizeInput(element, value => filterLifeClassicWorkText(value, 50));
    else if (field === "workAddress")
      normalizeInput(element, value => filterLifeClassicWorkText(value, 190));
    else if (field === "sourceDescription")
      normalizeInput(element, value => filterLifeClassicWorkText(value, 50));
    else if (field === "email")
      normalizeInput(element, filterLifeClassicBeneficiaryEmail);
    else if (field === "phone") {
      const start =
        (element as LocalElement).selectionStart ?? element.value.length;
      const end = (element as LocalElement).selectionEnd ?? start;
      const edit = formatLifeClassicPhoneEdit(element.value, start, end);
      element.value = edit.value;
      setCursor(element, edit.start, edit.end);
    }
    syncPhoneGhosts(dom);
    if (field === "policyStartDate") {
      const bounds = policyBounds();
      let parsed = parsePersonalPolicyDate(
        element.value,
        context.locale,
        bounds.min,
        bounds.max
      );
      if (!parsed) {
        const edit = formatLifeClassicBirthEdit(
          normalizeDigits(element.value),
          element.selectionStart ?? element.value.length,
          element.selectionEnd ?? element.value.length
        );
        element.value = edit.value;
        setCursor(element, edit.start, edit.end);
        parsed = parsePersonalPolicyDate(
          element.value,
          context.locale,
          bounds.min,
          bounds.max
        );
      }
      dom.policyDate = parsed;
      if (parsed) {
        if (dom.validity)
          dom.validity.textContent = personalPolicyValidityLabel(
            parsed,
            context.locale
          );
      } else if (dom.validity) dom.validity.textContent = "";
    }
    const nowInvalid = invalidFields(dom).includes(field);
    if (!nowInvalid) setError(field, false);
  };

  const compositionEnd = (event: CompositionEvent): void => input(event);

  const beforeInput = (event: InputEvent): void => {
    if (!activeParty) return;
    const phone = forms[activeParty].fields.phone;
    if (!phone || event.target !== phone) return;
    const start = (phone as LocalElement).selectionStart ?? 0;
    const end = (phone as LocalElement).selectionEnd ?? start;
    if (
      (event.inputType === "deleteContentBackward" ||
        event.inputType === "deleteContentForward") &&
      start <= 5 &&
      end <= 5
    )
      event.preventDefault();
  };

  const paste = (event: ClipboardEvent): void => {
    if (!activeParty) return;
    const phone = forms[activeParty].fields.phone;
    if (!phone || event.target !== phone) return;
    const digits = lifeClassicPhonePasteDigits(
      event.clipboardData?.getData("text") ?? ""
    );
    if (!digits) return;
    event.preventDefault();
    const current = qatarPhoneDigits(phone.value);
    const start = (phone as LocalElement).selectionStart ?? phone.value.length;
    const end = (phone as LocalElement).selectionEnd ?? start;
    const localStart = phone.value
      .slice(5, Math.max(5, start))
      .replace(/\D/g, "").length;
    const localEnd = phone.value
      .slice(5, Math.max(5, end))
      .replace(/\D/g, "").length;
    const next =
      `${current.slice(0, localStart)}${digits}${current.slice(localEnd)}`.slice(
        0,
        8
      );
    phone.value = formatQatarPhone(next);
    const localCursor = Math.min(8, localStart + digits.length);
    const cursor = Math.min(
      phone.value.length,
      5 + localCursor + (localCursor > 4 ? 1 : 0)
    );
    setCursor(phone, cursor, cursor);
    syncPhoneGhosts(forms[activeParty]);
  };

  const change = (event: Event): void => {
    const target = asElement(event.target);
    if (
      !target ||
      !activeParty ||
      !forms[activeParty].content?.contains(target)
    )
      return;
    const dom = forms[activeParty];
    if (dom.genders.includes(target as HTMLInputElement)) {
      restoreGender(dom, (target as HTMLInputElement).value);
      setError("gender", false);
      return;
    }
    if (target === dom.fields.policyStartDate) {
      const bounds = policyBounds();
      const parsed = parsePersonalPolicyDate(
        valueOf(target),
        context.locale,
        bounds.min,
        bounds.max
      );
      dom.policyDate = parsed;
      if (parsed) {
        (target as HTMLInputElement).value = personalPolicyDateLabel(
          parsed,
          context.locale
        );
        if (dom.validity)
          dom.validity.textContent = personalPolicyValidityLabel(
            parsed,
            context.locale
          );
        setError("policyStartDate", false);
      }
    }
    const field = Object.entries(dom.fields).find(
      ([, item]) => item === target
    )?.[0] as CheckoutEditField | undefined;
    if (field && !invalidFields(dom).includes(field)) setError(field, false);
  };

  const focusIn = (event: FocusEvent): void => {
    if (!activeParty) return;
    const dom = forms[activeParty];
    if (event.target === dom.fields.policyStartDate && dom.policyDate)
      dom.fields.policyStartDate.value = formatLifeClassicBirth(dom.policyDate);
  };
  const focusOut = (event: FocusEvent): void => {
    if (!activeParty) return;
    const dom = forms[activeParty];
    if (
      event.target !== dom.fields.policyStartDate ||
      !dom.fields.policyStartDate
    )
      return;
    const bounds = policyBounds();
    dom.policyDate = parsePersonalPolicyDate(
      dom.fields.policyStartDate.value,
      context.locale,
      bounds.min,
      bounds.max
    );
    if (dom.policyDate)
      dom.fields.policyStartDate.value = personalPolicyDateLabel(
        dom.policyDate,
        context.locale
      );
  };
  const keydown = (event: KeyboardEvent): void => {
    if (!activeParty) return;
    const target = asElement(event.target);
    if (!target || !dialog.contains(target)) return;
    if (leaveOpen) {
      if (event.key === "Escape") {
        stop(event);
        closeLeave();
        return;
      }
      if (event.key === "Tab") {
        const focusables = leave ? focusableWithin(leave) : [];
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          stop(event);
          last.focus({ preventScroll: true });
        } else if (!event.shiftKey && document.activeElement === last) {
          stop(event);
          first.focus({ preventScroll: true });
        }
      }
      return;
    }
    if (activeMenu) {
      const dom = forms[activeMenu.party];
      const options = visibleOptions(dom, activeMenu.kind);
      const inMenu = Boolean(target.closest(menuSelector(activeMenu.kind)));
      const inSearch = dom.searches[activeMenu.kind] === target;
      if (
        ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key) &&
        (inMenu || inSearch)
      ) {
        if (!options.length) return;
        const current = options.indexOf(document.activeElement as HTMLElement);
        const next =
          event.key === "Home"
            ? 0
            : event.key === "End"
              ? options.length - 1
              : event.key === "ArrowDown"
                ? Math.min(options.length - 1, current < 0 ? 0 : current + 1)
                : Math.max(0, current < 0 ? options.length - 1 : current - 1);
        stop(event);
        options[next]?.focus({ preventScroll: true });
        return;
      }
      if (event.key === "Escape") {
        stop(event);
        const opener = dom.selects[activeMenu.kind];
        closeMenus();
        opener?.focus({ preventScroll: true });
        return;
      }
      if (event.key === "Tab") {
        const menu = dom.menus[activeMenu.kind];
        if ((document.defaultView?.innerWidth ?? 1024) <= 767 && menu) {
          const focusables = focusableWithin(menu);
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (
            event.shiftKey &&
            (document.activeElement === first ||
              !menu.contains(document.activeElement))
          ) {
            stop(event);
            last?.focus({ preventScroll: true });
          } else if (
            !event.shiftKey &&
            (document.activeElement === last ||
              !menu.contains(document.activeElement))
          ) {
            stop(event);
            first?.focus({ preventScroll: true });
          }
          return;
        }
        closeMenus();
      }
    }
    if (event.key === "Escape") {
      // The shared datepicker closes first at document capture and prevents
      // default. Do not open Leave confirmation on that same Escape.
      if (event.defaultPrevented) {
        stop(event);
        return;
      }
      stop(event);
      requestLeave();
      return;
    }
    if (event.key === "Tab") {
      const focusables = focusableWithin(dialog).filter(
        item => !leave?.contains(item)
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !dialog.contains(document.activeElement))
      ) {
        stop(event);
        last.focus({ preventScroll: true });
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !dialog.contains(document.activeElement))
      ) {
        stop(event);
        first.focus({ preventScroll: true });
      }
    }
  };

  const documentClick = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !root.contains(target)) closeMenus();
  };

  root.addEventListener("click", click, true);
  root.addEventListener("input", input, true);
  root.addEventListener("change", change, true);
  root.addEventListener("compositionend", compositionEnd, true);
  root.addEventListener("beforeinput", beforeInput, true);
  root.addEventListener("paste", paste, true);
  root.addEventListener("keydown", keydown, true);
  root.addEventListener("focusin", focusIn, true);
  root.addEventListener("focusout", focusOut, true);
  document.addEventListener("click", documentClick, true);

  const cleanup = (): void => {
    if (cleaned) return;
    cleaned = true;
    forceClose(false);
    root.removeEventListener("click", click, true);
    root.removeEventListener("input", input, true);
    root.removeEventListener("change", change, true);
    root.removeEventListener("compositionend", compositionEnd, true);
    root.removeEventListener("beforeinput", beforeInput, true);
    root.removeEventListener("paste", paste, true);
    root.removeEventListener("keydown", keydown, true);
    root.removeEventListener("focusin", focusIn, true);
    root.removeEventListener("focusout", focusOut, true);
    document.removeEventListener("click", documentClick, true);
    for (const input of allPartyInputs) {
      if (input.getAttribute("type") !== "radio") input.value = "";
      input.checked = false;
    }
    for (const search of allSearches) search.value = "";
    for (const select of allSelects)
      select.removeAttribute("data-selected-value");
    for (const option of allOptions) option.removeAttribute("aria-selected");
    restoreBody();
    for (let index = restorers.length - 1; index >= 0; index--)
      restorers[index]();
    installed.delete(root);
  };

  installed.set(root, cleanup);
  return { open, close: () => forceClose(), cleanup };
}
