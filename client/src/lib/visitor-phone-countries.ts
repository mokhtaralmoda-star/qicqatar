import countryData from "./visitor-phone-countries.json";
import { formatProductPhone } from "./source-phone-rules";

export type VisitorPhoneLocale = "ar" | "en";

export type VisitorPhoneCountry = {
  iso: string;
  name: string;
  callingCode: string;
  flag: string;
};

export type VisitorPhoneCountryPicker = {
  cleanup: () => void;
  selected: () => { iso: string; callingCode: string };
  format: (value: string) => string;
  setCountry: (iso: string, value: string) => void;
};

/**
 * The source capture is QA first, followed by the remaining countries in the
 * public dropdown order. The JSON is local and contains local flag paths.
 */
export const visitorPhoneCountries: readonly VisitorPhoneCountry[] =
  countryData as VisitorPhoneCountry[];

const DEFAULT_ISO = "qa";
const DROPDOWN_HEIGHT = 246;
const DROPDOWN_WIDTH = 284;
const DROPDOWN_Z_INDEX = "10000";
const COUNTRY_DROPDOWN_TEST_ID =
  "visitors-prefill-phone-country-select-dropdown";
const SVG_NS = "http://www.w3.org/2000/svg";
let dropdownId = 0;

const installedByMain = new WeakMap<HTMLElement, () => void>();
const selectedByMain = new WeakMap<HTMLElement, VisitorPhoneCountry>();
const pickersByMain = new WeakMap<HTMLElement, VisitorPhoneCountryPicker>();

export function getVisitorPhoneCountryISO(main: HTMLElement): string {
  return selectedByMain.get(main)?.iso ?? DEFAULT_ISO;
}

/** Local same-contact toggle; synchronizes the source flag, formatter and value. */
export function syncVisitorPhoneCountry(
  main: HTMLElement,
  iso: string,
  value: string
): void {
  pickersByMain.get(main)?.setCountry(iso, value);
}

function normalizeDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/\D/g, "");
}

function countryDigits(country: VisitorPhoneCountry): string {
  return normalizeDigits(country.callingCode);
}

function sourcePrefixedValue(value: string): boolean {
  return /^\s*(?:\+|00)/.test(value);
}

/**
 * Keep Qatar on the existing source formatter. For every other country this
 * is display-only prefixing: no length, mobile-range, or validity check is
 * inferred from the public country list.
 */
export function formatVisitorPhoneForCountry(
  country: VisitorPhoneCountry,
  value: string
): string {
  if (country.iso === DEFAULT_ISO) return formatProductPhone("visitors", value);

  const digits = normalizeDigits(value);
  if (!digits) return "";

  const prefix = countryDigits(country);
  const nationalDigits =
    sourcePrefixedValue(value) && digits.startsWith(prefix)
      ? digits.slice(prefix.length)
      : digits;
  return nationalDigits ? `${country.callingCode} ${nationalDigits}` : "";
}

function element<K extends keyof HTMLElementTagNameMap>(
  document: Document,
  tag: K,
  className?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function selectedCheck(document: Document): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("xmlns", SVG_NS);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("width", "24");
  svg.setAttribute("height", "24");
  svg.style.display = "inline-block";
  svg.style.minWidth = "24px";
  svg.style.minHeight = "24px";

  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("fill-rule", "evenodd");
  path.setAttribute("clip-rule", "evenodd");
  path.setAttribute(
    "d",
    "M18.2071 7.29289C18.5976 7.68342 18.5976 8.31658 18.2071 8.70711L11.2071 15.7071C10.8166 16.0976 10.1834 16.0976 9.79289 15.7071L5.79289 11.7071C5.40237 11.3166 5.40237 10.6834 5.79289 10.2929C6.18342 9.90237 6.81658 9.90237 7.20711 10.2929L10.5 13.5858L16.7929 7.29289C17.1834 6.90237 17.8166 6.90237 18.2071 7.29289Z"
  );
  path.setAttribute("fill", "#6568F4");
  svg.append(path);
  return svg;
}

function flag(
  document: Document,
  country: VisitorPhoneCountry
): HTMLDivElement {
  const wrapper = element(document, "div", "ds-country-flag");
  wrapper.append(element(document, "div", "ds-country-flag__border"));
  const image = element(document, "img", "ds-country-flag__icon");
  image.src = country.flag;
  image.alt = "";
  image.setAttribute("aria-hidden", "true");
  wrapper.append(image);
  return wrapper;
}

