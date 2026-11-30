import holderCountryData from "./visitor-holder-countries.json";
import { installLifeClassicDatepicker } from "./life-classic-datepicker";
import {
  startOfVisitorDay,
  type VisitorNormalLocale,
} from "./visitor-normal-form";
import {
  clearVisitorFlowHandoff,
  consumeVisitorFlowHandoff,
} from "./visitor-flow-context";
import type { VisitorFlowHandoff } from "./visitor-flow-context";
import {
  getVisitorQuotePreview,
  setVisitorQuoteHolder,
  wipeLocalVisitor,
  type LocalVisitorDetails,
} from "./visitor-quote-context";
import { isCompleteProductPhone } from "./source-phone-rules";
import {
  installVisitorPhoneCountries,
  type VisitorPhoneCountryPicker,
} from "./visitor-phone-countries";
import { installVisitorPhoneFocus } from "./visitor-phone-focus";
import {
  parseVisitorHolderDate,
  formatVisitorHolderDate,
  visitorHolderDefaultBirthDate,
  formatVisitorHolderDateEdit,
  parseVisitorHolderManualDate,
  formatVisitorHolderDateDisplay,
} from "./visitor-holder-date";
import {
  resetVisitorHolderGender,
  syncVisitorHolderGenderRadio,
  syncVisitorHolderInputFocus,
  syncVisitorHolderInputValid,
} from "./visitor-holder-native-state";
import {
  formatVisitorHolderPhone,
  formatVisitorHolderPhoneEdit,
  getVisitorHolderPhonePlaceholder,
  getVisitorHolderPhonePrefix,
  getVisitorHolderPhoneMask,
  isCompleteVisitorHolderPhone,
} from "./visitor-holder-phone";

export type VisitorHolderLocale = VisitorNormalLocale;

export type VisitorHolderControlContext = {
  locale: VisitorHolderLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
  initialVisitor?: LocalVisitorDetails | null;
  trip?: VisitorFlowHandoff | null;
  onValid?: (visitor: LocalVisitorDetails) => void;
  onBack?: () => void;
  contactsSource?: () => Pick<
    LocalVisitorDetails,
    "email" | "phone" | "phoneISO"
  > | null;
};

export type VisitorHolderCountry = {
  code: string;
  desc: string;
  iso: string;
  searchString: string;
  popularCountry: number;
};

type HolderCountryData = Record<
  VisitorHolderLocale,
  readonly VisitorHolderCountry[]
>;

type HolderFieldName =
  | "firstName"
  | "lastName"
  | "birthDate"
  | "passport"
  | "passportExpiryDate"
  | "country"
  | "email"
  | "phone";

type HolderField = HTMLInputElement;
type FieldSnapshot = {
  field: HolderField;
  value: string;
  checked: boolean;
  className: string;
  attributes: Map<string, string | null>;
};

type VisualSnapshot = {
  element: HTMLElement;
  className: string;
};

const sourceCountries = holderCountryData as HolderCountryData;
const excludedCountryCodes = new Set(["990", "992"]);
const holderInstalled = new WeakMap<HTMLElement, () => void>();
const HOLDER_FIELD_NAMES: readonly HolderFieldName[] = [
  "firstName",
  "lastName",
  "birthDate",
  "passport",
  "passportExpiryDate",
  "country",
  "email",
  "phone",
];
const snapshotAttributes = [
  "autocomplete",
  "data-private",
  "data-hj-suppress",
  "aria-disabled",
  "readonly",
  "maxlength",
  "required",
  "data-value",
  "data-country-code",
  "data-local-date-iso",
  "inputmode",
  "type",
  "dir",
  "placeholder",
  "aria-invalid",
  "aria-checked",
  "role",
  "aria-haspopup",
  "aria-expanded",
  "aria-controls",
] as const;
const COUNTRY_DROPDOWN_HEIGHT = 284;
const COUNTRY_DROPDOWN_WIDTH = 360;
let countryDropdownId = 0;

function positivePopularCountry(value: VisitorHolderCountry): number {
  return Number.isFinite(value.popularCountry) && value.popularCountry > 0
    ? value.popularCountry
    : 0;
}

function localeDescriptionCompare(
  left: VisitorHolderCountry,
  right: VisitorHolderCountry,
  locale: VisitorHolderLocale
): number {
  return left.desc.localeCompare(right.desc, locale);
}

/** Reproduce the source residence-country ordering without mutating the JSON import. */
export function sortVisitorHolderCountries(
  values: readonly VisitorHolderCountry[],
  locale: VisitorHolderLocale
): VisitorHolderCountry[] {
  const available = values.filter(
    country => !excludedCountryCodes.has(country.code)
  );
  const popular = available
    .filter(country => positivePopularCountry(country) > 0)
    .sort((left, right) => {
      const rankOrder =
        positivePopularCountry(left) - positivePopularCountry(right);
      return rankOrder || localeDescriptionCompare(left, right, locale);
    });
  const ordinary = available
    .filter(country => positivePopularCountry(country) === 0)
    .sort((left, right) => localeDescriptionCompare(left, right, locale));
  return [...popular, ...ordinary].map(country => ({ ...country }));
}

/** Return the local, source-backed residence catalogue for a locale. */
export function getVisitorHolderCountries(
  locale: VisitorHolderLocale
): VisitorHolderCountry[] {
  return sortVisitorHolderCountries(sourceCountries[locale], locale);
}

/** Search the source search string and localized description, retaining source order. */
export function filterVisitorHolderCountries(
  values: readonly VisitorHolderCountry[],
  query: string,
  locale: VisitorHolderLocale
): VisitorHolderCountry[] {
  void locale;
  const available = values.filter(
    country => !excludedCountryCodes.has(country.code)
  );
  const needle = query.toLowerCase();
  if (!needle) return available.map(country => ({ ...country }));
  const matches = available.filter(country =>
    country.searchString.toLowerCase().includes(needle)
  );
  return (
    matches.length
      ? matches
      : available.filter(country => country.desc.toLowerCase().includes(needle))
  ).map(country => ({ ...country }));
}

