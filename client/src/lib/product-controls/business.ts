import {
  formatProductPhone,
  isCompleteProductPhone,
  sourcePhoneError,
} from "../source-phone-rules";
import { qatarPhoneDigits } from "../local-phone";
import {
  BUSINESS_TYPE_OPTIONS,
  type BusinessTypeOption,
} from "./business-options";
import {
  BUSINESS_COVERAGE_DETAILS,
  businessCoverageDetails,
} from "./business/coverage-data";
import { installBusinessCoverage } from "./business/coverage";
import { installBusinessCover } from "./business/cover";
import { installBusinessDetails } from "./business/details";
import { seedBusinessDetailsDraft } from "./business/details-store";

export { BUSINESS_COVERAGE_DETAILS, businessCoverageDetails };

export type BusinessLocale = "ar" | "en";

export interface BusinessControlContext {
  locale: BusinessLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export { BUSINESS_TYPE_OPTIONS };
export type { BusinessTypeOption };
export const BUSINESS_PREVIEW_NOTICE = {
  ar: "معاينة محلية — لم يتم إرسال طلب فعلي",
  en: "Local preview — no request was sent",
} as const;

export const BUSINESS_EMPTY_ERRORS = {
  ar: {
    companyName: "أدخل اسم شركتك",
    phone: "أدخل رقم جوالك",
    businessType: "حدد نوع نشاطك",
  },
  en: {
    companyName: "Enter your company name",
    phone: "Enter your mobile number",
    businessType: "Select your business type",
  },
} as const;

export type BusinessCallbackValues = {
  companyName: string;
  phone: string;
  businessType: string;
};

export type BusinessCallbackErrors = Partial<
  Record<keyof BusinessCallbackValues, string>
>;

/**
 * Local validation mirrors only the public empty-state rules. The route's
 * exact phone validator is not published; the shared source-aware rule is used
 * for a completed QA number, without attempting any protected continuation.
 */
export function validateBusinessCallback(
  locale: BusinessLocale,
  values: BusinessCallbackValues
): BusinessCallbackErrors {
  const copy = BUSINESS_EMPTY_ERRORS[locale];
  const errors: BusinessCallbackErrors = {};
  if (!values.companyName.trim()) errors.companyName = copy.companyName;
  if (!values.phone.trim()) errors.phone = copy.phone;
  else if (!isCompleteProductPhone("business", values.phone))
    errors.phone = sourcePhoneError("business", locale, values.phone);
  if (!values.businessType.trim()) errors.businessType = copy.businessType;
  return errors;
}

/** Published route behavior: trim outer spaces and cap the address at 120. */
export function normalizeBusinessAddress(value: string): string {
  return value.replace(/^[ -]+|[ -]+$/g, "").slice(0, 120);
}

type InputField = HTMLInputElement;
type Cleanup = () => void;

type AttributeSnapshot = {
  present: boolean;
  value: string | null;
};

type FieldSnapshot = {
  field: InputField;
  disabled: boolean;
  readOnly: boolean;
  type: string;
  inputMode: string;
  maxLength: number;
  placeholder: string;
  value: string;
  attrs: Record<string, AttributeSnapshot>;
  classes: string[];
};

const editableAttributes = [
  "aria-disabled",
  "aria-controls",
  "aria-expanded",
  "aria-haspopup",
  "autocomplete",
  "data-business-type-value",
  "data-private",
  "data-hj-suppress",
  "data-client-phone",
  "dir",
  "role",
] as const;

const installedRoots = new WeakMap<HTMLElement, Cleanup>();

function snapshotAttribute(field: Element, name: string): AttributeSnapshot {
  return { present: field.hasAttribute(name), value: field.getAttribute(name) };
}

function restoreAttribute(
  field: Element,
  name: string,
  snapshot: AttributeSnapshot
): void {
  if (snapshot.present) field.setAttribute(name, snapshot.value ?? "");
  else field.removeAttribute(name);
}

function snapshotField(field: InputField): FieldSnapshot {
  return {
    field,
    disabled: field.disabled,
    readOnly: field.readOnly,
    type: field.type,
    inputMode: field.inputMode,
    maxLength: field.maxLength,
    placeholder: field.placeholder,
    value: field.value,
    attrs: Object.fromEntries(
      editableAttributes.map(name => [name, snapshotAttribute(field, name)])
    ),
    classes: [
      "ds-base-input__field--only-placeholder",
      "ds-base-input__wrapper--loading-overlay",
      "ds-base-input__wrapper--error",
      "ds-base-input__label--error",
    ].filter(token => field.classList.contains(token)),
  };
}

function restoreField(snapshot: FieldSnapshot): void {
  const { field } = snapshot;
  field.disabled = snapshot.disabled;
  field.readOnly = snapshot.readOnly;
  field.type = snapshot.type;
  field.inputMode = snapshot.inputMode;
  if (snapshot.maxLength >= 0) field.maxLength = snapshot.maxLength;
  else field.removeAttribute("maxlength");
  field.placeholder = snapshot.placeholder;
  for (const name of editableAttributes)
    restoreAttribute(field, name, snapshot.attrs[name]);
  for (const token of [
    "ds-base-input__field--only-placeholder",
    "ds-base-input__wrapper--loading-overlay",
    "ds-base-input__wrapper--error",
    "ds-base-input__label--error",
  ])
    field.classList.toggle(token, snapshot.classes.includes(token));
  if (field.value !== snapshot.value) field.value = "";
}

function findField(main: HTMLElement, name: string): InputField | null {
  return main.querySelector<InputField>(`input[data-local-field="${name}"]`);
}

function phoneField(main: HTMLElement): InputField | null {
  return (
    findField(main, "phone") ??
    main.querySelector<InputField>(
      '.ds-base-phone-input input, input[type="tel"]'
    )
  );
}

function errorHost(field: InputField): HTMLElement {
  return (
    field.closest<HTMLElement>(".ds-base-input") ?? field.parentElement ?? field
  );
}

function clearFieldError(field: InputField | null): void {
  if (!field) return;
  const host = errorHost(field);
  host.querySelectorAll("[data-business-error]").forEach(node => node.remove());
  field.removeAttribute("aria-invalid");
  field.setCustomValidity("");
  field.classList.remove("ds-base-input__field--error");
  host
    .querySelectorAll<HTMLElement>(
      ".ds-base-input__wrapper--error,.ds-base-input__label--error"
    )
    .forEach(node =>
      node.classList.remove(
        "ds-base-input__wrapper--error",
        "ds-base-input__label--error"
      )
    );
}

function setFieldError(field: InputField, message: string): void {
  clearFieldError(field);
  field.setAttribute("aria-invalid", "true");
  field.setCustomValidity(message);
  field.classList.add("ds-base-input__field--error");
  const host = errorHost(field);
  host
    .querySelector<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.add("ds-base-input__wrapper--error");
  host
    .querySelector<HTMLElement>(".ds-base-input__label")
    ?.classList.add("ds-base-input__label--error");
  const errors = document.createElement("ul");
  errors.className = "ds-errors-list text-small-regular";
  errors.dataset.businessError = "true";
  const item = document.createElement("li");
  item.className = "ds-errors-list__item";
  item.textContent = message;
  errors.append(item);
  host.append(errors);
}

function setEditableField(
  field: InputField,
  kind: "text" | "phone" | "select"
): void {
  field.disabled = false;
  field.removeAttribute("aria-disabled");
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");
  field
    .closest<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.remove("ds-base-input__wrapper--loading-overlay");
  if (kind === "phone") {
    field.type = "tel";
    field.inputMode = "numeric";
    field.maxLength = 20;
    field.placeholder = "0000 0000";
    field.dir = "ltr";
    field.classList.remove("ds-base-input__field--only-placeholder");
    field
      .closest<HTMLElement>(".ds-base-input")
      ?.setAttribute("data-client-phone", "");
  } else if (kind === "select") {
    field.readOnly = true;
    field.setAttribute("role", "combobox");
    field.setAttribute("aria-haspopup", "listbox");
    field.setAttribute("aria-expanded", "false");
  } else {
    field.readOnly = false;
  }
}

function optionLabel(
  option: BusinessTypeOption,
  locale: BusinessLocale
): string {
  return option[locale];
}

function createDropdown(
  selectInput: InputField,
  host: HTMLElement,
  locale: BusinessLocale,
  selected: () => string,
  choose: (value: string) => void
): { element: HTMLElement; options: HTMLElement[] } {
  const dropdown = document.createElement("div");
  dropdown.className = "ds-base-select__dropdown";
  dropdown.dataset.localBusinessDropdown = "true";
  dropdown.id = `business-${locale}-business-type-options`;
  dropdown.setAttribute("role", "presentation");

  const menu = document.createElement("div");
  menu.className = `ds-base-dropdown${locale === "ar" ? " ds-base-dropdown--rtl" : ""}`;
  menu.setAttribute("role", "listbox");
  menu.setAttribute(
    "aria-label",
    selectInput.getAttribute("aria-label") ?? "Business type"
  );
  const inner = document.createElement("div");
  inner.className = "ds-base-dropdown__inner";
  const optionElements: HTMLElement[] = [];

  for (const option of BUSINESS_TYPE_OPTIONS) {
    const item = document.createElement("div");
    item.className = "ds-dropdown-option ds-base-dropdown__option";
    item.dataset.value = option.value;
    item.setAttribute("role", "option");
    item.tabIndex = -1;
    const innerOption = document.createElement("div");
    innerOption.className = "ds-dropdown-option__inner";
    const label = document.createElement("span");
    label.className = "ds-dropdown-option__label";
    label.textContent = optionLabel(option, locale);
    innerOption.append(label);
    item.append(innerOption);
    item.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      choose(option.value);
    });
    item.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        choose(option.value);
      }
    });
    optionElements.push(item);
    inner.append(item);
  }

  menu.append(inner);
  dropdown.append(menu);
  host.append(dropdown);

  const syncSelection = () => {
    const value = selected();
    optionElements.forEach(item => {
      const isSelected = item.dataset.value === value;
      item.classList.toggle("ds-dropdown-option--selected", isSelected);
      item.setAttribute("aria-selected", String(isSelected));
    });
  };
  syncSelection();
  return { element: dropdown, options: optionElements };
}

