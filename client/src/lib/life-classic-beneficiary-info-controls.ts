import type { LifeClassicFlowPlansContext } from "./life-classic-flow-plans-controls";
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
  isLifeClassicBeneficiaryInfoRoute,
  lifeClassicCheckOutPreviewPath,
  lifeClassicKycInfoPreviewPath,
} from "./life-classic-reference-flow";
import {
  clearLifeClassicCheckOutPreview,
  stageLifeClassicCheckOutPreview,
} from "./life-classic-check-out-preview";

export { isLifeClassicBeneficiaryInfoRoute } from "./life-classic-reference-flow";

const installed = new WeakMap<HTMLElement, () => void>();
const selector = 'main[data-product-id="life-classic-flow-beneficiary-info"]';
const menuKinds = ["relation", "countryOfResidence", "nationality"] as const;
const fieldKinds = ["fullName", "dob", "qid", "phone", "email"] as const;
const coverKeys = [
  "sudden",
  "repatriation",
  "disability",
  "natural",
  "transport",
] as const;
const phonePrefix = "+974 ";
export const LIFE_CLASSIC_BENEFICIARY_DEFAULT_YEAR = 1991;
export const LIFE_CLASSIC_BENEFICIARY_PHONE_MAX_LENGTH = "+974 0000 0000"
  .length;
const fullNameMaxLength = 200;
const qidLength = 11;
const dropdownSearchMaxLength = 60;

type MenuKind = (typeof menuKinds)[number];
type FieldKind = (typeof fieldKinds)[number];
type CoverKey = (typeof coverKeys)[number];
export type LifeClassicBeneficiaryErrorKey =
  | "gender"
  | "relation"
  | FieldKind
  | "countryOfResidence"
  | "nationality";

type LocalElement = HTMLElement & {
  disabled?: boolean;
  readOnly?: boolean;
  maxLength?: number;
  value?: string;
};

export interface LifeClassicBeneficiaryValidationInput {
  gender?: string | number | null;
  relation?: string | null;
  relationSelected?: boolean;
  fullName?: string | null;
  dob?: string | null;
  qid?: string | null;
  countryOfResidence?: string | null;
  countryOfResidenceSelected?: boolean;
  nationality?: string | null;
  nationalitySelected?: boolean;
  phone?: string | null;
  email?: string | null;
}

function normalizeDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));
}

/** Source InputQC digit mask: no identity lookup or civil-ID checksum is performed. */
export function maskLifeClassicBeneficiaryQid(value: string): string {
  return normalizeDigits(value).replace(/\D/g, "").slice(0, qidLength);
}

export const filterLifeClassicBeneficiaryQid = maskLifeClassicBeneficiaryQid;

/** Source shared full-name mask: letters plus the source's spacing/punctuation symbols. */
export function filterLifeClassicBeneficiaryFullName(value: string): string {
  let filtered = "";
  for (const character of Array.from(value)) {
    if (/^[\p{L} .\-\u0060]$/u.test(character)) filtered += character;
    if (Array.from(filtered).length >= fullNameMaxLength) break;
  }
  return filtered;
}

/** Source InputEmailQC post-process mask; no invented domain suggestions. */
export function filterLifeClassicBeneficiaryEmail(value: string): string {
  let masked = value.replace(/[^A-Za-z0-9_\-.@+]/g, "");
  if (masked.startsWith("@") || masked.startsWith("."))
    masked = masked.slice(1);
  const parts = masked.split("@");
  if (parts.length > 2) masked = `${parts[0]}@${parts.slice(1).join("")}`;
  return masked
    .replace(/\.{2,}/g, ".")
    .replace(/\.@/g, "@")
    .replace(/@\./g, "@");
}

export function lifeClassicBeneficiaryDobBounds(today = new Date()): {
  min: Date;
  max: Date;
} {
  const max = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const min = new Date(max.getFullYear() - 100, max.getMonth(), max.getDate());
  return { min, max };
}

export const beneficiaryDobBounds = lifeClassicBeneficiaryDobBounds;

export function parseLifeClassicBeneficiaryDob(value: string): Date | null {
  return parseLifeClassicBirth(value);
}

export function formatLifeClassicBeneficiaryDob(value: Date): string {
  return formatLifeClassicBirth(value);
}

/** Source dateAge boundary: the beneficiary's eighteenth birthday is inclusive. */
export function isLifeClassicBeneficiaryAdult(
  value: string,
  today = new Date()
): boolean {
  const dob = parseLifeClassicBeneficiaryDob(value);
  if (!dob) return false;
  const threshold = new Date(
    today.getFullYear() - 18,
    today.getMonth(),
    today.getDate()
  );
  return dob.getTime() <= threshold.getTime();
}

export function isValidLifeClassicBeneficiaryDob(
  value: string,
  today = new Date()
): boolean {
  const parsed = parseLifeClassicBeneficiaryDob(value);
  if (!parsed) return false;
  const { min, max } = lifeClassicBeneficiaryDobBounds(today);
  return parsed.getTime() >= min.getTime() && parsed.getTime() <= max.getTime();
}