function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function isoDate(value: Date): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

/** The source holder DOB bound: today - 100 years + one day through today. */
export function visitorHolderBirthBounds(today = new Date()): {
  min: Date;
  max: Date;
} {
  const max = startOfDay(today);
  const min = new Date(max.getFullYear() - 100, max.getMonth(), max.getDate());
  min.setDate(min.getDate() + 1);
  return { min, max };
}

/** The source holder passport-expiry bound: today through 2070-01-01. */
export function visitorHolderPassportExpiryBounds(today = new Date()): {
  min: Date;
  max: Date;
} {
  return {
    min: startOfDay(today),
    max: new Date(2070, 0, 1),
  };
}

export function normalizeVisitorHolderName(value: string): string {
  return value.replace(/[^a-zA-Z ]/g, "").replace(/ {2,}/g, " ");
}

export function visitorHolderNameOnBlur(value: string): string {
  return normalizeVisitorHolderName(value).trim();
}

export function normalizeVisitorHolderPassport(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 20);
}

export function isValidVisitorHolderName(value: string): boolean {
  const normalized = visitorHolderNameOnBlur(value);
  return normalized.length > 0 && normalized.length <= 60;
}

export function isValidVisitorHolderPassport(value: string): boolean {
  const normalized = normalizeVisitorHolderPassport(value);
  return (
    normalized.length > 0 &&
    normalized.length <= 20 &&
    /^(\d+|(?=.*\d)[A-Z0-9]+)$/.test(normalized)
  );
}

export function isValidVisitorHolderDate(
  value: string,
  bounds: { min: Date; max: Date }
): boolean {
  const parsed = parseVisitorHolderDate(value);
  if (!parsed) return false;
  const date = startOfDay(parsed);
  return (
    date.getTime() >= bounds.min.getTime() &&
    date.getTime() <= bounds.max.getTime()
  );
}

export function isValidVisitorHolderEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function digitsOnly(value: string): string {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/\D/g, "");
}

/** Qatar uses the Visitors validator; other countries require only source mask completion. */
export function isValidVisitorHolderPhone(
  value: string,
  countryIso = "qa"
): boolean {
  if (countryIso.toLowerCase() === "qa")
    return isCompleteProductPhone("visitors", value);
  return isCompleteVisitorHolderPhone(value, countryIso);
}

export function visitorHolderLocalNotice(locale: VisitorHolderLocale): string {
  return locale === "ar"
    ? "هذه معاينة محلية فقط؛ لم يتم إرسال أو شراء أي وثيقة تأمين."
    : "This is a local preview only; no quote or insurance policy was submitted.";
}

function findMain(main: HTMLElement): HTMLElement | null {
  return main.matches(
    'main[data-original-flow-product="visitors"][data-product-id="visitors"][data-local-visitor-holder-info]'
  )
    ? main
    : null;
}

function nativeInput(
  main: HTMLElement,
  name: HolderFieldName
): HolderField | null {
  const wrapper = main.querySelector<HTMLElement>(
    `[data-native-widget="${name}"]`
  );
  if (!wrapper) return null;
  return wrapper.querySelector<HolderField>(`input[name="${name}"]`);
}

function nativeRadio(
  main: HTMLElement,
  widget: "male" | "female"
): HolderField | null {
  return main.querySelector<HolderField>(
    `[data-native-widget="${widget}"] input[type="radio"][name="gender"]`
  );
}

function fieldHost(main: HTMLElement, name: string): HTMLElement | null {
  return main.querySelector<HTMLElement>(`[data-native-widget="${name}"]`);
}

function sourceInputWrapper(field: HolderField): HTMLElement | null {
  return (
    field.closest<HTMLElement>(".ds-base-input__wrapper") ??
    field.closest<HTMLElement>(".ds-base-select") ??
    field.closest<HTMLElement>(".ds-base-calendar") ??
    field.closest<HTMLElement>("[data-native-widget]")
  );
}

function sourceInputLabel(field: HolderField): HTMLElement | null {
  return (
    sourceInputWrapper(field)?.querySelector<HTMLElement>(
      ".ds-base-input__label"
    ) ?? null
  );
}

function stopOwned(event: Event): void {
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation();
}

function setFilled(field: HolderField, filled: boolean): void {
  const wrapper = sourceInputWrapper(field);
  wrapper?.classList.toggle("ds-base-input__wrapper--filled", filled);
  field.classList.toggle("ds-base-input__field--filled", filled);
}

function setFocused(field: HolderField, focused: boolean): void {
  syncVisitorHolderInputFocus(field, focused);
}

function setError(
  main: HTMLElement,
  field: HolderField,
  message: string | null,
  errorKey: string,
  errorHost?: HTMLElement | null
): void {
  const gender = errorKey === "gender";
  const wrapper = errorHost ?? sourceInputWrapper(field);
  if (gender) {
    main
      .querySelectorAll<HTMLElement>(".radio-container .ds-base-radio-button")
      .forEach(label =>
        label.classList.toggle("ds-base-radio-button--error", Boolean(message))
      );
  } else {
    wrapper?.classList.toggle(
      "ds-base-input__wrapper--error",
      Boolean(message)
    );
    sourceInputLabel(field)?.classList.toggle(
      "ds-base-input__label--error",
      Boolean(message)
    );
  }
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
  const current = main.querySelector<HTMLElement>(
    `[data-local-visitor-holder-error-for="${errorKey}"]`
  );
  if (!message) {
    current?.remove();
    return;
  }
  const error =
    current ??
    (() => {
      const list = main.ownerDocument.createElement("ul");
      list.className = "ds-errors-list text-small-regular";
      list.setAttribute("data-v-71767c25", "");
      list.setAttribute("data-v-aef2441b", "");
      list.dataset.localVisitorHolderErrorFor = errorKey;
      const item = main.ownerDocument.createElement("li");
      item.className = "ds-errors-list__item";
      item.setAttribute("data-v-71767c25", "");
      item.dataset.test = "ErrorsListItem";
      list.append(item);
      if (gender) main.querySelector(".radio-container")?.after(list);
      else
        (
          field.closest<HTMLElement>(".ds-base-input") ??
          wrapper ??
          main
        ).append(list);
      return list;
    })();
  const item = error.querySelector(".ds-errors-list__item");
  if (item) item.textContent = message;
}