function option(
  document: Document,
  country: VisitorPhoneCountry,
  index: number,
  selected: boolean
): HTMLDivElement {
  const row = element(
    document,
    "div",
    `ds-dropdown-option text-small-medium ds-base-dropdown__option${
      selected ? " ds-dropdown-option--selected" : ""
    }`
  );
  row.dataset.test = `DropdownOptionQC-${index}`;
  row.dataset.localCountryIso = country.iso;
  row.setAttribute("role", "option");
  row.setAttribute("aria-selected", String(selected));
  row.tabIndex = 0;

  const inner = element(document, "span", "ds-dropdown-option__inner");
  const beforeText = element(
    document,
    "div",
    "ds-dropdown-option__before-text"
  );
  const content = element(
    document,
    "div",
    "ds-country-select__dropdown-content text-regular"
  );
  content.append(flag(document, country));
  const code = element(document, "span", "ds-country-select__dropdown-code");
  code.textContent = ` ${country.callingCode}`;
  content.append(code);
  beforeText.append(content);

  const afterText = element(document, "div", "ds-dropdown-option__after-text");
  if (selected) afterText.append(selectedCheck(document));
  else
    afterText.append(
      element(document, "div", "ds-dropdown-option__icon-placeholder")
    );

  inner.append(beforeText, document.createTextNode(country.name), afterText);
  row.append(inner);
  return row;
}

function findCountry(iso: string): VisitorPhoneCountry {
  return (
    visitorPhoneCountries.find(country => country.iso === iso) ??
    visitorPhoneCountries.find(country => country.iso === DEFAULT_ISO) ??
    visitorPhoneCountries[0] ?? {
      iso: DEFAULT_ISO,
      name: "Qatar",
      callingCode: "+974",
      flag: "",
    }
  );
}

function updateTrigger(
  trigger: HTMLElement,
  country: VisitorPhoneCountry,
  locale: VisitorPhoneLocale
): void {
  const image = trigger.querySelector<HTMLImageElement>(
    ".ds-country-select__flag img.ds-country-flag__icon"
  );
  if (image) image.src = country.flag;
  trigger.dataset.localCountryIso = country.iso;
  trigger.setAttribute(
    "aria-label",
    locale === "ar" ? "اختيار الدولة" : "Choose country"
  );
  trigger.title = `${country.name} ${country.callingCode}`;
}

function updatePlaceholderTemplate(
  input: HTMLInputElement,
  country: VisitorPhoneCountry
): void {
  const phone = input.closest<HTMLElement>(".offer-visitors-prefill__phone");
  const template = phone?.querySelector<HTMLElement>(
    ".ds-base-input__input-placeholder"
  );
  const display = `${country.callingCode} 0000 0000`;
  input.placeholder = display;
  if (!template) return;

  const document = input.ownerDocument;
  template.replaceChildren();
  for (const character of display) {
    const letter = element(
      document,
      "span",
      "ds-base-input__input-placeholder-letter ds-base-phone-input__code-4"
    );
    letter.textContent = character;
    template.append(letter);
  }
}

function setDropdownPosition(
  dropdown: HTMLElement,
  anchor: HTMLElement,
  locale: VisitorPhoneLocale
): void {
  const window = dropdown.ownerDocument.defaultView;
  const rect = anchor.getBoundingClientRect();
  const scrollX = window?.scrollX ?? 0;
  const scrollY = window?.scrollY ?? 0;
  const viewportWidth = window?.innerWidth ?? 0;
  const viewportHeight = window?.innerHeight ?? 0;
  const narrow = viewportWidth > 0 && viewportWidth < DROPDOWN_WIDTH + 32;
  const width = narrow
    ? Math.max(0, Math.min(DROPDOWN_WIDTH, viewportWidth - 32))
    : DROPDOWN_WIDTH;
  const rightInset = viewportWidth - rect.right + scrollX;
  const ltrStart = Math.max(16 + scrollX, rect.left + scrollX);
  const rtlStart = Math.max(16 + scrollX, rightInset);
  const maxStart = Math.max(16 + scrollX, viewportWidth + scrollX - width - 16);
  const start = Math.min(locale === "ar" ? rtlStart : ltrStart, maxStart);

  let top = rect.bottom + scrollY;
  if (
    viewportHeight > 0 &&
    top + DROPDOWN_HEIGHT > scrollY + viewportHeight - 8 &&
    rect.top - DROPDOWN_HEIGHT >= 8
  ) {
    top = rect.top + scrollY - DROPDOWN_HEIGHT;
  }

  dropdown.style.top = `${top}px`;
  dropdown.style.width = `${width}px`;
  dropdown.style.setProperty("inset-inline-start", `${start}px`);
}

