export type GolfLocale = "ar" | "en";

export interface GolfControlContext {
  locale: GolfLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export type GolfCountryCode = "001" | "002" | "005" | "006";
export type GolfParticipantKey = "totalAdult" | "totalChild";

export interface GolfQueryState {
  country: GolfCountryCode;
  totalAdult: string;
  totalChild: string;
}

export const GOLF_COUNTRIES = Object.freeze([
  { value: "001" as const, label: "Qatar" },
  { value: "002" as const, label: "United Arab Emirates" },
  { value: "005" as const, label: "Kuwait" },
  { value: "006" as const, label: "Oman" },
]);

export const GOLF_PARTICIPANT_VALUES = Object.freeze(
  Array.from({ length: 31 }, (_, index) => String(index))
);

const SAFE_QUERY_KEYS = ["prof-country", "totalAdult", "totalChild"] as const;
const COUNTRY_CODES = new Set<string>(
  GOLF_COUNTRIES.map(country => country.value)
);
const PARTICIPANT_VALUES = new Set<string>(GOLF_PARTICIPANT_VALUES);
const SOURCE_COUNTRY_KEY = "prof-country";
const SOURCE_FORM_ACTION =
  "https://www.qic-insured.com/Online/CreateGolfQuote.do";
const SOURCE_GOLF_ROUTE = "golf-insurance/flow";

type CleanupAction = () => void;

type RememberedElement = Element;

const installedRoots = new WeakMap<HTMLElement, CleanupAction>();

function stripSearch(search: string): string {
  return search.startsWith("?") ? search.slice(1) : search;
}

function searchParams(search: string): URLSearchParams {
  return new URLSearchParams(stripSearch(search));
}

function validCountry(value: string | null): GolfCountryCode | null {
  return value && COUNTRY_CODES.has(value) ? (value as GolfCountryCode) : null;
}

function validParticipant(value: string | null): string | null {
  return value && PARTICIPANT_VALUES.has(value) ? value : null;
}

/** Parse only the three public source field keys; private query values are ignored. */
export function golfQueryStateFromSearch(search: string): GolfQueryState {
  const params = searchParams(search);
  return {
    country: validCountry(params.get(SOURCE_COUNTRY_KEY)) ?? "001",
    totalAdult: validParticipant(params.get("totalAdult")) ?? "1",
    totalChild: validParticipant(params.get("totalChild")) ?? "0",
  };
}

/** Return the source keys in a deterministic order and never include private fields. */
export function golfQueryString(state: GolfQueryState): string {
  const params = new URLSearchParams();
  params.set(SOURCE_COUNTRY_KEY, validCountry(state.country) ?? "001");
  params.set("totalAdult", validParticipant(state.totalAdult) ?? "1");
  params.set("totalChild", validParticipant(state.totalChild) ?? "0");
  return params.toString();
}

/**
 * Keep only valid source keys already present in a URL. This is intentionally
 * empty when no source parameters were supplied, so initial page loads do not
 * invent a query string.
 */
export function golfSafeQueryString(search: string): string {
  const params = searchParams(search);
  const result = new URLSearchParams();
  const country = validCountry(params.get(SOURCE_COUNTRY_KEY));
  const adult = validParticipant(params.get("totalAdult"));
  const child = validParticipant(params.get("totalChild"));
  if (country) result.set(SOURCE_COUNTRY_KEY, country);
  if (adult) result.set("totalAdult", adult);
  if (child) result.set("totalChild", child);
  return result.toString();
}

export function golfPathWithQuery(path: string, query: string): string {
  const safe = golfSafeQueryString(query);
  return safe ? `${path}?${safe}` : path;
}

export function golfControlPath(
  locale: "ar" | "en",
  route: string,
  query: string
): string {
  const logicalRoute = route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(ar|en)\/+/, "");
  return golfPathWithQuery(`/${locale}/${logicalRoute}`, query);
}

function flowScope(root: HTMLElement): HTMLElement {
  if (root.matches('main[data-original-flow-product="golf"]')) return root;
  return (
    root.querySelector<HTMLElement>(
      'main[data-original-flow-product="golf"]'
    ) ?? root
  );
}