function focusableOptions(dropdown: HTMLElement): HTMLElement[] {
  return Array.from(dropdown.querySelectorAll<HTMLElement>('[role="option"]'));
}

function installBusinessLanding(
  main: HTMLElement,
  context: BusinessControlContext
): Cleanup {
  const form = main.querySelector<HTMLElement>(".property-offer__form");
  if (!form) return () => {};

  const company = findField(main, "company-name");
  const phone = phoneField(main);
  const businessType = findField(main, "business-type");
  const address = findField(main, "company-address");
  const email = findField(main, "email");
  const fields = [company, phone, businessType, address, email].filter(
    (field): field is InputField => field !== null
  );
  const snapshots = fields.map(snapshotField);

  if (company) setEditableField(company, "text");
  if (phone) setEditableField(phone, "phone");
  if (businessType) setEditableField(businessType, "select");
  if (address) setEditableField(address, "text");
  if (email) setEditableField(email, "text");

  let dropdown: HTMLElement | null = null;
  let dropdownOptions: HTMLElement[] = [];
  let chosenValue = "";

  const visibleValue = () => businessType?.value.trim() ?? "";
  const closeDropdown = () => {
    if (!dropdown) return;
    dropdown.remove();
    dropdown = null;
    dropdownOptions = [];
    businessType?.setAttribute("aria-expanded", "false");
  };
  const selectOption = (value: string) => {
    const option = BUSINESS_TYPE_OPTIONS.find(item => item.value === value);
    if (!option || !businessType) return;
    chosenValue = option.value;
    businessType.value = optionLabel(option, context.locale);
    businessType.dataset.businessTypeValue = option.value;
    clearFieldError(businessType);
    businessType.dispatchEvent(new Event("input", { bubbles: true }));
    businessType.dispatchEvent(new Event("change", { bubbles: true }));
    closeDropdown();
    businessType.focus({ preventScroll: true });
  };
  const openDropdown = () => {
    if (!businessType || dropdown) return;
    const host =
      businessType.closest<HTMLElement>(".ds-base-select") ??
      businessType.parentElement;
    if (!host) return;
    const created = createDropdown(
      businessType,
      host,
      context.locale,
      () => chosenValue,
      selectOption
    );
    dropdown = created.element;
    dropdownOptions = created.options;
    businessType.setAttribute("aria-controls", dropdown.id);
    businessType.setAttribute("aria-expanded", "true");
    dropdownOptions[0]?.focus({ preventScroll: true });
  };

  const clearErrors = () => fields.forEach(clearFieldError);
  const onCompanyInput = () => clearFieldError(company);
  const onPhoneInput = () => {
    if (!phone) return;
    clearFieldError(phone);
  };
  const onPhoneBlur = () => {
    if (phone)
      phone.value = formatProductPhone(
        "business",
        qatarPhoneDigits(phone.value)
      );
  };
  const onAddressInput = () => {
    if (!address) return;
    if (address.value.length > 120) address.value = address.value.slice(0, 120);
  };
  const onAddressChange = () => {
    if (address) address.value = normalizeBusinessAddress(address.value);
  };
  const onTypeInput = () => clearFieldError(businessType);
  const onTypeClick = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    if (dropdown) closeDropdown();
    else openDropdown();
  };
  const onTypeKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      if (!dropdown) return;
      event.preventDefault();
      event.stopPropagation();
      closeDropdown();
      return;
    }
    if (
      event.key === "ArrowDown" ||
      event.key === "Enter" ||
      event.key === " "
    ) {
      event.preventDefault();
      event.stopPropagation();
      if (!dropdown) openDropdown();
    }
  };
  const onChevronClick = (event: Event) => onTypeClick(event);
  const onOutsideClick = (event: Event) => {
    if (!dropdown || !(event.target instanceof Node)) return;
    if (
      !dropdown.contains(event.target) &&
      !businessType?.contains(event.target)
    )
      closeDropdown();
  };
  const onDropdownKeydown = (event: KeyboardEvent) => {
    if (!dropdown || !dropdownOptions.length) return;
    const active = document.activeElement;
    const index = dropdownOptions.indexOf(active as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      closeDropdown();
      businessType?.focus({ preventScroll: true });
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      dropdownOptions[
        (index + 1 + dropdownOptions.length) % dropdownOptions.length
      ]?.focus({
        preventScroll: true,
      });
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      dropdownOptions[
        (index - 1 + dropdownOptions.length) % dropdownOptions.length
      ]?.focus({
        preventScroll: true,
      });
    }
  };

  const callbackButton = form.querySelector<HTMLButtonElement>(
    'button[data-local-action="demo"], button.ds-base-button--primary'
  );
  const onCallback = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    closeDropdown();
    clearErrors();
    const values: BusinessCallbackValues = {
      companyName: company?.value ?? "",
      phone: phone?.value ?? "",
      businessType: businessType?.value ?? "",
    };
    const errors = validateBusinessCallback(context.locale, values);
    const firstInvalid: InputField | null =
      (errors.companyName && company) ||
      (errors.phone && phone) ||
      (errors.businessType && businessType) ||
      null;
    if (errors.companyName && company)
      setFieldError(company, errors.companyName);
    if (errors.phone && phone) setFieldError(phone, errors.phone);
    if (errors.businessType && businessType)
      setFieldError(businessType, errors.businessType);
    if (firstInvalid) {
      firstInvalid.focus({ preventScroll: true });
      return;
    }
    // Source: «متابعة» opens b2b.qic.online/en/bs-inquiry/details prefilled
    // from the form. Locally the values travel in module memory only.
    const chosen = BUSINESS_TYPE_OPTIONS.find(
      item => item.value === (businessType?.dataset.businessTypeValue ?? "")
    );
    seedBusinessDetailsDraft({
      companyName: values.companyName.trim(),
      businessType: chosen?.en ?? "",
      officeAddress: address?.value ?? "",
      email: email?.value.trim() ?? "",
      phone: qatarPhoneDigits(values.phone),
    });
    context.navigate(`/${context.locale}/bs-inquiry/details`);
  };

  company?.addEventListener("input", onCompanyInput);
  phone?.addEventListener("input", onPhoneInput);
  phone?.addEventListener("blur", onPhoneBlur);
  address?.addEventListener("input", onAddressInput);
  address?.addEventListener("change", onAddressChange);
  businessType?.addEventListener("input", onTypeInput);
  businessType?.addEventListener("click", onTypeClick, true);
  businessType?.addEventListener("keydown", onTypeKeydown, true);
  form
    .querySelector<HTMLButtonElement>('button[data-test="SelectQC-chevron"]')
    ?.addEventListener("click", onChevronClick, true);
  callbackButton?.addEventListener("click", onCallback, true);
  document.addEventListener("click", onOutsideClick, true);
  document.addEventListener("keydown", onDropdownKeydown, true);

  let cleaned = false;
  return () => {
    if (cleaned) return;
    cleaned = true;
    closeDropdown();
    company?.removeEventListener("input", onCompanyInput);
    phone?.removeEventListener("input", onPhoneInput);
    phone?.removeEventListener("blur", onPhoneBlur);
    address?.removeEventListener("input", onAddressInput);
    address?.removeEventListener("change", onAddressChange);
    businessType?.removeEventListener("input", onTypeInput);
    businessType?.removeEventListener("click", onTypeClick, true);
    businessType?.removeEventListener("keydown", onTypeKeydown, true);
    form
      .querySelector<HTMLButtonElement>('button[data-test="SelectQC-chevron"]')
      ?.removeEventListener("click", onChevronClick, true);
    callbackButton?.removeEventListener("click", onCallback, true);
    document.removeEventListener("click", onOutsideClick, true);
    document.removeEventListener("keydown", onDropdownKeydown, true);
    clearErrors();
    snapshots.forEach(restoreField);
  };
}