function snapshotAttributes(
  node: HTMLElement,
  names: readonly string[]
): Map<string, string | null> {
  return new Map(names.map(name => [name, node.getAttribute(name)]));
}

function restoreAttributes(
  node: HTMLElement,
  snapshot: Map<string, string | null>
): void {
  for (const [name, value] of snapshot) {
    if (value === null) node.removeAttribute(name);
    else node.setAttribute(name, value);
  }
}

/**
 * Install the bounded, local-only visitors phone country picker on the public
 * prefill control. The dropdown is portalled to body so the hero cannot clip
 * it; all country values remain in DOM/module memory only.
 */
export function installVisitorPhoneCountries(
  main: HTMLElement,
  locale: VisitorPhoneLocale,
  input: HTMLInputElement,
  onSelect: () => void,
  initialISO?: string
): VisitorPhoneCountryPicker {
  installedByMain.get(main)?.();

  const document = main.ownerDocument;
  const phone = input.closest<HTMLElement>(".offer-visitors-prefill__phone");
  const trigger =
    phone?.querySelector<HTMLElement>(".ds-country-select") ??
    main.querySelector<HTMLElement>(
      ".offer-visitors-prefill__phone .ds-country-select"
    );

  let selectedCountry = initialISO
    ? findCountry(initialISO.toLowerCase())
    : (selectedByMain.get(main) ?? findCountry(DEFAULT_ISO));
  selectedByMain.set(main, selectedCountry);

  const noOp: VisitorPhoneCountryPicker = {
    cleanup: () => {},
    selected: () => ({
      iso: selectedCountry.iso,
      callingCode: selectedCountry.callingCode,
    }),
    format: value => formatVisitorPhoneForCountry(selectedCountry, value),
    setCountry: () => {},
  };

  if (!trigger) return noOp;

  const attributeSnapshot = snapshotAttributes(trigger, [
    "role",
    "tabindex",
    "aria-haspopup",
    "aria-expanded",
    "aria-controls",
    "aria-label",
    "title",
    "data-local-country-iso",
  ]);
  const triggerTabIndex = trigger.tabIndex;
  const anchor =
    input.closest<HTMLElement>(".ds-base-input__wrapper") ?? phone ?? input;
  let dropdown: HTMLDivElement | null = null;
  let cleaned = false;
  let open = false;
  const dropdownElementId = `visitor-phone-country-dropdown-${++dropdownId}`;

  updateTrigger(trigger, selectedCountry, locale);
  updatePlaceholderTemplate(input, selectedCountry);
  trigger.setAttribute("role", "button");
  trigger.tabIndex = 0;
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-controls", dropdownElementId);
  trigger.setAttribute("aria-expanded", "false");

  const close = () => {
    trigger
      .querySelector(".ds-country-select-arrow")
      ?.classList.remove("ds-country-select-arrow--active");
    if (!dropdown) {
      open = false;
      trigger.setAttribute("aria-expanded", "false");
      return;
    }
    dropdown.remove();
    dropdown = null;
    open = false;
    trigger.setAttribute("aria-expanded", "false");
  };

  const choose = (iso: string) => {
    const country = visitorPhoneCountries.find(
      candidate => candidate.iso === iso
    );
    if (!country) return;
    selectedCountry = country;
    selectedByMain.set(main, country);
    updateTrigger(trigger, country, locale);
    updatePlaceholderTemplate(input, country);
    close();

    // A country change never carries the previous national digits across.
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus({ preventScroll: true });
    onSelect();
  };

  const openDropdown = () => {
    if (cleaned || open || input.disabled) return;
    const menu = element(
      document,
      "div",
      "ds-base-dropdown ds-base-dropdown--with-scroll ds-country-select__dropdown"
    );
    menu.id = dropdownElementId;
    menu.dataset.test = COUNTRY_DROPDOWN_TEST_ID;
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-label", locale === "ar" ? "الدولة" : "Country");
    menu.setAttribute("dir", locale === "ar" ? "rtl" : "ltr");
    menu.style.setProperty("--v2afba2a6", `${DROPDOWN_HEIGHT}px`);
    menu.style.width = `${DROPDOWN_WIDTH}px`;
    menu.style.height = `${DROPDOWN_HEIGHT}px`;
    menu.style.position = "absolute";
    menu.style.zIndex = DROPDOWN_Z_INDEX;
    setDropdownPosition(menu, anchor, locale);

    const inner = element(document, "div", "ds-base-dropdown__inner");
    visitorPhoneCountries.forEach((country, index) => {
      inner.append(
        option(document, country, index, country.iso === selectedCountry.iso)
      );
    });
    menu.append(inner);
    document.body.append(menu);
    dropdown = menu;
    open = true;
    trigger
      .querySelector(".ds-country-select-arrow")
      ?.classList.add("ds-country-select-arrow--active");
    trigger.setAttribute("aria-expanded", "true");
    const selectedOption = Array.from(
      menu.querySelectorAll<HTMLElement>("[data-local-country-iso]")
    ).find(
      optionNode => optionNode.dataset.localCountryIso === selectedCountry.iso
    );
    selectedOption?.scrollIntoView?.({ block: "nearest" });
  };

  const toggle = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    if (open) close();
    else openDropdown();
  };

  const onTriggerKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      if (open) {
        event.preventDefault();
        close();
      }
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    event.stopPropagation();
    if (open) close();
    else openDropdown();
  };

  const onDocumentClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (trigger.contains(target) || dropdown?.contains(target)) return;
    close();
  };

  const onDocumentKeydown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
      trigger.focus({ preventScroll: true });
    }
  };

  const onDropdownClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const row = target.closest<HTMLElement>("[data-local-country-iso]");
    if (!row || !dropdown?.contains(row)) return;
    event.preventDefault();
    event.stopPropagation();
    choose(row.dataset.localCountryIso ?? "");
  };

  const onDropdownKeydown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const row = target.closest<HTMLElement>("[data-local-country-iso]");
    if (!row || !dropdown?.contains(row)) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    choose(row.dataset.localCountryIso ?? "");
  };

  trigger.addEventListener("click", toggle, true);
  trigger.addEventListener("keydown", onTriggerKeydown, true);
  document.addEventListener("click", onDocumentClick);
  document.addEventListener("keydown", onDocumentKeydown);
  document.addEventListener("click", onDropdownClick, true);
  document.addEventListener("keydown", onDropdownKeydown, true);
  const onResize = () => {
    if (dropdown) setDropdownPosition(dropdown, anchor, locale);
  };
  document.defaultView?.addEventListener("resize", onResize);
  const onScroll = () => {
    if (dropdown) setDropdownPosition(dropdown, anchor, locale);
  };
  document.defaultView?.addEventListener("scroll", onScroll, true);

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    close();
    trigger.removeEventListener("click", toggle, true);
    trigger.removeEventListener("keydown", onTriggerKeydown, true);
    document.removeEventListener("click", onDocumentClick);
    document.removeEventListener("keydown", onDocumentKeydown);
    document.removeEventListener("click", onDropdownClick, true);
    document.removeEventListener("keydown", onDropdownKeydown, true);
    document.defaultView?.removeEventListener("resize", onResize);
    document.defaultView?.removeEventListener("scroll", onScroll, true);
    restoreAttributes(trigger, attributeSnapshot);
    trigger.tabIndex = triggerTabIndex;
    installedByMain.delete(main);
    pickersByMain.delete(main);
  };

  const api: VisitorPhoneCountryPicker = {
    cleanup,
    selected: () => ({
      iso: selectedCountry.iso,
      callingCode: selectedCountry.callingCode,
    }),
    format: value => formatVisitorPhoneForCountry(selectedCountry, value),
    setCountry: (iso, value) => {
      selectedCountry = findCountry(iso.toLowerCase());
      selectedByMain.set(main, selectedCountry);
      updateTrigger(trigger, selectedCountry, locale);
      updatePlaceholderTemplate(input, selectedCountry);
      close();
      onSelect();
      input.value = formatVisitorPhoneForCountry(selectedCountry, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    },
  };
  installedByMain.set(main, cleanup);
  pickersByMain.set(main, api);
  return api;
}