function snapshotField(field: HolderField): FieldSnapshot {
  return {
    field,
    value: field.value,
    checked: field.checked,
    className: field.className,
    attributes: new Map(
      snapshotAttributes.map(name => [name, field.getAttribute(name)])
    ),
  };
}

function restoreAttribute(
  field: HolderField,
  name: string,
  value: string | null
): void {
  if (value === null) field.removeAttribute(name);
  else field.setAttribute(name, value);
}

function prepareField(field: HolderField): void {
  field.disabled = false;
  field.readOnly = false;
  field.removeAttribute("aria-disabled");
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");
}

function makeCountryOption(
  document: Document,
  country: VisitorHolderCountry,
  index: number,
  selected: boolean
): HTMLButtonElement {
  const option = document.createElement("button");
  option.type = "button";
  option.className = `ds-base-dropdown__option ds-dropdown-option text-small-medium${selected ? " ds-dropdown-option--selected" : ""}`;
  option.dataset.localHolderCountry = country.code;
  option.dataset.test = `visitor-holder-country-${index}`;
  option.setAttribute("role", "option");
  option.setAttribute("aria-selected", String(selected));
  option.tabIndex = selected ? 0 : -1;
  const inner = document.createElement("span");
  inner.className = "ds-dropdown-option__inner";
  const label = document.createElement("span");
  label.className = "ds-dropdown-option__before-text";
  label.textContent = country.desc;
  inner.append(label);
  option.append(inner);
  return option;
}

function positionCountryDropdown(
  dropdown: HTMLElement,
  anchor: HTMLElement,
  locale: VisitorHolderLocale
): void {
  const view = dropdown.ownerDocument.defaultView;
  const width = view
    ? Math.min(COUNTRY_DROPDOWN_WIDTH, Math.max(0, view.innerWidth - 32))
    : COUNTRY_DROPDOWN_WIDTH;
  const rect = anchor.getBoundingClientRect();
  const viewportHeight = view?.innerHeight ?? 0;
  const top =
    viewportHeight > 0 &&
    rect.bottom + COUNTRY_DROPDOWN_HEIGHT > viewportHeight - 8
      ? Math.max(8, rect.top - COUNTRY_DROPDOWN_HEIGHT - 8)
      : rect.bottom + 8;
  const left =
    locale === "ar"
      ? Math.max(16, (view?.innerWidth ?? rect.right) - rect.right)
      : Math.max(16, rect.left);
  dropdown.style.position = "fixed";
  dropdown.style.zIndex = "10000";
  dropdown.style.top = `${top}px`;
  dropdown.style.width = `${width}px`;
  dropdown.style.maxHeight = `${COUNTRY_DROPDOWN_HEIGHT}px`;
  dropdown.style.insetInlineStart = `${Math.min(left, Math.max(16, (view?.innerWidth ?? width) - width - 16))}px`;
}

function updateCountryOptions(
  dropdown: HTMLElement,
  values: readonly VisitorHolderCountry[],
  selectedCode: string | null,
  document: Document
): void {
  const inner = dropdown.querySelector<HTMLElement>(".ds-base-dropdown__inner");
  if (!inner) return;
  inner.replaceChildren();
  values.forEach((country, index) =>
    inner.append(
      makeCountryOption(document, country, index, country.code === selectedCode)
    )
  );
}

function dateLabel(
  locale: VisitorHolderLocale,
  kind: "birth" | "expiry"
): string {
  if (locale === "ar")
    return kind === "birth"
      ? "اختيار تاريخ الميلاد"
      : "اختيار تاريخ انتهاء الجواز";
  return kind === "birth"
    ? "Date of birth picker"
    : "Passport expiry date picker";
}

function localizedFill(locale: VisitorHolderLocale): string {
  return locale === "ar" ? "املأ الحقل" : "Fill in the field";
}

function localizedInvalid(locale: VisitorHolderLocale, kind: string): string {
  if (kind === "country")
    return locale === "ar" ? "حدد بلد الإقامة" : "Select country of residence";
  if (kind === "expired")
    return locale === "ar"
      ? "جواز سفرك منتهي الصلاحية"
      : "Your passport expired";
  return locale === "ar" ? "تنسيق غير صالح" : "Invalid format";
}

/** VisitorsPhoneInput renders only the first source validator error. */
export function visitorHolderPhoneError(
  value: string,
  iso: string,
  locale: VisitorHolderLocale
): string | null {
  const mask = getVisitorHolderPhoneMask(iso);
  const digits = digitsOnly(value);
  if (!digits || (mask.prefixDigits && digits === mask.prefixDigits))
    return localizedFill(locale);
  if (iso.toLowerCase() === "qa" && digits.length !== 11)
    return locale === "ar"
      ? "يجب أن يتكون من 11 رقم"
      : "It has to consist of 11 digits";
  if (!isCompleteVisitorHolderPhone(value, iso))
    return locale === "ar" ? "رقم الجوال غير صحيح" : "Invalid phone number";
  if (
    iso.toLowerCase() === "qa" &&
    !/^\+974[3,5,6,7]/.test(value.replace(/\s/g, ""))
  )
    return locale === "ar"
      ? "يجب أن يبدأ رقم الجوال القطري بالرقم 3 ، 5 ، 6 ، 7"
      : "Qatar phone number must be start with 3, 5, 6, 7";
  return null;
}