export function isValidLifeClassicBeneficiaryPhone(value: string): boolean {
  let digits = normalizeDigits(value).replace(/\D/g, "");
  if (digits.startsWith("00974")) digits = digits.slice(5);
  else if (
    digits.startsWith("974") &&
    (value.trimStart().startsWith("+") || digits.length > 8)
  )
    digits = digits.slice(3);
  return digits.length >= 8 && /^[3567]/.test(digits);
}

export function isValidLifeClassicBeneficiaryEmail(value: string): boolean {
  const trimmed = value.trim();
  return /^(?!.*\.\.)[A-Za-z0-9](?:[A-Za-z0-9._%+-]{0,62}[A-Za-z0-9])?@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(
    trimmed
  );
}

export const isLifeClassicBeneficiaryEmail = isValidLifeClassicBeneficiaryEmail;

function validFullName(value: string | null | undefined): boolean {
  const trimmed = (value ?? "").trim();
  return (
    trimmed.length >= 2 &&
    trimmed.split(/\s+/).filter(Boolean).length >= 2 &&
    trimmed === filterLifeClassicBeneficiaryFullName(trimmed)
  );
}

function selectedValue(
  value: string | null | undefined,
  selected: boolean | undefined
): boolean {
  return selected ?? Boolean(value && value.trim());
}

/** DOM-independent source-shaped validation. Empty country codes are valid once selected. */
export function validateLifeClassicBeneficiaryInfo(
  input: LifeClassicBeneficiaryValidationInput
): LifeClassicBeneficiaryErrorKey[] {
  const errors: LifeClassicBeneficiaryErrorKey[] = [];
  if (
    input.gender !== "1" &&
    input.gender !== "2" &&
    input.gender !== 1 &&
    input.gender !== 2
  )
    errors.push("gender");
  if (!selectedValue(input.relation, input.relationSelected))
    errors.push("relation");
  if (!validFullName(input.fullName)) errors.push("fullName");
  if (!isValidLifeClassicBeneficiaryDob(input.dob ?? "")) errors.push("dob");
  if (
    maskLifeClassicBeneficiaryQid(input.qid ?? "").length !== qidLength ||
    !/^[23]/.test(maskLifeClassicBeneficiaryQid(input.qid ?? ""))
  )
    errors.push("qid");
  if (
    !selectedValue(input.countryOfResidence, input.countryOfResidenceSelected)
  )
    errors.push("countryOfResidence");
  if (!selectedValue(input.nationality, input.nationalitySelected))
    errors.push("nationality");
  if (!isValidLifeClassicBeneficiaryPhone(input.phone ?? ""))
    errors.push("phone");
  if (!isValidLifeClassicBeneficiaryEmail(input.email ?? ""))
    errors.push("email");
  return errors;
}

export const validateLifeClassicBeneficiary =
  validateLifeClassicBeneficiaryInfo;

const asElement = (target: EventTarget | null): HTMLElement | null => {
  if (!target || typeof (target as HTMLElement).closest !== "function")
    return null;
  return target as HTMLElement;
};

const isComposing = (event: Event): boolean =>
  Boolean((event as InputEvent).isComposing);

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