function rememberOnce(
  element: RememberedElement,
  key: string,
  restore: CleanupAction,
  seen: WeakMap<RememberedElement, Set<string>>,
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
  seen: WeakMap<RememberedElement, Set<string>>,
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
  seen: WeakMap<RememberedElement, Set<string>>,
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

function rememberText(
  element: Element,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  const oldText = element.textContent;
  rememberOnce(
    element,
    "textContent",
    () => {
      element.textContent = oldText;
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
  seen: WeakMap<RememberedElement, Set<string>>,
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

function setAttribute(
  element: Element,
  name: string,
  value: string | null,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  rememberAttribute(element, name, seen, actions);
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

function setText(
  element: Element | null,
  value: string,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  if (!element) return;
  rememberText(element, seen, actions);
  element.textContent = value;
}

function setBooleanProperty(
  element: HTMLInputElement | HTMLSelectElement | HTMLButtonElement,
  key: "disabled",
  value: boolean,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  rememberProperty(
    element,
    key,
    () => element[key],
    oldValue => {
      element[key] = oldValue;
    },
    seen,
    actions
  );
  element[key] = value;
}

function setInputValue(
  element: HTMLInputElement,
  value: string,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  rememberProperty(
    element,
    "value",
    () => element.value,
    oldValue => {
      element.value = oldValue;
    },
    seen,
    actions
  );
  element.value = value;
}

function validParticipantValue(value: string): string {
  return validParticipant(value) ?? "0";
}

function sourceOptionLabel(option: HTMLOptionElement): string {
  return option.textContent?.trim() || option.value;
}

function dropdownMenu(wrapper: HTMLElement | null): HTMLElement | null {
  return wrapper?.querySelector<HTMLElement>(":scope > .dropdown-menu") ?? null;
}

function dropdownToggle(wrapper: HTMLElement | null): HTMLButtonElement | null {
  return (
    wrapper?.querySelector<HTMLButtonElement>(
      ":scope > button.dropdown-toggle"
    ) ?? null
  );
}

function sourceMenuItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(menu.querySelectorAll<HTMLElement>("ul.inner > li"));
}

function optionAnchor(item: HTMLElement): HTMLAnchorElement | null {
  return item.querySelector<HTMLAnchorElement>(":scope > a");
}

function createParticipantMenu(
  document: Document,
  select: HTMLSelectElement
): HTMLElement {
  const menu = document.createElement("div");
  menu.className = "dropdown-menu";

  const searchBox = document.createElement("div");
  searchBox.className = "bs-searchbox";
  const search = document.createElement("input");
  search.className = "form-control";
  search.type = "text";
  search.autocomplete = "off";
  searchBox.appendChild(search);
  menu.appendChild(searchBox);

  const list = document.createElement("ul");
  list.className = "dropdown-menu inner";
  list.setAttribute("role", "menu");
  Array.from(select.options).forEach(option => {
    const item = document.createElement("li");
    const anchor = document.createElement("a");
    anchor.tabIndex = 0;
    const text = document.createElement("span");
    text.className = "text";
    text.textContent = sourceOptionLabel(option);
    const check = document.createElement("span");
    check.className = "glyphicon glyphicon-ok check-mark";
    anchor.append(text, check);
    item.appendChild(anchor);
    list.appendChild(item);
  });
  menu.appendChild(list);
  return menu;
}

function ensureParticipantMenu(
  document: Document,
  select: HTMLSelectElement,
  wrapper: HTMLElement,
  template: HTMLElement | null,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): HTMLElement | null {
  const existing = dropdownMenu(wrapper);
  if (existing) return existing;

  const menu = template
    ? (template.cloneNode(true) as HTMLElement)
    : createParticipantMenu(document, select);
  menu.classList.remove("open");
  wrapper.appendChild(menu);
  actions.push(() => menu.remove());
  // The menu is created by this adapter, but its class is still remembered so
  // repeated installs remain idempotent if a host reuses the same DOM node.
  rememberClass(menu, seen, actions);
  return menu;
}

function participantWrapper(select: HTMLSelectElement): HTMLElement | null {
  return (
    select.parentElement?.querySelector<HTMLElement>(
      ".bootstrap-select.btn-group"
    ) ?? null
  );
}

function countryWrapper(select: HTMLSelectElement): HTMLElement | null {
  return select.closest<HTMLElement>(".country-selection");
}

function countryByValue(value: string): (typeof GOLF_COUNTRIES)[number] {
  return (
    GOLF_COUNTRIES.find(country => country.value === value) ?? GOLF_COUNTRIES[0]
  );
}

function countryValueFromItem(
  item: HTMLElement,
  index: number
): GolfCountryCode | null {
  const explicit = item.getAttribute("data-golf-country");
  return validCountry(explicit) ?? GOLF_COUNTRIES[index]?.value ?? null;
}

function participantValueFromItem(
  item: HTMLElement,
  index: number
): string | null {
  const explicit = validParticipant(item.getAttribute("data-golf-participant"));
  if (explicit) return explicit;
  const text = item.querySelector<HTMLElement>(".text")?.textContent?.trim();
  return (
    validParticipant(text ?? null) ?? GOLF_PARTICIPANT_VALUES[index] ?? null
  );
}

function requestedLocale(
  control: HTMLElement,
  current: GolfLocale
): GolfLocale {
  const requested = control.dataset.originalFlowLanguage;
  if (requested === "ar" || requested === "en") return requested;
  const label = control.textContent?.trim();
  if (label === "العربية" || label === "AR") return "ar";
  if (label === "English" || label === "EN") return "en";
  return current === "ar" ? "en" : "ar";
}

function closeDropdown(
  wrapper: HTMLElement,
  menu: HTMLElement | null,
  toggle: HTMLButtonElement | null,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  rememberClass(wrapper, seen, actions);
  wrapper.classList.remove("open");
  if (menu) {
    rememberClass(menu, seen, actions);
    menu.classList.remove("open");
  }
  if (toggle) setAttribute(toggle, "aria-expanded", "false", seen, actions);
}

function openDropdown(
  wrapper: HTMLElement,
  menu: HTMLElement | null,
  toggle: HTMLButtonElement | null,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  rememberClass(wrapper, seen, actions);
  wrapper.classList.add("open");
  if (menu) {
    rememberClass(menu, seen, actions);
    menu.classList.add("open");
  }
  if (toggle) setAttribute(toggle, "aria-expanded", "true", seen, actions);
}

function toggleDropdown(
  wrapper: HTMLElement,
  menu: HTMLElement | null,
  toggle: HTMLButtonElement | null,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  const isOpen = wrapper.classList.contains("open");
  if (isOpen) closeDropdown(wrapper, menu, toggle, seen, actions);
  else openDropdown(wrapper, menu, toggle, seen, actions);
}

function markMenuSelection(
  menu: HTMLElement | null,
  selectedIndex: number,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  sourceMenuItems(menu).forEach((item, index) => {
    rememberClass(item, seen, actions);
    item.classList.toggle("selected", index === selectedIndex);
    const anchor = optionAnchor(item);
    if (!anchor) return;
    setAttribute(
      anchor,
      "aria-selected",
      index === selectedIndex ? "true" : "false",
      seen,
      actions
    );
  });
}

function renderCountry(
  select: HTMLSelectElement,
  wrapper: HTMLElement,
  value: GolfCountryCode,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  const selected = countryByValue(value);
  const option = Array.from(select.options).find(item => item.value === value);
  if (option) {
    rememberText(option, seen, actions);
    option.textContent = selected.label;
  }

  const toggle = dropdownToggle(wrapper);
  if (toggle) {
    setAttribute(toggle, "title", selected.label, seen, actions);
    const label = toggle.querySelector<HTMLElement>("[country-options]");
    if (label) setText(label, selected.label, seen, actions);
  }

  const menu = dropdownMenu(wrapper);
  sourceMenuItems(menu).forEach((item, index) => {
    const itemValue = countryValueFromItem(item, index);
    const anchor = optionAnchor(item);
    if (!anchor || !itemValue) return;
    rememberClass(item, seen, actions);
    item.classList.toggle("selected", itemValue === value);
    setAttribute(
      anchor,
      "aria-selected",
      itemValue === value ? "true" : "false",
      seen,
      actions
    );
  });
}

function renderParticipant(
  record: ParticipantRecord,
  seen: WeakMap<RememberedElement, Set<string>>,
  actions: CleanupAction[]
): void {
  const value = validParticipantValue(record.select.value);
  const option = Array.from(record.select.options).find(
    item => item.value === value
  );
  if (option) record.select.value = option.value;
  const toggle = dropdownToggle(record.wrapper);
  if (toggle) {
    setAttribute(toggle, "title", value, seen, actions);
    setText(
      toggle.querySelector<HTMLElement>(".filter-option"),
      value,
      seen,
      actions
    );
  }
  const selectedIndex = Array.from(record.select.options).findIndex(
    item => item.value === value
  );
  markMenuSelection(record.menu, selectedIndex, seen, actions);
}

type ParticipantRecord = {
  key: GolfParticipantKey;
  select: HTMLSelectElement;
  wrapper: HTMLElement;
  menu: HTMLElement | null;
};

function initialParticipantValue(
  select: HTMLSelectElement,
  wrapper: HTMLElement | null,
  queryValue: string | null,
  fallback: string
): string {
  if (queryValue && validParticipant(queryValue)) return queryValue;
  const visible = wrapper
    ? wrapper.querySelector<HTMLElement>(".filter-option")?.textContent?.trim()
    : null;
  if (visible && validParticipant(visible)) return visible;
  return validParticipant(select.value) ?? fallback;
}

/**
 * Install the public GolfInsurance preview controls. This adapter is local-only:
 * it changes the supplied DOM, does not submit the protected quote form, does
 * not call a service, and does not persist contact or phone values.
 */
export function installGolfControls(
  root: HTMLElement,
  context: GolfControlContext
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();

  const scope = flowScope(root);
  const seen = new WeakMap<RememberedElement, Set<string>>();
  const restoreActions: CleanupAction[] = [];
  const listenerRemovals: CleanupAction[] = [];
  const document = scope.ownerDocument;
  const currentSearch = document.defaultView?.location.search ?? "";
  const initialParams = searchParams(currentSearch);
  const initialState = golfQueryStateFromSearch(currentSearch);
  const state: GolfQueryState = { ...initialState };
  let lastWrittenQuery = golfSafeQueryString(currentSearch);
  let queryWasWritten = false;

  const commitQuery = () => {
    const next = golfQueryString(state);
    if (next === lastWrittenQuery && queryWasWritten) return;
    lastWrittenQuery = next;
    queryWasWritten = true;
    context.navigate(golfControlPath(context.locale, context.route, next));
  };

  const countrySelects = Array.from(
    scope.querySelectorAll<HTMLSelectElement>(
      '.country-selection select, select[name="prof-country"]'
    )
  ).filter(select =>
    Array.from(select.options).some(option => COUNTRY_CODES.has(option.value))
  );
  const countryWrappers = countrySelects
    .map(select => ({ select, wrapper: countryWrapper(select) }))
    .filter(
      (entry): entry is { select: HTMLSelectElement; wrapper: HTMLElement } =>
        entry.wrapper !== null
    );

  let country = initialState.country;
  if (!validCountry(initialParams.get(SOURCE_COUNTRY_KEY))) {
    const sourceValue = countrySelects.find(select =>
      validCountry(select.value)
    )?.value;
    country = validCountry(sourceValue ?? null) ?? "001";
  }
  state.country = country;

  countrySelects.forEach(select => {
    setAttribute(select, "name", SOURCE_COUNTRY_KEY, seen, restoreActions);
    setAttribute(
      select,
      "data-local-field",
      "country-selector",
      seen,
      restoreActions
    );
    setBooleanProperty(select, "disabled", false, seen, restoreActions);
    setAttribute(select, "aria-disabled", null, seen, restoreActions);
    select.value = country;
    Array.from(select.options).forEach((option, index) => {
      const sourceCountry = GOLF_COUNTRIES[index];
      if (!sourceCountry) return;
      rememberText(option, seen, restoreActions);
      option.textContent = sourceCountry.label;
    });
    const handleChange = () => {
      const next = validCountry(select.value);
      if (!next) {
        select.value = state.country;
        return;
      }
      state.country = next;
      countrySelects.forEach(other => {
        if (other !== select) other.value = next;
      });
      countryWrappers.forEach(entry =>
        renderCountry(entry.select, entry.wrapper, next, seen, restoreActions)
      );
      commitQuery();
    };
    select.addEventListener("change", handleChange);
    listenerRemovals.push(() =>
      select.removeEventListener("change", handleChange)
    );
  });

  countryWrappers.forEach(entry => {
    const menu = dropdownMenu(entry.wrapper);
    const toggle = dropdownToggle(entry.wrapper);
    if (menu) {
      rememberClass(menu, seen, restoreActions);
      menu.classList.remove("open");
    }
    rememberClass(entry.wrapper, seen, restoreActions);
    entry.wrapper.classList.remove("open");
    if (toggle)
      setAttribute(toggle, "aria-expanded", "false", seen, restoreActions);
    renderCountry(
      entry.select,
      entry.wrapper,
      state.country,
      seen,
      restoreActions
    );
  });

  const adultSelect = scope.querySelector<HTMLSelectElement>("#adultCountId");
  const childSelect = scope.querySelector<HTMLSelectElement>(
    "#GolfInsurance_totalChild"
  );
  const participantRecords: ParticipantRecord[] = [];
  const childTemplate = childSelect
    ? dropdownMenu(participantWrapper(childSelect))
    : null;
  const queryAdult = validParticipant(initialParams.get("totalAdult"));
  const queryChild = validParticipant(initialParams.get("totalChild"));

  if (adultSelect) {
    const wrapper = participantWrapper(adultSelect);
    if (wrapper) {
      const menu = ensureParticipantMenu(
        document,
        adultSelect,
        wrapper,
        childTemplate,
        seen,
        restoreActions
      );
      const value = initialParticipantValue(
        adultSelect,
        wrapper,
        queryAdult,
        "1"
      );
      setAttribute(adultSelect, "name", "totalAdult", seen, restoreActions);
      setAttribute(
        adultSelect,
        "data-local-field",
        "participant-count",
        seen,
        restoreActions
      );
      setBooleanProperty(adultSelect, "disabled", false, seen, restoreActions);
      setAttribute(adultSelect, "aria-disabled", null, seen, restoreActions);
      adultSelect.value = value;
      const record: ParticipantRecord = {
        key: "totalAdult",
        select: adultSelect,
        wrapper,
        menu,
      };
      participantRecords.push(record);
      state.totalAdult = value;
    }
  }

  if (childSelect) {
    const wrapper = participantWrapper(childSelect);
    if (wrapper) {
      const menu = ensureParticipantMenu(
        document,
        childSelect,
        wrapper,
        null,
        seen,
        restoreActions
      );
      const value = initialParticipantValue(
        childSelect,
        wrapper,
        queryChild,
        "0"
      );
      setAttribute(childSelect, "name", "totalChild", seen, restoreActions);
      setAttribute(
        childSelect,
        "data-local-field",
        "participant-count",
        seen,
        restoreActions
      );
      setBooleanProperty(childSelect, "disabled", false, seen, restoreActions);
      setAttribute(childSelect, "aria-disabled", null, seen, restoreActions);
      childSelect.value = value;
      const record: ParticipantRecord = {
        key: "totalChild",
        select: childSelect,
        wrapper,
        menu,
      };
      participantRecords.push(record);
      state.totalChild = value;
    }
  }

  participantRecords.forEach(record => {
    const menu = record.menu;
    const toggle = dropdownToggle(record.wrapper);
    if (menu) {
      rememberClass(menu, seen, restoreActions);
      menu.classList.remove("open");
    }
    rememberClass(record.wrapper, seen, restoreActions);
    record.wrapper.classList.remove("open");
    if (toggle)
      setAttribute(toggle, "aria-expanded", "false", seen, restoreActions);
    renderParticipant(record, seen, restoreActions);

    const handleChange = () => {
      const next = validParticipant(record.select.value);
      if (!next) {
        record.select.value = state[record.key];
        return;
      }
      state[record.key] = next;
      renderParticipant(record, seen, restoreActions);
      commitQuery();
    };
    record.select.addEventListener("change", handleChange);
    listenerRemovals.push(() =>
      record.select.removeEventListener("change", handleChange)
    );

    const search = menu?.querySelector<HTMLInputElement>(".bs-searchbox input");
    if (search) {
      setBooleanProperty(search, "disabled", false, seen, restoreActions);
      setAttribute(search, "aria-disabled", null, seen, restoreActions);
      const handleSearch = () => {
        const needle = search.value.trim().toLocaleLowerCase();
        sourceMenuItems(menu).forEach(item => {
          const label = item.textContent?.trim().toLocaleLowerCase() ?? "";
          rememberAttribute(item, "style", seen, restoreActions);
          item.style.display = !needle || label.includes(needle) ? "" : "none";
        });
      };
      search.addEventListener("input", handleSearch);
      listenerRemovals.push(() =>
        search.removeEventListener("input", handleSearch)
      );
    }
  });

  const mobile = scope.querySelector<HTMLInputElement>(
    "#GolfInsurance_mobileNo"
  );
  if (mobile) {
    setAttribute(mobile, "name", "mobileNo", seen, restoreActions);
    setAttribute(
      mobile,
      "data-local-field",
      "sensitive-disabled phone",
      seen,
      restoreActions
    );
  }

  const sourceSensitiveIds = ["emailId", "GolfInsurance_promoCode", "captcha"];
  sourceSensitiveIds.forEach(id => {
    const field = scope.querySelector<HTMLInputElement>(`#${id}`);
    if (!field) return;
    const name =
      id === "emailId"
        ? "emailId"
        : id === "GolfInsurance_promoCode"
          ? "promoCode"
          : "jcaptcha";
    const marker =
      id === "GolfInsurance_promoCode"
        ? "preview-disabled"
        : "sensitive-disabled";
    setAttribute(field, "name", name, seen, restoreActions);
    setAttribute(
      field,
      "data-local-field",
      `${marker}${id === "captcha" ? " captcha" : ""}`,
      seen,
      restoreActions
    );
    setBooleanProperty(field, "disabled", true, seen, restoreActions);
    setAttribute(field, "aria-disabled", "true", seen, restoreActions);
    setInputValue(field, "", seen, restoreActions);
  });

  // The captured header upgrade form contains policy/identity fields, not a golf
  // quote control. Keep the entire protected shell inert even if generic local
  // controls classified a policy number as ordinary text.
  scope
    .querySelectorAll<
      HTMLInputElement | HTMLSelectElement | HTMLButtonElement
    >("#renewMenu input, #renewMenu button, #renewMenu [type=submit]")
    .forEach(field => {
      setBooleanProperty(field, "disabled", true, seen, restoreActions);
      setAttribute(field, "aria-disabled", "true", seen, restoreActions);
    });

  const allWrappers = [
    ...countryWrappers.map(entry => entry.wrapper),
    ...participantRecords.map(record => record.wrapper),
  ];

  const wrapperForTarget = (
    target: Element
  ): {
    wrapper: HTMLElement;
    menu: HTMLElement | null;
    toggle: HTMLButtonElement | null;
  } | null => {
    const wrapper = allWrappers.find(candidate => candidate.contains(target));
    return wrapper
      ? {
          wrapper,
          menu: dropdownMenu(wrapper),
          toggle: dropdownToggle(wrapper),
        }
      : null;
  };

  const closeOtherDropdowns = (except: HTMLElement | null) => {
    allWrappers.forEach(wrapper => {
      if (wrapper !== except)
        closeDropdown(
          wrapper,
          dropdownMenu(wrapper),
          dropdownToggle(wrapper),
          seen,
          restoreActions
        );
    });
  };

  const selectCountryItem = (wrapper: HTMLElement, item: HTMLElement) => {
    const index = sourceMenuItems(dropdownMenu(wrapper)).indexOf(item);
    const next = countryValueFromItem(item, index);
    if (!next) return;
    const select = countrySelects.find(
      candidate => countryWrapper(candidate) === wrapper
    );
    if (!select) return;
    select.value = next;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    closeDropdown(
      wrapper,
      dropdownMenu(wrapper),
      dropdownToggle(wrapper),
      seen,
      restoreActions
    );
  };

  const selectParticipantItem = (wrapper: HTMLElement, item: HTMLElement) => {
    const record = participantRecords.find(
      candidate => candidate.wrapper === wrapper
    );
    if (!record) return;
    const index = sourceMenuItems(record.menu).indexOf(item);
    const next = participantValueFromItem(item, index);
    if (!next) return;
    record.select.value = next;
    record.select.dispatchEvent(new Event("change", { bubbles: true }));
    closeDropdown(
      wrapper,
      record.menu,
      dropdownToggle(wrapper),
      seen,
      restoreActions
    );
  };

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !root.contains(target)) return;

    const language = target.closest<HTMLElement>(
      "[data-original-flow-language]"
    );
    if (language && scope.contains(language)) {
      event.preventDefault();
      event.stopPropagation();
      const targetLocale = requestedLocale(language, context.locale);
      if (targetLocale !== context.locale) {
        const query =
          golfSafeQueryString(document.defaultView?.location.search ?? "") ||
          (queryWasWritten ? golfQueryString(state) : "");
        context.navigate(golfControlPath(targetLocale, context.route, query));
      }
      return;
    }

    const back = target.closest<HTMLElement>(
      ".return_rr, .flow-widget__header-return, .back-button-qc, .flow-section__button-back, .breadcrumb-nav__back-button"
    );
    if (back && scope.contains(back)) {
      event.preventDefault();
      event.stopPropagation();
      const path = `/${context.locale}/golf-insurance`;
      const query =
        golfSafeQueryString(document.defaultView?.location.search ?? "") ||
        (queryWasWritten ? golfQueryString(state) : "");
      context.navigate(golfPathWithQuery(path, query));
      return;
    }

    const gate = target.closest<HTMLElement>("[data-original-flow-gate]");
    if (gate && scope.contains(gate)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    const option = target.closest<HTMLElement>(".dropdown-menu ul.inner > li");
    if (option) {
      const owner = wrapperForTarget(option);
      if (owner && owner.menu?.contains(option)) {
        event.preventDefault();
        event.stopPropagation();
        if (countryWrappers.some(entry => entry.wrapper === owner.wrapper))
          selectCountryItem(owner.wrapper, option);
        else selectParticipantItem(owner.wrapper, option);
        return;
      }
    }

    const toggle = target.closest<HTMLButtonElement>("button.dropdown-toggle");
    if (toggle) {
      const owner = wrapperForTarget(toggle);
      if (owner) {
        event.preventDefault();
        event.stopPropagation();
        closeOtherDropdowns(owner.wrapper);
        toggleDropdown(
          owner.wrapper,
          owner.menu,
          owner.toggle,
          seen,
          restoreActions
        );
        return;
      }
    }

    if (!target.closest(".bootstrap-select")) closeOtherDropdowns(null);
  };

  const handleKeydown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !root.contains(target)) return;

    const toggle = target.closest<HTMLButtonElement>("button.dropdown-toggle");
    if (toggle) {
      const owner = wrapperForTarget(toggle);
      if (!owner) return;
      if (
        event.key === "Enter" ||
        event.key === " " ||
        event.key === "ArrowDown"
      ) {
        event.preventDefault();
        event.stopPropagation();
        closeOtherDropdowns(owner.wrapper);
        openDropdown(
          owner.wrapper,
          owner.menu,
          owner.toggle,
          seen,
          restoreActions
        );
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeDropdown(
          owner.wrapper,
          owner.menu,
          owner.toggle,
          seen,
          restoreActions
        );
      }
      return;
    }

    const option = target.closest<HTMLElement>(
      ".dropdown-menu ul.inner > li > a"
    );
    if (!option) return;
    const item = option.closest<HTMLElement>("li");
    const owner = item ? wrapperForTarget(item) : null;
    if (!owner || !item) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopPropagation();
      if (countryWrappers.some(entry => entry.wrapper === owner.wrapper))
        selectCountryItem(owner.wrapper, item);
      else selectParticipantItem(owner.wrapper, item);
    } else if (event.key === "Escape") {
      event.preventDefault();
      closeDropdown(
        owner.wrapper,
        owner.menu,
        owner.toggle,
        seen,
        restoreActions
      );
      owner.toggle?.focus({ preventScroll: true });
    }
  };

  root.addEventListener("click", handleClick, true);
  root.addEventListener("keydown", handleKeydown, true);
  listenerRemovals.push(() =>
    root.removeEventListener("click", handleClick, true)
  );
  listenerRemovals.push(() =>
    root.removeEventListener("keydown", handleKeydown, true)
  );

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    listenerRemovals.forEach(remove => remove());
    for (let index = restoreActions.length - 1; index >= 0; index -= 1)
      restoreActions[index]();
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}

export const GOLF_SOURCE_QUERY_KEYS = Object.freeze(SAFE_QUERY_KEYS);
export const GOLF_SOURCE_FORM_ACTION = SOURCE_FORM_ACTION;
export const GOLF_SOURCE_ROUTE = SOURCE_GOLF_ROUTE;