/** Install the local-only Visitors holder controls on an already captured source page. */
export function installVisitorHolderControls(
  main: HTMLElement,
  context: VisitorHolderControlContext
): () => void {
  const handoff = consumeVisitorFlowHandoff(context.locale);
  holderInstalled.get(main)?.();
  const page = findMain(main);
  if (!page) return () => clearVisitorFlowHandoff();
  const holderPage = page as HTMLElement;

  // Trip choices stay public; personal values only cross the authorized local flow.
  const previousPreview =
    context.initialVisitor === undefined
      ? getVisitorQuotePreview(context.locale)
      : null;
  const initialVisitor =
    context.initialVisitor ?? previousPreview?.visitors[0] ?? null;
  const localTrip = context.trip ?? handoff ?? previousPreview?.trip ?? null;

  const fields = new Map<HolderFieldName, HolderField>();
  for (const name of HOLDER_FIELD_NAMES) {
    const field = nativeInput(page, name);
    if (!field) return () => clearVisitorFlowHandoff();
    fields.set(name, field);
  }
  const firstName = fields.get("firstName") as HolderField;
  const lastName = fields.get("lastName") as HolderField;
  const birthDate = fields.get("birthDate") as HolderField;
  const passport = fields.get("passport") as HolderField;
  const passportExpiryDate = fields.get("passportExpiryDate") as HolderField;
  const country = fields.get("country") as HolderField;
  const email = fields.get("email") as HolderField;
  const phone = fields.get("phone") as HolderField;
  const male = nativeRadio(page, "male");
  const female = nativeRadio(page, "female");
  const submit = page.querySelector<HTMLButtonElement>(
    "[data-local-visitor-holder-submit]"
  );
  const back = page.querySelector<HTMLElement>(
    "[data-local-visitor-holder-back]"
  );
  if (!male || !female || !submit || !back)
    return () => clearVisitorFlowHandoff();

  const fieldSnapshots = [...fields.values(), male, female].map(snapshotField);
  const visualSnapshots: VisualSnapshot[] = [];
  const allHosts = [
    ...HOLDER_FIELD_NAMES.map(name => fieldHost(page, name)),
    fieldHost(page, "male"),
    fieldHost(page, "female"),
  ].filter((element): element is HTMLElement => Boolean(element));
  for (const host of allHosts)
    visualSnapshots.push({ element: host, className: host.className });
  for (const radio of [male, female]) {
    const label = radio.closest<HTMLElement>(".ds-base-radio-button");
    if (label)
      visualSnapshots.push({ element: label, className: label.className });
  }
  for (const field of [...fields.values(), male, female]) {
    const wrapper = sourceInputWrapper(field);
    if (
      wrapper &&
      !visualSnapshots.some(snapshot => snapshot.element === wrapper)
    )
      visualSnapshots.push({ element: wrapper, className: wrapper.className });
    const label = sourceInputLabel(field);
    if (label && !visualSnapshots.some(snapshot => snapshot.element === label))
      visualSnapshots.push({ element: label, className: label.className });
  }

  const locale = context.locale;
  const document = page.ownerDocument;
  const countries = getVisitorHolderCountries(locale);
  let selectedCountryCode: string | null = null;
  let countryDropdown: HTMLDivElement | null = null;
  let countryHighlightedIndex = 0;
  let cleaned = false;
  const shownErrors = new Set<string>();
  let phonePicker: VisitorPhoneCountryPicker | null = null;
  let phoneFocusCleanup = () => {};
  const datepickerCleanups: Array<() => void> = [];

  const countryHost = fieldHost(page, "country");
  const phoneHost = fieldHost(page, "phone");
  const originalCountryOpen =
    countryHost?.getAttribute("data-local-dropdown-open") ?? null;
  const phoneFlag = phoneHost?.querySelector<HTMLImageElement>(
    ".ds-country-flag__icon"
  );
  const originalPhoneFlag = phoneFlag?.getAttribute("src") ?? null;
  const phonePlaceholder = phoneHost?.querySelector<HTMLElement>(
    ".ds-base-input__input-placeholder"
  );
  const originalPhonePlaceholder = phonePlaceholder?.innerHTML ?? "";
  if (phoneHost) phoneHost.classList.add("offer-visitors-prefill__phone");

  const setCountryValue = (value: VisitorHolderCountry | null) => {
    selectedCountryCode = value?.code ?? null;
    if (value) {
      country.value = value.desc;
      country.dataset.value = value.code;
      country.dataset.countryCode = value.code;
    } else {
      country.value = "";
      delete country.dataset.value;
      delete country.dataset.countryCode;
    }
    setFilled(country, Boolean(value));
    country.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const closeCountryDropdown = (restoreFocus = false) => {
    countryHost
      ?.querySelector(".ds-base-select__arrow")
      ?.classList.remove("ds-base-select__arrow--active");
    if (!countryDropdown) return;
    countryDropdown.remove();
    countryDropdown = null;
    countryHost?.setAttribute("data-local-dropdown-open", "false");
    country.setAttribute("aria-expanded", "false");
    if (shownErrors.has("country"))
      setError(
        holderPage,
        country,
        selectedCountryCode ? null : localizedInvalid(locale, "country"),
        "country"
      );
    if (restoreFocus) country.focus({ preventScroll: true });
  };

  const renderCountryDropdown = () => {
    if (!countryDropdown) return;
    const query = selectedCountryCode ? "" : country.value;
    const filtered = filterVisitorHolderCountries(countries, query, locale);
    countryHighlightedIndex = Math.max(
      0,
      Math.min(countryHighlightedIndex, filtered.length - 1)
    );
    updateCountryOptions(
      countryDropdown,
      filtered,
      selectedCountryCode,
      document
    );
    const options = Array.from(
      countryDropdown.querySelectorAll<HTMLButtonElement>(
        "[data-local-holder-country]"
      )
    );
    options.forEach((option, index) => {
      option.tabIndex = index === countryHighlightedIndex ? 0 : -1;
      option.classList.toggle(
        "ds-dropdown-option--highlighted",
        index === countryHighlightedIndex
      );
    });
  };

  const openCountryDropdown = () => {
    if (cleaned) return;
    if (countryDropdown) {
      renderCountryDropdown();
      return;
    }
    closeCountryDropdown();
    countryHost
      ?.querySelector(".ds-base-select__arrow")
      ?.classList.add("ds-base-select__arrow--active");
    setError(holderPage, country, null, "country");
    countryDropdown = document.createElement("div");
    countryDropdown.className = `ds-base-dropdown ds-base-dropdown--with-scroll ds-base-select__dropdown${locale === "ar" ? " ds-base-dropdown--rtl" : ""}`;
    countryDropdown.dataset.localHolderCountryDropdown = "true";
    countryDropdown.dataset.test = "visitor-holder-country-dropdown";
    countryDropdown.id = `visitor-holder-country-dropdown-${++countryDropdownId}`;
    countryDropdown.setAttribute("role", "listbox");
    countryDropdown.setAttribute(
      "aria-label",
      locale === "ar" ? "بلد الإقامة" : "Country of residence"
    );
    countryDropdown.setAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    const inner = document.createElement("div");
    inner.className = "ds-base-dropdown__inner";
    countryDropdown.append(inner);
    document.body.append(countryDropdown);
    country.setAttribute("aria-controls", countryDropdown.id);
    country.setAttribute("aria-expanded", "true");
    countryHost?.setAttribute("data-local-dropdown-open", "true");
    if ((document.defaultView?.innerWidth ?? 1024) <= 768)
      countryDropdown.classList.add("ds-base-dropdown--mobile");
    positionCountryDropdown(countryDropdown, countryHost ?? country, locale);
    renderCountryDropdown();
  };

  const chooseCountry = (code: string) => {
    const value = countries.find(candidate => candidate.code === code);
    if (!value) return;
    setCountryValue(value);
    closeCountryDropdown(true);
  };

  const moveCountryHighlight = (delta: number) => {
    const query = selectedCountryCode ? "" : country.value;
    const filtered = filterVisitorHolderCountries(countries, query, locale);
    if (!filtered.length) return;
    countryHighlightedIndex =
      (countryHighlightedIndex + delta + filtered.length) % filtered.length;
    renderCountryDropdown();
    countryDropdown
      ?.querySelectorAll<HTMLButtonElement>("[data-local-holder-country]")
      [countryHighlightedIndex]?.focus({ preventScroll: true });
  };

  const onCountryInput = () => {
    if (selectedCountryCode) {
      selectedCountryCode = null;
      delete country.dataset.value;
      delete country.dataset.countryCode;
    }
    countryHighlightedIndex = 0;
    openCountryDropdown();
    renderCountryDropdown();
    setFilled(country, Boolean(country.value));
  };

  const onCountryKeydown = (event: KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "Enter", "Escape"].includes(event.key))
      return;
    stopOwned(event);
    if (event.key === "Escape") {
      closeCountryDropdown(true);
      return;
    }
    if (!countryDropdown) openCountryDropdown();
    if (event.key === "ArrowDown") moveCountryHighlight(1);
    else if (event.key === "ArrowUp") moveCountryHighlight(-1);
    else {
      const option = countryDropdown?.querySelectorAll<HTMLButtonElement>(
        "[data-local-holder-country]"
      )[countryHighlightedIndex];
      if (option) chooseCountry(option.dataset.localHolderCountry ?? "");
    }
  };

  const onCountryDropdownClick = (event: MouseEvent) => {
    if (!countryDropdown) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const option = target.closest<HTMLButtonElement>(
      "[data-local-holder-country]"
    );
    if (!option || !countryDropdown.contains(option)) return;
    stopOwned(event);
    chooseCountry(option.dataset.localHolderCountry ?? "");
  };

  const onCountryDocumentKeydown = (event: KeyboardEvent) => {
    if (!countryDropdown) return;
    const target = event.target;
    if (!(target instanceof HTMLElement) || !countryDropdown.contains(target))
      return;
    if (event.key === "Escape") {
      stopOwned(event);
      closeCountryDropdown(true);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      stopOwned(event);
      moveCountryHighlight(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Enter") {
      const option = target.closest<HTMLButtonElement>(
        "[data-local-holder-country]"
      );
      if (option) {
        stopOwned(event);
        chooseCountry(option.dataset.localHolderCountry ?? "");
      }
    }
  };

  const onCountryDocumentClick = (event: MouseEvent) => {
    if (!countryDropdown) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (countryDropdown.contains(target) || countryHost?.contains(target))
      return;
    closeCountryDropdown();
  };

  const validForField = (field: HolderField): boolean => {
    switch (field.name) {
      case "firstName":
      case "lastName":
        return isValidVisitorHolderName(field.value);
      case "birthDate":
        return isValidVisitorHolderDate(
          field.value,
          visitorHolderBirthBounds()
        );
      case "passport":
        return isValidVisitorHolderPassport(field.value);
      case "passportExpiryDate":
        return isValidVisitorHolderDate(
          field.value,
          visitorHolderPassportExpiryBounds()
        );
      // Source pi receives the pristine-only country validity flag; local selections are not pristine.
      case "country":
        return false;
      case "email":
        return isValidVisitorHolderEmail(field.value);
      case "phone":
        return isValidVisitorHolderPhone(
          field.value,
          phonePicker?.selected().iso ?? "qa"
        );
      default:
        return false;
    }
  };

  const messageForField = (field: HolderField): string => {
    if (field === phone)
      return (
        visitorHolderPhoneError(
          field.value,
          phonePicker?.selected().iso ?? "qa",
          locale
        ) ?? ""
      );
    if (field === country) return localizedInvalid(locale, "country");
    if (!field.value.trim()) return localizedFill(locale);
    if (field === passportExpiryDate) {
      const date = parseVisitorHolderDate(field.value);
      if (date && date < visitorHolderPassportExpiryBounds().min)
        return localizedInvalid(locale, "expired");
    }
    return localizedInvalid(locale, "format");
  };

  const updateFieldState = (field: HolderField) => {
    const isPhone = field === phone;
    const iso = phonePicker?.selected().iso ?? "qa";
    const prefix = getVisitorHolderPhonePrefix(iso);
    setFilled(
      field,
      isPhone ? field.value.trim() !== prefix.trim() : Boolean(field.value)
    );
    const valid =
      field === country ? Boolean(selectedCountryCode) : validForField(field);
    if (shownErrors.has(field.name) && !(field === country && countryDropdown))
      setError(
        holderPage,
        field,
        valid ? null : messageForField(field),
        field.name
      );
    syncVisitorHolderInputValid(
      field,
      isPhone
        ? isCompleteVisitorHolderPhone(field.value, iso)
        : valid && field !== country
    );
    if (!isPhone) return;
    const wrapper = sourceInputWrapper(phone);
    const mask = wrapper?.querySelector<HTMLElement>(
      ".ds-base-input__input-placeholder"
    );
    if (!mask) return;
    phone.placeholder = " ";
    phone.type = "text";
    phone.inputMode = "numeric";
    phone.dir = "ltr";
    const display = getVisitorHolderPhonePlaceholder(iso);
    const codeLength = getVisitorHolderPhoneMask(iso).callingCode.length;
    if (mask.dataset.localHolderPhoneMask !== display) {
      mask.replaceChildren();
      for (const character of display) {
        const letter = document.createElement("span");
        letter.className = `ds-base-input__input-placeholder-letter ds-base-phone-input__code-${codeLength}`;
        letter.setAttribute("data-v-aef2441b", "");
        letter.textContent = character;
        mask.append(letter);
      }
      mask.dataset.localHolderPhoneMask = display;
    }
    phone.classList.toggle(
      "ds-base-input__field--only-placeholder",
      field.value.trim() === prefix.trim()
    );
    mask
      .querySelectorAll<HTMLElement>(".ds-base-input__input-placeholder-letter")
      .forEach((letter, index) =>
        letter.classList.toggle(
          "ds-base-input__input-placeholder-letter--hidden",
          index < phone.value.length
        )
      );
  };

  const onInput = (field: HolderFieldName) => {
    const input = fields.get(field);
    if (!input) return;
    if (field === "firstName" || field === "lastName") {
      input.value = normalizeVisitorHolderName(input.value).slice(0, 60);
    } else if (field === "passport") {
      input.value = normalizeVisitorHolderPassport(input.value);
    } else if (field === "birthDate" || field === "passportExpiryDate") {
      const existingDate = parseVisitorHolderDate(input.value);
      const editing = sourceInputWrapper(input)?.classList.contains(
        "ds-base-input__wrapper--focus"
      );
      if (editing && existingDate && /[A-Za-z\u0600-\u06ff]/.test(input.value))
        input.value = formatVisitorHolderDate(existingDate);
      if (editing || !existingDate) {
        const edit = formatVisitorHolderDateEdit(
          input.value,
          input.selectionStart ?? input.value.length,
          input.selectionEnd ?? input.value.length
        );
        input.value = edit.value;
        input.setSelectionRange(edit.start, edit.end);
      }
      const parsed =
        parseVisitorHolderManualDate(input.value) ??
        (!editing ? parseVisitorHolderDate(input.value) : null);
      if (parsed) input.dataset.localDateIso = isoDate(parsed);
      else delete input.dataset.localDateIso;
    } else if (field === "phone") {
      const edit = formatVisitorHolderPhoneEdit(
        input.value,
        phonePicker?.selected().iso ?? "qa",
        input.selectionStart ?? input.value.length,
        input.selectionEnd ?? input.value.length
      );
      input.value = edit.value;
      input.setSelectionRange(edit.start, edit.end);
    }
    updateFieldState(input);
  };

  const onBlur = (field: HolderFieldName) => {
    const input = fields.get(field);
    if (!input) return;
    if (field === "firstName" || field === "lastName")
      input.value = visitorHolderNameOnBlur(input.value).slice(0, 60);
    if (field === "birthDate" || field === "passportExpiryDate") {
      const date = parseVisitorHolderDate(input.value);
      if (date) input.value = formatVisitorHolderDateDisplay(date, locale);
      input.placeholder = " ";
      if (input.value && !date) {
        shownErrors.add(field);
        setError(holderPage, input, localizedInvalid(locale, "date"), field);
      }
    }
    updateFieldState(input);
  };

  const listeners: Array<{
    target: EventTarget;
    type: string;
    listener: EventListener;
    capture?: boolean;
  }> = [];
  const listen = (
    target: EventTarget,
    type: string,
    listener: EventListener,
    capture = true
  ) => {
    target.addEventListener(type, listener, capture);
    listeners.push({ target, type, listener, capture });
  };

  for (const name of HOLDER_FIELD_NAMES) {
    const field = fields.get(name) as HolderField;
    listen(field, "input", () => onInput(name));
    listen(field, "change", () => onInput(name));
    listen(field, "focus", () => {
      setFocused(field, true);
      if (name === "phone") {
        shownErrors.delete("phone");
        setError(holderPage, field, null, "phone");
      }
      if (name === "birthDate" || name === "passportExpiryDate") {
        const date = parseVisitorHolderDate(field.value);
        if (date) field.value = formatVisitorHolderDate(date);
        field.placeholder = "DD/MM/YYYY";
      }
      updateFieldState(field);
    });
    listen(field, "blur", () => {
      setFocused(field, false);
      onBlur(name);
    });
  }
  listen(phone, "keydown", ((event: KeyboardEvent) => {
    const prefix = getVisitorHolderPhonePrefix(
      phonePicker?.selected().iso ?? "qa"
    ).length;
    const start = phone.selectionStart ?? prefix;
    const end = phone.selectionEnd ?? start;
    if (
      (event.key === "Backspace" && start <= prefix && end <= prefix) ||
      (event.key === "Delete" && start < prefix && end <= prefix)
    ) {
      event.preventDefault();
      phone.setSelectionRange(prefix, prefix);
    }
  }) as EventListener);
  listen(country, "keydown", onCountryKeydown as EventListener);
  listen(country, "input", onCountryInput);
  listen(document, "click", onCountryDocumentClick as EventListener);
  listen(document, "click", onCountryDropdownClick as EventListener, true);
  listen(document, "keydown", onCountryDocumentKeydown as EventListener, true);
  const repositionCountryDropdown = () => {
    if (countryDropdown)
      positionCountryDropdown(countryDropdown, countryHost ?? country, locale);
  };
  if (document.defaultView) {
    listen(document.defaultView, "scroll", repositionCountryDropdown, true);
    listen(document.defaultView, "resize", repositionCountryDropdown, false);
  }

  const onRadioChange = () => {
    syncVisitorHolderGenderRadio(male);
    syncVisitorHolderGenderRadio(female);
    if (male.checked || female.checked)
      setError(holderPage, male, null, "gender");
  };
  listen(male, "change", onRadioChange);
  listen(female, "change", onRadioChange);

  const onMainClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const submitTarget = target.closest("[data-local-visitor-holder-submit]");
    if (submitTarget && page.contains(submitTarget)) {
      stopOwned(event);
      submitLocal();
      return;
    }
    const backTarget = target.closest("[data-local-visitor-holder-back]");
    if (backTarget && page.contains(backTarget)) {
      stopOwned(event);
      closeCountryDropdown();
      if (context.onBack) context.onBack();
      else context.navigate(`/${locale}/visitors`);
      return;
    }
    if (countryHost?.contains(target)) {
      stopOwned(event);
      country.focus({ preventScroll: true });
      openCountryDropdown();
      return;
    }
    if (
      target.closest(
        ".ds-country-select, [data-local-holder-country-dropdown], [data-local-datepicker], [data-local-date-picker], [data-local-visitor-holder-error-for]"
      )
    )
      return;
    const host = target.closest<HTMLElement>("[data-native-widget]");
    if (!host || !page.contains(host) || host === phoneHost) return;
    const field = host.querySelector<HolderField>("input:not([type=radio])");
    if (field && target !== field) field.focus({ preventScroll: true });
  };
  listen(holderPage, "click", onMainClick as EventListener, true);

  const birthBounds = visitorHolderBirthBounds();
  const expiryBounds = visitorHolderPassportExpiryBounds();
  prepareField(firstName);
  prepareField(lastName);
  prepareField(birthDate);
  prepareField(passport);
  prepareField(passportExpiryDate);
  prepareField(country);
  prepareField(email);
  prepareField(phone);
  prepareField(male);
  prepareField(female);
  resetVisitorHolderGender(male, female);
  const syncTitle = () => {
    const mobile = (document.defaultView?.innerWidth ?? 1280) <= 568;
    const title = holderPage.querySelector(".base-card__title");
    title?.classList.toggle("heading-2", !mobile);
    title?.classList.toggle("heading-3", mobile);
  };
  syncTitle();
  if (document.defaultView)
    listen(document.defaultView, "resize", syncTitle, false);
  firstName.maxLength = 60;
  lastName.maxLength = 60;
  passport.maxLength = 20;
  phone.required = true;
  country.readOnly = false;
  country.setAttribute("aria-haspopup", "listbox");
  country.setAttribute("aria-expanded", "false");
  country.setAttribute("role", "combobox");
  if (
    !country.value ||
    !countries.some(item => item.code === country.dataset.value)
  )
    setCountryValue(null);

  const initialPhone = phone.value;
  phone.value = formatVisitorHolderPhone(initialPhone, "qa");

  const phoneSelectChanged = () => {
    phone.value = getVisitorHolderPhonePrefix(
      phonePicker?.selected().iso ?? "qa"
    );
    updateFieldState(phone);
  };
  phonePicker = installVisitorPhoneCountries(
    page,
    locale,
    phone,
    phoneSelectChanged,
    initialVisitor?.phoneISO
  );
  if (phoneHost)
    phoneFocusCleanup = installVisitorPhoneFocus(
      phone,
      phoneHost,
      () =>
        getVisitorHolderPhonePrefix(phonePicker?.selected().iso ?? "qa").length
    );

  const datePickerFor = (
    field: HolderField,
    bounds: { min: Date; max: Date },
    kind: "birth" | "expiry"
  ) =>
    installLifeClassicDatepicker(
      field.closest<HTMLElement>("[data-native-widget]") ?? page,
      field,
      {
        locale,
        scopeSelector: "[data-native-widget]",
        bounds,
        defaultDate:
          kind === "birth" ? visitorHolderDefaultBirthDate() : bounds.min,
        parse: value => parseVisitorHolderDate(value),
        format: value => formatVisitorHolderDate(value),
        calendarLabel: dateLabel(locale, kind),
        viewportBottom: () => document.defaultView?.innerHeight,
      }
    );
  datepickerCleanups.push(datePickerFor(birthDate, birthBounds, "birth"));
  datepickerCleanups.push(
    datePickerFor(passportExpiryDate, expiryBounds, "expiry")
  );

  const focusFirstInvalid = (invalid: HolderField | null) => {
    invalid?.focus({ preventScroll: true });
  };

  function submitLocal(): void {
    let firstInvalid: HolderField | null = null;
    const fill = localizedFill(locale);
    const check = (
      field: HolderField,
      valid: boolean,
      message: string,
      key: string,
      errorHost?: HTMLElement | null
    ) => {
      shownErrors.add(key);
      setError(holderPage, field, valid ? null : message, key, errorHost);
      if (field.type !== "radio")
        syncVisitorHolderInputValid(
          field,
          field === phone
            ? isCompleteVisitorHolderPhone(
                field.value,
                phonePicker?.selected().iso ?? "qa"
              )
            : valid && field !== country
        );
      if (!valid && !firstInvalid) firstInvalid = field;
    };

    check(
      firstName,
      isValidVisitorHolderName(firstName.value),
      fill,
      "firstName"
    );
    check(lastName, isValidVisitorHolderName(lastName.value), fill, "lastName");
    check(
      birthDate,
      isValidVisitorHolderDate(birthDate.value, birthBounds),
      messageForField(birthDate),
      "birthDate"
    );
    const genderHost =
      holderPage.querySelector<HTMLElement>(".radio-container");
    const hasGender = male!.checked || female!.checked;
    check(male!, hasGender, fill, "gender", genderHost);
    check(
      passport,
      isValidVisitorHolderPassport(passport.value),
      messageForField(passport),
      "passport"
    );
    check(
      passportExpiryDate,
      isValidVisitorHolderDate(passportExpiryDate.value, expiryBounds),
      messageForField(passportExpiryDate),
      "passportExpiryDate"
    );
    check(
      country,
      Boolean(
        selectedCountryCode &&
          countries.some(item => item.code === selectedCountryCode)
      ),
      localizedInvalid(locale, "country"),
      "country"
    );
    check(
      email,
      isValidVisitorHolderEmail(email.value),
      email.value.trim() ? localizedInvalid(locale, "email") : fill,
      "email"
    );
    const sharedContacts = context.contactsSource?.();
    const selectedPhone =
      sharedContacts?.phoneISO ?? phonePicker?.selected().iso ?? "qa";
    check(
      phone,
      isValidVisitorHolderPhone(
        sharedContacts?.phone ?? phone.value,
        selectedPhone
      ),
      messageForField(phone),
      "phone"
    );
    if (firstInvalid) {
      focusFirstInvalid(firstInvalid);
      return;
    }
    const visitor: LocalVisitorDetails = {
      firstName: firstName.value.trim(),
      lastName: lastName.value.trim(),
      birthDate: isoDate(parseVisitorHolderDate(birthDate.value)!),
      gender: female!.checked ? "female" : "male",
      passport: passport.value.trim(),
      passportExpiryDate: isoDate(
        parseVisitorHolderDate(passportExpiryDate.value)!
      ),
      countryCode: selectedCountryCode ?? "",
      countryName: country.value,
      nationalityCode:
        initialVisitor?.nationalityCode ??
        localTrip?.nationalityCountryCode ??
        "",
      nationalityName:
        initialVisitor?.nationalityName ?? localTrip?.nationalityName ?? "",
      email: email.value.trim(),
      phone: phone.value,
      phoneISO: selectedPhone,
      relationshipCode: initialVisitor?.relationshipCode ?? "",
      relationshipName: initialVisitor?.relationshipName ?? "",
    };
    if (context.onValid) context.onValid(visitor);
    else {
      setVisitorQuoteHolder(locale, localTrip, visitor);
      context.navigate(`/${locale}/visitors/quote`);
    }
    wipeLocalVisitor(visitor);
  }

  if (initialVisitor) {
    firstName.value = initialVisitor.firstName;
    lastName.value = initialVisitor.lastName;
    for (const [field, raw] of [
      [birthDate, initialVisitor.birthDate],
      [passportExpiryDate, initialVisitor.passportExpiryDate],
    ] as const) {
      const date = parseVisitorHolderDate(raw);
      field.value = date ? formatVisitorHolderDateDisplay(date, locale) : "";
    }
    passport.value = initialVisitor.passport;
    email.value = initialVisitor.email;
    setCountryValue(
      countries.find(item => item.code === initialVisitor.countryCode) ?? null
    );
    phone.value = formatVisitorHolderPhone(
      initialVisitor.phone,
      initialVisitor.phoneISO
    );
    male.checked = initialVisitor.gender === "male";
    female.checked = initialVisitor.gender === "female";
  }
  for (const field of fields.values()) updateFieldState(field);
  onRadioChange();
  holderInstalled.set(page, cleanup);

  function cleanup(): void {
    if (cleaned) return;
    cleaned = true;
    datepickerCleanups.forEach(cleanupDatepicker => cleanupDatepicker());
    phoneFocusCleanup();
    phonePicker?.cleanup();
    phonePicker = null;
    closeCountryDropdown();
    for (const { target, type, listener, capture } of listeners)
      target.removeEventListener(type, listener, capture);
    for (const snapshot of fieldSnapshots) {
      snapshot.field.value = "";
      snapshot.field.checked = false;
      snapshot.field.className = snapshot.className;
      for (const [name, value] of snapshot.attributes)
        restoreAttribute(snapshot.field, name, value);
    }
    for (const snapshot of visualSnapshots)
      snapshot.element.className = snapshot.className;
    holderPage
      .querySelectorAll(
        "[data-local-holder-valid-icon], [data-local-holder-valid-slot]"
      )
      .forEach(element => element.remove());
    shownErrors.clear();
    previousPreview?.visitors.forEach(wipeLocalVisitor);
    if (initialVisitor) wipeLocalVisitor(initialVisitor);
    if (countryHost) {
      if (originalCountryOpen === null)
        countryHost.removeAttribute("data-local-dropdown-open");
      else
        countryHost.setAttribute(
          "data-local-dropdown-open",
          originalCountryOpen
        );
    }
    if (phoneFlag) {
      if (originalPhoneFlag === null) phoneFlag.removeAttribute("src");
      else phoneFlag.setAttribute("src", originalPhoneFlag);
    }
    if (phonePlaceholder) {
      phonePlaceholder.innerHTML = originalPhonePlaceholder;
      delete phonePlaceholder.dataset.localHolderPhoneMask;
    }
    holderPage
      .querySelectorAll<HTMLElement>("[data-local-visitor-holder-error-for]")
      .forEach(error => error.remove());
    clearVisitorFlowHandoff();
    if (holderInstalled.get(holderPage) === cleanup)
      holderInstalled.delete(holderPage);
  }

  return cleanup;
}

export {
  updateCountryOptions as renderVisitorHolderCountryOptions,
  positionCountryDropdown as positionVisitorHolderCountryDropdown,
};

export const __visitorHolderControlsTest = {
  digitsOnly,
  excludedCountryCodes,
  isoDate,
  positivePopularCountry,
  startOfDay,
};