/** Install only the public business landing controls; protected stages remain inert. */
function installBusinessRecoveredScreen(main: HTMLElement): Cleanup {
  const modal = main.querySelector<HTMLElement>(".ds-modal");
  if (!modal) return () => {};

  const closeControls = Array.from(
    modal.querySelectorAll<HTMLElement>(
      '[data-local-action="modal-close"], .ds-modal__close-btn, .ds-modal__footer-close'
    )
  );
  const protectedCallback = modal.querySelector<HTMLButtonElement>(
    '[data-local-action="protected-callback-unavailable"]'
  );
  const initiallyHidden = modal.hidden;
  const initiallyAriaHidden = modal.getAttribute("aria-hidden");
  const initiallyClosed = main.getAttribute("data-local-modal-closed");

  const close = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    modal.hidden = true;
    modal.setAttribute("aria-hidden", "true");
    main.dataset.localModalClosed = "true";
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !modal.hidden) close(event);
  };

  closeControls.forEach(control =>
    control.addEventListener("click", close, true)
  );
  document.addEventListener("keydown", onKeydown, true);
  if (protectedCallback) {
    protectedCallback.disabled = true;
    protectedCallback.type = "button";
    protectedCallback.setAttribute("aria-disabled", "true");
  }

  return () => {
    closeControls.forEach(control =>
      control.removeEventListener("click", close, true)
    );
    document.removeEventListener("keydown", onKeydown, true);
    modal.hidden = initiallyHidden;
    if (initiallyAriaHidden === null) modal.removeAttribute("aria-hidden");
    else modal.setAttribute("aria-hidden", initiallyAriaHidden);
    if (initiallyClosed === null)
      main.removeAttribute("data-local-modal-closed");
    else main.setAttribute("data-local-modal-closed", initiallyClosed);
  };
}

export function installBusinessControls(
  root: HTMLElement,
  context: BusinessControlContext
): Cleanup {
  installedRoots.get(root)?.();
  const detailsSelector = 'main[data-product-id="business-flow-details"]';
  const details = root.matches(detailsSelector)
    ? root
    : root.querySelector<HTMLElement>(detailsSelector);
  if (details) {
    const detailsStep = details.dataset.businessStep;
    const detailsCleanup =
      detailsStep === "cover" || detailsStep === "result"
        ? installBusinessCover(details, context)
        : detailsStep
          ? installBusinessCoverage(details, context)
          : installBusinessDetails(details, context);
    installedRoots.set(root, detailsCleanup);
    return () => {
      detailsCleanup();
      installedRoots.delete(root);
    };
  }
  const main = root.matches('main[data-product-id="business"]')
    ? root
    : root.querySelector<HTMLElement>('main[data-product-id="business"]');
  if (!main) return () => {};
  const cleanup =
    main.dataset.sourceTemplateRecovered === "true"
      ? installBusinessRecoveredScreen(main)
      : installBusinessLanding(main, context);
  installedRoots.set(root, cleanup);
  return () => {
    cleanup();
    installedRoots.delete(root);
  };
}