export function installLifeClassicBeneficiaryInfoControls(
  root: HTMLElement,
  context: LifeClassicFlowPlansContext
): () => void {
  installed.get(root)?.();
  if (!isLifeClassicBeneficiaryInfoRoute(context.route)) return () => {};

  const scope = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  if (!scope) return () => {};

  const restores: Array<() => void> = [];
  const remembered = new WeakMap<Element, Set<string>>();
  const rememberAttribute = (element: Element, name: string): void => {
    let names = remembered.get(element);
    if (!names) {
      names = new Set<string>();
      remembered.set(element, names);
    }
    if (names.has(name)) return;
    names.add(name);
    const old = element.getAttribute(name);
    restores.push(() => {
      if (old === null) element.removeAttribute(name);
      else element.setAttribute(name, old);
    });
  };
  const rememberProperty = (restore: () => void): void => {
    restores.push(restore);
  };
  const setHidden = (element: HTMLElement, hidden: boolean): void => {
    rememberAttribute(element, "hidden");
    element.hidden = hidden;
    if (hidden) element.setAttribute("hidden", "");
    else element.removeAttribute("hidden");
  };
  const setAriaExpanded = (element: HTMLElement, expanded: boolean): void => {
    rememberAttribute(element, "aria-expanded");
    element.setAttribute("aria-expanded", String(expanded));
  };
  const setAriaSelected = (element: HTMLElement, selected: boolean): void => {
    rememberAttribute(element, "aria-selected");
    element.setAttribute("aria-selected", String(selected));
  };

  const genders = Array.from(
    scope.querySelectorAll<HTMLInputElement>(
      'input[type="radio"][data-local-beneficiary-gender]'
    )
  );
  const fields = fieldKinds.reduce(
    (result, kind) => {
      result[kind] = scope.querySelector<HTMLInputElement>(
        `input[data-local-beneficiary-field="${kind}"]`
      );
      return result;
    },
    {} as Record<FieldKind, HTMLInputElement | null>
  );
  const selects = menuKinds.reduce(
    (result, kind) => {
      result[kind] = scope.querySelector<HTMLElement>(
        `[data-local-beneficiary-select="${kind}"]`
      );
      return result;
    },
    {} as Record<MenuKind, HTMLElement | null>
  );
  const menus = menuKinds.reduce(
    (result, kind) => {
      result[kind] = scope.querySelector<HTMLElement>(
        `[data-local-beneficiary-menu="${kind}"]`
      );
      return result;
    },
    {} as Record<MenuKind, HTMLElement | null>
  );
  const searches = menuKinds.reduce(
    (result, kind) => {
      result[kind] = scope.querySelector<HTMLInputElement>(
        `input[data-local-beneficiary-search="${kind}"]`
      );
      return result;
    },
    {} as Record<MenuKind, HTMLInputElement | null>
  );
  const optionsFor = (kind: MenuKind): HTMLElement[] =>
    Array.from(
      scope.querySelectorAll<HTMLElement>(
        `[data-local-beneficiary-option="${kind}"]`
      )
    );
  const allOptions = menuKinds.flatMap(optionsFor);
  const allSearches = menuKinds
    .map(kind => searches[kind])
    .filter((search): search is HTMLInputElement => Boolean(search));
  const textFields = fieldKinds
    .map(kind => fields[kind])
    .filter((field): field is HTMLInputElement => Boolean(field));
  const phoneGhosts = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-beneficiary-phone-ghost]")
  );
  const allPrivate = [
    ...genders,
    ...textFields,
    ...Object.values(selects).filter((select): select is HTMLElement =>
      Boolean(select)
    ),
    ...allSearches,
    ...allOptions,
  ];
  const editable = [...genders, ...textFields, ...allSearches];

  editable.forEach(element => {
    const control = element as LocalElement;
    for (const name of [
      "disabled",
      "readonly",
      "maxlength",
      "autocomplete",
      "data-private",
      "data-hj-suppress",
    ])
      rememberAttribute(element, name);
    const disabled = Boolean(control.disabled);
    const readOnly = Boolean(control.readOnly);
    const maxLength = control.maxLength;
    rememberProperty(() => {
      control.disabled = disabled;
      control.readOnly = readOnly;
      // Native maxLength returns -1 for an absent attribute, but its setter rejects -1.
      if (typeof maxLength === "number" && maxLength >= 0)
        control.maxLength = maxLength;
      else element.removeAttribute("maxlength");
    });
    control.disabled = false;
    control.readOnly = false;
    element.removeAttribute("disabled");
    element.removeAttribute("readonly");
    element.setAttribute("autocomplete", "off");
    element.setAttribute("data-private", "true");
    element.setAttribute("data-hj-suppress", "");
  });
  allPrivate.forEach(element => {
    if (editable.includes(element as HTMLInputElement)) return;
    for (const name of ["autocomplete", "data-private", "data-hj-suppress"])
      rememberAttribute(element, name);
    element.setAttribute("autocomplete", "off");
    element.setAttribute("data-private", "true");
    element.setAttribute("data-hj-suppress", "");
  });

  if (fields.fullName) {
    rememberAttribute(fields.fullName, "maxlength");
    fields.fullName.maxLength = fullNameMaxLength;
    fields.fullName.setAttribute("maxlength", String(fullNameMaxLength));
  }
  if (fields.qid) {
    rememberAttribute(fields.qid, "maxlength");
    rememberAttribute(fields.qid, "inputmode");
    fields.qid.maxLength = qidLength;
    fields.qid.setAttribute("maxlength", String(qidLength));
    fields.qid.setAttribute("inputmode", "numeric");
  }
  if (fields.phone) {
    rememberAttribute(fields.phone, "maxlength");
    rememberAttribute(fields.phone, "inputmode");
    fields.phone.maxLength = LIFE_CLASSIC_BENEFICIARY_PHONE_MAX_LENGTH;
    fields.phone.setAttribute(
      "maxlength",
      String(LIFE_CLASSIC_BENEFICIARY_PHONE_MAX_LENGTH)
    );
    fields.phone.setAttribute("inputmode", "numeric");
    fields.phone.value = phonePrefix;
  }
  const syncPhoneGhosts = (): void => {
    const valueLength = fields.phone?.value.length ?? 0;
    phoneGhosts.forEach(letter => {
      rememberAttribute(letter, "class");
      const index = Number(letter.dataset.localBeneficiaryPhoneGhost);
      const hidden = Number.isFinite(index) && index < valueLength;
      if (hidden)
        addClass(letter, "ds-base-input__input-placeholder-letter--hidden");
      else
        removeClass(letter, "ds-base-input__input-placeholder-letter--hidden");
    });
  };
  syncPhoneGhosts();
  allSearches.forEach(search => {
    rememberAttribute(search, "maxlength");
    search.maxLength = dropdownSearchMaxLength;
    search.setAttribute("maxlength", String(dropdownSearchMaxLength));
  });

  const fillFieldMessage =
    context.locale === "ar" ? "املأ الحقل" : "Fill in the field";
  let activeMenu: MenuKind | null = null;
  const errorElements = (key: LifeClassicBeneficiaryErrorKey): HTMLElement[] =>
    Array.from(
      scope.querySelectorAll<HTMLElement>(
        `[data-local-beneficiary-error="${key}"]`
      )
    );
  const controlFor = (
    key: LifeClassicBeneficiaryErrorKey
  ): HTMLElement | null => {
    if (key === "gender") return genders[0] ?? null;
    if (
      key === "relation" ||
      key === "countryOfResidence" ||
      key === "nationality"
    )
      return selects[key] ?? null;
    return fields[key] ?? null;
  };
  const fieldWrapper = (control: HTMLElement | null): HTMLElement | null =>
    control?.closest<HTMLElement>(
      ".ds-base-input__wrapper, [data-local-beneficiary-wrapper], .beneficiary-info__field"
    ) ?? null;
  const setInvalidAttribute = (
    element: Element | null,
    invalid: boolean
  ): void => {
    if (!element) return;
    rememberAttribute(element, "aria-invalid");
    if (invalid) element.setAttribute("aria-invalid", "true");
    else element.removeAttribute("aria-invalid");
  };
  const setErrorState = (
    key: LifeClassicBeneficiaryErrorKey,
    invalid: boolean
  ): void => {
    const control = controlFor(key);
    if (key === "gender") {
      genders.forEach(gender => {
        setInvalidAttribute(gender, invalid);
        const card = gender.closest<HTMLElement>(".ds-base-radio-button");
        if (card) {
          rememberAttribute(card, "class");
          if (invalid) addClass(card, "ds-base-radio-button--error");
          else removeClass(card, "ds-base-radio-button--error");
          setInvalidAttribute(card, invalid);
        }
      });
    } else {
      setInvalidAttribute(control, invalid);
      const wrapper = fieldWrapper(control);
      if (wrapper) {
        rememberAttribute(wrapper, "class");
        if (invalid) addClass(wrapper, "ds-base-input__wrapper--error");
        else removeClass(wrapper, "ds-base-input__wrapper--error");
        const label = wrapper.querySelector<HTMLElement>(
          ".ds-base-input__label, label"
        );
        if (label) {
          rememberAttribute(label, "class");
          if (invalid) addClass(label, "ds-base-input__label--error");
          else removeClass(label, "ds-base-input__label--error");
        }
      }
    }
    errorElements(key).forEach(error => {
      rememberAttribute(error, "hidden");
      if (invalid) {
        error.textContent = sourceErrorMessage(key);
        error.removeAttribute("hidden");
      } else {
        error.textContent = "";
        error.setAttribute("hidden", "");
      }
    });
  };
  const sourceErrorMessage = (key: LifeClassicBeneficiaryErrorKey): string => {
    const ar = context.locale === "ar";
    if (key === "gender") return ar ? "يرجى تحديد الجنس" : "Choose gender";
    if (key === "fullName")
      return ar ? "أدخل اسمك الكامل" : "Enter your full name";
    if (key === "qid") {
      const value = maskLifeClassicBeneficiaryQid(fields.qid?.value ?? "");
      if (!value)
        return ar
          ? "أدخل رقم بطاقة قطرية يبدأ بالرقم 2 أو 3"
          : "Enter your QID number starting with 2 or 3";
      if (value.length < qidLength)
        return ar ? "يجب أن يتكون من 11 رقم" : "It has to consist of 11 digits";
      return ar
        ? "يجب أن يبدأ رقم البطاقة القطرية بالرقم 2 أو 3 وألا ينتهي بخمسة أصفار متتالية"
        : "Your QID number has to start with 2 or 3 and cannot end with five zeros";
    }
    if (key === "phone") {
      const value = qatarPhoneDigits(fields.phone?.value ?? "");
      if (!value) return ar ? "أدخل رقم جوالك" : "Enter your mobile number";
      if (value.length < 8)
        return ar ? "يجب أن يتكون من 11 رقم" : "It has to consist of 11 digits";
      return ar
        ? "يجب أن يبدأ بالأرقام 3، 5، 6، 7"
        : "It has to start with 3, 5, 6, 7";
    }
    if (key === "email" && fields.email?.value.trim())
      return ar ? "أدخل بريد إلكتروني صحيح" : "Enter a valid email";
    return fillFieldMessage;
  };
  const clearErrors = (): void => {
    const allKeys: LifeClassicBeneficiaryErrorKey[] = [
      "gender",
      "relation",
      "fullName",
      "dob",
      "qid",
      "countryOfResidence",
      "nationality",
      "phone",
      "email",
    ];
    allKeys.forEach(key => setErrorState(key, false));
  };
  clearErrors();

  const selected = (kind: MenuKind): string | null =>
    selects[kind]?.getAttribute("data-selected-value") ?? null;
  const selectedFlag = (kind: MenuKind): boolean =>
    selects[kind]?.hasAttribute("data-selected-value") ?? false;
  const fieldValue = (kind: FieldKind): string => fields[kind]?.value ?? "";
  const setFieldCursor = (
    field: HTMLInputElement,
    start: number,
    end: number
  ): void => {
    if (typeof field.setSelectionRange === "function")
      field.setSelectionRange(start, end);
  };
  const normalizeField = (
    field: HTMLInputElement,
    filter: (value: string) => string
  ): void => {
    const oldValue = field.value;
    const start = field.selectionStart ?? oldValue.length;
    const end = field.selectionEnd ?? start;
    const value = filter(oldValue);
    if (value === oldValue) return;
    field.value = value;
    setFieldCursor(
      field,
      filter(oldValue.slice(0, start)).length,
      filter(oldValue.slice(0, end)).length
    );
  };

  const visibleOptions = (kind: MenuKind): HTMLElement[] =>
    optionsFor(kind).filter(option => !option.hidden);
  const filterOptions = (kind: MenuKind): void => {
    const search = searches[kind];
    if (!search) return;
    if (search.value.length > dropdownSearchMaxLength)
      search.value = search.value.slice(0, dropdownSearchMaxLength);
    const query = search.value.trim().toLocaleLowerCase(context.locale);
    optionsFor(kind).forEach(option => {
      const text = (option.dataset.searchText ?? "").toLocaleLowerCase(
        context.locale
      );
      setHidden(option, !text.includes(query));
    });
  };
  const closeMenus = (): void => {
    menuKinds.forEach(kind => {
      const menu = menus[kind];
      const opener = selects[kind];
      if (menu) setHidden(menu, true);
      if (opener) setAriaExpanded(opener, false);
      const search = searches[kind];
      if (search) search.value = "";
      optionsFor(kind).forEach(option => setHidden(option, false));
    });
    activeMenu = null;
  };
  const openMenu = (kind: MenuKind): void => {
    const menu = menus[kind];
    const opener = selects[kind];
    if (!menu || !opener) return;
    closeMenus();
    setHidden(menu, false);
    setAriaExpanded(opener, true);
    activeMenu = kind;
    filterOptions(kind);
    searches[kind]?.focus({ preventScroll: true });
  };
  closeMenus();

  const syncGender = (): void => {
    const checked = genders.find(gender => gender.checked);
    genders.forEach(gender => {
      const active = gender === checked;
      const card = gender.closest<HTMLElement>(".ds-base-radio-button");
      if (!card) return;
      rememberAttribute(card, "class");
      rememberAttribute(card, "aria-checked");
      if (active) addClass(card, "ds-base-radio-button--checked");
      else removeClass(card, "ds-base-radio-button--checked");
      card.setAttribute("aria-checked", String(active));
    });
    if (checked) setErrorState("gender", false);
  };
  syncGender();

  const coverButtons = coverKeys.flatMap(key =>
    Array.from(
      scope.querySelectorAll<HTMLElement>(
        `[data-local-beneficiary-cover="${key}"]`
      )
    )
  );
  coverButtons.forEach(button => {
    const key = button.dataset.localBeneficiaryCover;
    if (!coverKeys.includes(key as CoverKey)) return;
    setAriaExpanded(button, false);
    scope
      .querySelectorAll<HTMLElement>(
        `[data-local-beneficiary-cover-panel="${key}"]`
      )
      .forEach(panel => setHidden(panel, true));
  });

  const stop = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const errorFor = (key: LifeClassicBeneficiaryErrorKey): boolean => {
    if (key === "gender")
      return !genders.some(
        gender =>
          gender.checked && (gender.value === "1" || gender.value === "2")
      );
    if (
      key === "relation" ||
      key === "countryOfResidence" ||
      key === "nationality"
    )
      return !selectedFlag(key);
    if (key === "fullName") return !validFullName(fieldValue("fullName"));
    if (key === "dob")
      return !isValidLifeClassicBeneficiaryDob(fieldValue("dob"));
    if (key === "qid") {
      const qid = maskLifeClassicBeneficiaryQid(fieldValue("qid"));
      return qid.length !== qidLength || !/^[23]/.test(qid);
    }
    if (key === "phone")
      return !isValidLifeClassicBeneficiaryPhone(fieldValue("phone"));
    return !isValidLifeClassicBeneficiaryEmail(fieldValue("email"));
  };
  const isVisible = (element: HTMLElement): boolean => {
    if (element.hidden || element.closest("[hidden]")) return false;
    return (
      typeof element.getClientRects !== "function" ||
      element.getClientRects().length > 0
    );
  };
  const focusFirstInvalid = (
    invalid: LifeClassicBeneficiaryErrorKey[]
  ): void => {
    for (const key of invalid) {
      const control = controlFor(key);
      if (control && isVisible(control)) {
        control.focus({ preventScroll: true });
        return;
      }
      const fallback = errorElements(key).find(isVisible);
      if (fallback) {
        fallback.focus?.({ preventScroll: true });
        return;
      }
    }
  };
  const validate = (): boolean => {
    const values: LifeClassicBeneficiaryValidationInput = {
      gender: genders.find(gender => gender.checked)?.value ?? "",
      relation: selected("relation"),
      relationSelected: selectedFlag("relation"),
      fullName: fieldValue("fullName"),
      dob: fieldValue("dob"),
      qid: fieldValue("qid"),
      countryOfResidence: selected("countryOfResidence"),
      countryOfResidenceSelected: selectedFlag("countryOfResidence"),
      nationality: selected("nationality"),
      nationalitySelected: selectedFlag("nationality"),
      phone: fieldValue("phone"),
      email: fieldValue("email"),
    };
    const invalid = validateLifeClassicBeneficiaryInfo(values);
    const keys: LifeClassicBeneficiaryErrorKey[] = [
      "gender",
      "relation",
      "fullName",
      "dob",
      "qid",
      "countryOfResidence",
      "nationality",
      "phone",
      "email",
    ];
    keys.forEach(key => setErrorState(key, invalid.includes(key)));
    focusFirstInvalid(invalid);
    return invalid.length === 0;
  };
  let handingOff = false;
  const continueLocally = (): void => {
    if (!validate()) return;
    if (!isLifeClassicBeneficiaryAdult(fieldValue("dob"))) {
      clearLifeClassicCheckOutPreview();
      context.onNotice(
        context.locale === "ar"
          ? "المستفيد الذي اخترته أقل من 18 عاماً؛ يتطلب الأصل صفحة الوصي قبل التأكيد. هذه الصفحة لم تُنقل بعد، ولم تُرسل بيانات أو يُتجاوز هذا الشرط."
          : "Your beneficiary is under 18; the original flow requires guardian details before checkout. That screen is not yet available locally; no data was sent and this condition was not bypassed."
      );
      return;
    }
    const label = (kind: MenuKind): string =>
      scope.querySelector<HTMLElement>(
        `[data-local-beneficiary-select-label="${kind}"]`
      )?.textContent ?? "";
    stageLifeClassicCheckOutPreview(context.locale, {
      gender: genders.find(item => item.checked)?.value === "2" ? "2" : "1",
      fullName: fieldValue("fullName"),
      dob: fieldValue("dob"),
      qid: fieldValue("qid"),
      relation: label("relation"),
      countryOfResidence: label("countryOfResidence"),
      nationality: label("nationality"),
      phone: fieldValue("phone"),
      email: fieldValue("email"),
    });
    handingOff = true;
    context.navigate(lifeClassicCheckOutPreviewPath(context.locale));
  };

  const click = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    const back = target.closest("[data-local-beneficiary-back]");
    if (back) {
      stop(event);
      context.navigate(lifeClassicKycInfoPreviewPath(context.locale));
      return;
    }
    const continueButton = target.closest("[data-local-beneficiary-continue]");
    if (continueButton) {
      stop(event);
      continueLocally();
      return;
    }
    const help = target.closest("[data-local-beneficiary-help]");
    if (help) {
      stop(event);
      context.onNotice(
        context.locale === "ar"
          ? "المساعدة الأصلية غير مُرسلة في النسخة المحلية؛ هذه رسالة محلية فقط."
          : "The original help request is not submitted in this local version; this is only a local notice."
      );
      return;
    }
    const option = target.closest<HTMLElement>(
      "[data-local-beneficiary-option]"
    );
    if (option) {
      const kind = option.dataset.localBeneficiaryOption as
        | MenuKind
        | undefined;
      if (
        !kind ||
        !menuKinds.includes(kind) ||
        !option.hasAttribute("data-value")
      )
        return;
      stop(event);
      const opener = selects[kind];
      if (!opener) return;
      const label = scope.querySelector<HTMLElement>(
        `[data-local-beneficiary-select-label="${kind}"]`
      );
      if (label)
        label.textContent = option.dataset.label ?? option.textContent ?? "";
      opener.setAttribute(
        "data-selected-value",
        option.getAttribute("data-value") ?? ""
      );
      optionsFor(kind).forEach(item => setAriaSelected(item, item === option));
      closeMenus();
      opener.focus({ preventScroll: true });
      setErrorState(kind, false);
      return;
    }
    const select = target.closest<HTMLElement>(
      "[data-local-beneficiary-select]"
    );
    if (select) {
      const kind = select.dataset.localBeneficiarySelect as
        | MenuKind
        | undefined;
      if (!kind || !menuKinds.includes(kind)) return;
      stop(event);
      if (activeMenu === kind) closeMenus();
      else openMenu(kind);
      return;
    }
    const cover = target.closest<HTMLElement>("[data-local-beneficiary-cover]");
    if (cover) {
      const key = cover.dataset.localBeneficiaryCover as CoverKey | undefined;
      if (!key || !coverKeys.includes(key)) return;
      stop(event);
      const open = cover.getAttribute("aria-expanded") !== "true";
      setAriaExpanded(cover, open);
      scope
        .querySelectorAll<HTMLElement>(
          `[data-local-beneficiary-cover-panel="${key}"]`
        )
        .forEach(panel => setHidden(panel, !open));
      return;
    }
    if (!target.closest("[data-local-beneficiary-menu]")) closeMenus();
  };

  const input = (event: Event): void => {
    if (isComposing(event)) return;
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    const search = allSearches.find(item => item === target);
    if (search) {
      const kind = search.dataset.localBeneficiarySearch as
        | MenuKind
        | undefined;
      if (kind && menuKinds.includes(kind)) filterOptions(kind);
      return;
    }
    const dob = fields.dob;
    if (target === dob && dob) {
      const edit = formatLifeClassicBirthEdit(
        dob.value,
        dob.selectionStart ?? dob.value.length,
        dob.selectionEnd ?? dob.value.length
      );
      dob.value = edit.value;
      setFieldCursor(dob, edit.start, edit.end);
      if (isValidLifeClassicBeneficiaryDob(dob.value))
        setErrorState("dob", false);
      return;
    }
    const email = fields.email;
    if (target === email && email) {
      normalizeField(email, filterLifeClassicBeneficiaryEmail);
      if (isValidLifeClassicBeneficiaryEmail(email.value))
        setErrorState("email", false);
      return;
    }
    const fullName = fields.fullName;
    if (target === fullName && fullName) {
      normalizeField(fullName, filterLifeClassicBeneficiaryFullName);
      if (validFullName(fullName.value)) setErrorState("fullName", false);
      return;
    }
    const qid = fields.qid;
    if (target === qid && qid) {
      normalizeField(qid, maskLifeClassicBeneficiaryQid);
      const value = maskLifeClassicBeneficiaryQid(qid.value);
      if (value.length === qidLength && /^[23]/.test(value))
        setErrorState("qid", false);
      return;
    }
    const phone = fields.phone;
    if (target === phone && phone) {
      const start = phone.selectionStart ?? phone.value.length;
      const end = phone.selectionEnd ?? start;
      const edit = formatLifeClassicPhoneEdit(phone.value, start, end);
      phone.value = edit.value;
      setFieldCursor(phone, edit.start, edit.end);
      syncPhoneGhosts();
      if (isValidLifeClassicBeneficiaryPhone(phone.value))
        setErrorState("phone", false);
      return;
    }
    const kind = fieldKinds.find(item => fields[item] === target);
    if (!kind) return;
    if (kind === "phone") syncPhoneGhosts();
    if (kind === "dob" && isValidLifeClassicBeneficiaryDob(targetValue(target)))
      setErrorState("dob", false);
    else if (
      kind === "email" &&
      isValidLifeClassicBeneficiaryEmail(targetValue(target))
    )
      setErrorState("email", false);
  };
  const compositionEnd = (event: CompositionEvent): void => input(event);
  const change = (event: Event): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    if (genders.includes(target as HTMLInputElement)) {
      syncGender();
      return;
    }
    const kind = fieldKinds.find(item => fields[item] === target);
    if (kind && !errorFor(kind)) setErrorState(kind, false);
  };
  const beforeInput = (event: InputEvent): void => {
    const phone = fields.phone;
    if (!phone || event.target !== phone) return;
    const start = phone.selectionStart ?? 0;
    const end = phone.selectionEnd ?? start;
    if (
      (event.inputType === "deleteContentBackward" ||
        event.inputType === "deleteContentForward") &&
      start <= phonePrefix.length &&
      end <= phonePrefix.length
    )
      event.preventDefault();
  };
  const paste = (event: ClipboardEvent): void => {
    const phone = fields.phone;
    if (!phone || event.target !== phone) return;
    const text = event.clipboardData?.getData("text") ?? "";
    const digits = lifeClassicPhonePasteDigits(text);
    if (!digits) return;
    event.preventDefault();
    const current = qatarPhoneDigits(phone.value);
    const start = Math.max(
      phonePrefix.length,
      phone.selectionStart ?? phone.value.length
    );
    const localOffset = Math.max(0, start - phonePrefix.length);
    const next =
      `${current.slice(0, localOffset)}${digits}${current.slice(localOffset)}`.slice(
        0,
        8
      );
    phone.value = formatQatarPhone(next);
    const cursor = Math.min(
      phone.value.length,
      phonePrefix.length + next.length
    );
    setFieldCursor(phone, cursor, cursor);
    syncPhoneGhosts();
    if (isValidLifeClassicBeneficiaryPhone(phone.value))
      setErrorState("phone", false);
  };
  const keydown = (event: KeyboardEvent): void => {
    if (event.defaultPrevented || event.isComposing) return;
    const target = asElement(event.target);
    if (!target || !scope.contains(target) || !activeMenu) return;
    const kind = activeMenu;
    const inMenu = Boolean(
      target.closest(`[data-local-beneficiary-menu="${kind}"]`)
    );
    const inSearch = searches[kind] === target;
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      if (!inMenu && !inSearch) return;
      const options = visibleOptions(kind);
      if (!options.length) return;
      const current = options.indexOf(
        scope.ownerDocument.activeElement as HTMLElement
      );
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
      const opener = selects[kind];
      closeMenus();
      opener?.focus({ preventScroll: true });
      return;
    }
    if (event.key === "Tab") closeMenus();
  };
  const documentClick = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !root.contains(target)) closeMenus();
  };
  const submit = (event: Event): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    stop(event);
    continueLocally();
  };

  function targetValue(target: HTMLElement): string {
    return (target as HTMLInputElement).value ?? "";
  }

  root.addEventListener("click", click, true);
  root.addEventListener("input", input, true);
  root.addEventListener("change", change, true);
  root.addEventListener("compositionend", compositionEnd, true);
  root.addEventListener("beforeinput", beforeInput, true);
  root.addEventListener("paste", paste, true);
  root.addEventListener("keydown", keydown, true);
  root.addEventListener("submit", submit, true);
  root.ownerDocument.addEventListener("click", documentClick, true);

  let cleanupDatepicker = () => {};
  const dateInput = fields.dob;
  if (dateInput) {
    const bounds = lifeClassicBeneficiaryDobBounds();
    cleanupDatepicker = installLifeClassicDatepicker(scope, dateInput, {
      locale: context.locale,
      scopeSelector: selector,
      bounds,
      defaultDate: new Date(LIFE_CLASSIC_BENEFICIARY_DEFAULT_YEAR, 0, 1),
      parse: parseLifeClassicBeneficiaryDob,
      format: formatLifeClassicBeneficiaryDob,
      calendarLabel:
        context.locale === "ar"
          ? "اختيار تاريخ ميلاد المستفيد"
          : "Beneficiary date of birth picker",
      viewportBottom: () => {
        const footer = scope.querySelector<HTMLElement>(
          ".mobile-policy-summary"
        );
        if (!footer || !footer.getClientRects().length) return undefined;
        return footer.getBoundingClientRect().top;
      },
    });
  }

  let cleaned = false;
  const cleanup = (): void => {
    if (cleaned) return;
    cleaned = true;
    if (!handingOff) clearLifeClassicCheckOutPreview();
    cleanupDatepicker();
    root.removeEventListener("click", click, true);
    root.removeEventListener("input", input, true);
    root.removeEventListener("change", change, true);
    root.removeEventListener("compositionend", compositionEnd, true);
    root.removeEventListener("beforeinput", beforeInput, true);
    root.removeEventListener("paste", paste, true);
    root.removeEventListener("keydown", keydown, true);
    root.removeEventListener("submit", submit, true);
    root.ownerDocument.removeEventListener("click", documentClick, true);
    closeMenus();
    coverButtons.forEach(button => {
      const key = button.dataset.localBeneficiaryCover as CoverKey | undefined;
      setAriaExpanded(button, false);
      if (key && coverKeys.includes(key))
        scope
          .querySelectorAll<HTMLElement>(
            `[data-local-beneficiary-cover-panel="${key}"]`
          )
          .forEach(panel => setHidden(panel, true));
    });
    genders.forEach(gender => {
      gender.checked = false;
      gender.removeAttribute("aria-invalid");
    });
    textFields.forEach(field => {
      field.value = "";
      field.removeAttribute("aria-invalid");
    });
    syncPhoneGhosts();
    Object.values(selects).forEach(select => {
      if (!select) return;
      select.removeAttribute("data-selected-value");
      select.removeAttribute("aria-invalid");
      setAriaExpanded(select, false);
    });
    scope
      .querySelectorAll<HTMLElement>("[data-local-beneficiary-select-label]")
      .forEach(label => (label.textContent = ""));
    allOptions.forEach(option => {
      setAriaSelected(option, false);
      setHidden(option, false);
    });
    scope
      .querySelectorAll<HTMLElement>("[data-local-beneficiary-error]")
      .forEach(error => {
        error.textContent = "";
        setHidden(error, true);
      });
    scope
      .querySelectorAll<HTMLElement>("[aria-invalid]")
      .forEach(element => element.removeAttribute("aria-invalid"));
    restores.reverse().forEach(restore => restore());
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
