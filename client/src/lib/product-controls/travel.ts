import {
  currentTravelMonth,
  fitTravelCalendar,
  formatPublicTravelDate,
  makeTravelCalendar,
  normalizeTravelCalendarMonth,
  validPublicTravelIso,
} from "./travel-calendar";
import {
  installTravelScrollLayout,
  syncTravelSidebarTabs,
} from "./travel-scroll-layout";
import { isTravelCalendarMobile } from "./travel-calendar-mobile";
import {
  installOutboundContacts,
  installTravelOutboundControls,
  outboundPageForRoute,
  sendOutboundProgress,
} from "./travel-outbound";
import {
  changeTravelParty,
  makeTravelersPopup,
  syncTravelersPopup,
  travelPartySummary,
  validTravelersTotal,
  type TravelParty,
} from "./travel-travelers";

export type TravelLocale = "ar" | "en";

export type TravelControlsContext = {
  locale: TravelLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

export type TravelTripType = "single" | "multi" | "visit";
export type TravelDestination =
  | "gcc"
  | "worldwide"
  | "schengen"
  | "georgia"
  | "worldwide-all"
  | "gcc-countries"
  | "usa"
  | "uk";
export type TravelPublicState = {
  tripType: TravelTripType;
  destination: TravelDestination | null;
  departure: string | null;
  returnDate: string | null;
  travelers: number;
};

/** Only public source-form keys are carried. No contact or identity field is included. */
export const TRAVEL_PUBLIC_QUERY_KEYS = [
  "tripType",
  "destination",
  "departure",
  "return",
  "travelers",
] as const;

const DESTINATIONS: ReadonlyArray<{
  key: TravelDestination;
  ar: string;
  en: string;
}> = [
  { key: "gcc", ar: "دول الخليج", en: "GCC" },
  { key: "worldwide", ar: "جميع أنحاء العالم", en: "Worldwide" },
  { key: "schengen", ar: "دول شنغن", en: "Schengen" },
  { key: "georgia", ar: "جورجيا", en: "Georgia" },
  {
    key: "worldwide-all",
    ar: "جميع دول العالم",
    en: "All countries worldwide",
  },
  { key: "gcc-countries", ar: "دول مجلس التعاون الخليجي", en: "GCC countries" },
  {
    key: "usa",
    ar: "الولايات المتحدة الأمريكية",
    en: "United States of America",
  },
  { key: "uk", ar: "المملكة المتحدة", en: "United Kingdom" },
];

const COPY = {
  ar: {
    destinationRequired: "اختر دولة",
    dateRequired: "املأ الحقل",
    boundary:
      "توقفت النسخة المحلية عند بوابة معلومات الاتصال. لم تُرسل بيانات أو رسائل، ولم يُطلب عرض سعر أو متابعة أصلية.",
    travelers: "شخص واحد",
    countryPlaceholder: "اختر دولة",
    quote: "عرض السعر الخاص بك",
    continue: "متابعة",
  },
  en: {
    destinationRequired: "Select a country",
    dateRequired: "Fill in the field",
    boundary:
      "The local version stops at the contacts gate. No data or messages were sent, and no quote or original continuation was requested.",
    travelers: "1 person",
    countryPlaceholder: "Choose a country",
    quote: "Check your price",
    continue: "Continue",
  },
} as const;

const installedRoots = new WeakMap<HTMLElement, () => void>();
// Public age-band counts stay in memory for the local contacts/back transition only.
let lastTravelParty: { query: string; party: TravelParty } | null = null;
type Cleanup = () => void;
type TravelField = "destination" | "departure" | "return" | "travelers";
type CalendarField = "departure" | "return";

function routeWithoutLocale(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

export function isTravelLandingRoute(route: string): boolean {
  return routeWithoutLocale(route) === "travel-insurance";
}

export function isTravelContactsRoute(route: string): boolean {
  return routeWithoutLocale(route) === "travel-insurance/outbound/contacts";
}

function scopeFor(root: HTMLElement): HTMLElement | null {
  if (
    root.matches(
      'main[data-product-id="travel"], main[data-original-flow-product="travel"]'
    )
  )
    return root;
  return root.querySelector<HTMLElement>(
    'main[data-product-id="travel"], main[data-original-flow-product="travel"]'
  );
}

function rememberAttribute(
  element: Element,
  name: string,
  actions: Cleanup[]
): void {
  const had = element.hasAttribute(name);
  const old = element.getAttribute(name);
  actions.push(() => {
    if (had) element.setAttribute(name, old ?? "");
    else element.removeAttribute(name);
  });
}

function rememberClass(element: Element, actions: Cleanup[]): void {
  const old = element.getAttribute("class");
  actions.push(() => {
    if (old === null) element.removeAttribute("class");
    else element.setAttribute("class", old);
  });
}

function rememberHtml(element: Element, actions: Cleanup[]): void {
  const old = element.innerHTML;
  actions.push(() => {
    element.innerHTML = old;
  });
}

function rememberProperty<T>(
  read: () => T,
  write: (value: T) => void,
  actions: Cleanup[]
): void {
  const old = read();
  actions.push(() => write(old));
}

function inputFor(
  scope: HTMLElement,
  field: TravelField
): HTMLInputElement | null {
  const direct = scope.querySelector<HTMLInputElement>(
    `input[data-local-field="${field}"]`
  );
  if (direct) return direct;
  if (field === "destination")
    return scope.querySelector<HTMLInputElement>(
      '.travel-form__destination input[data-test="SelectQC-input"]'
    );
  if (field === "travelers")
    return scope.querySelector<HTMLInputElement>(".travellers-widget input");
  const inputs = Array.from(
    scope.querySelectorAll<HTMLInputElement>(
      '[data-test="InputDateQC"] input[data-test="InputQC"]'
    )
  );
  return field === "departure" ? (inputs[0] ?? null) : (inputs[1] ?? null);
}

function fieldContainer(input: HTMLInputElement): HTMLElement | null {
  return input.closest<HTMLElement>(".ds-base-input");
}

function inputLabel(input: HTMLInputElement): string {
  return (
    fieldContainer(input)
      ?.querySelector<HTMLElement>(".ds-base-input__label")
      ?.textContent?.trim() ?? ""
  );
}

function parseQuery(route: string): URLSearchParams {
  const suffix = route.match(/[?#].*$/)?.[0] ?? "";
  if (suffix) return new URLSearchParams(suffix.replace(/^\?/, ""));
  if (typeof window !== "undefined")
    return new URLSearchParams(window.location.search);
  return new URLSearchParams();
}

/** Source summary label on select-plans (worldwide-all reads "Worldwide" in EN). */
export function travelSummaryDestination(
  locale: TravelLocale,
  destination: TravelDestination | null
): string {
  if (!destination) return "";
  if (destination === "worldwide-all")
    return locale === "ar" ? "جميع دول العالم" : "Worldwide";
  return DESTINATIONS.find(item => item.key === destination)?.[locale] ?? "";
}
function validTripType(value: string | null): TravelTripType {
  return value === "multi" || value === "visit" ? value : "single";
}

function validDestination(value: string | null): TravelDestination | null {
  return DESTINATIONS.some(item => item.key === value)
    ? (value as TravelDestination)
    : null;
}

function validIso(value: string | null): string | null {
  return validPublicTravelIso(value);
}

export function travelStateFromQuery(query: string): TravelPublicState {
  const params = new URLSearchParams(query.replace(/^\?/, ""));
  const tripType = validTripType(params.get("tripType"));
  const destination = validDestination(params.get("destination"));
  const departure = validIso(params.get("departure"));
  const returnDate = validIso(params.get("return"));
  return {
    tripType,
    destination,
    departure,
    returnDate:
      tripType !== "multi" &&
      validTravelReturn(departure, returnDate, destination)
        ? returnDate
        : null,
    travelers: validTravelersTotal(params.get("travelers")),
  };
}

export function travelQueryFromState(state: TravelPublicState): string {
  const params = new URLSearchParams();
  params.set("tripType", state.tripType);
  if (state.destination) params.set("destination", state.destination);
  if (state.departure) params.set("departure", state.departure);
  if (state.tripType !== "multi" && state.returnDate)
    params.set("return", state.returnDate);
  params.set("travelers", String(validTravelersTotal(String(state.travelers))));
  return params.toString();
}

function labelForDate(locale: TravelLocale, iso: string): string {
  return formatPublicTravelDate(locale, iso);
}

export function formatTravelDate(
  locale: TravelLocale,
  iso: string | null
): string {
  return iso ? labelForDate(locale, iso) : "";
}

function destinationKeyFromLabel(
  locale: TravelLocale,
  label: string
): TravelDestination | null {
  const normalized = label.normalize("NFKC").replace(/\s+/g, " ").trim();
  return (
    DESTINATIONS.find(item => item[locale] === normalized)?.key ??
    DESTINATIONS.find(item => item.key === normalized)?.key ??
    null
  );
}

function publicStateFromDom(
  locale: TravelLocale,
  selected: TravelPublicState,
  scope: HTMLElement
): TravelPublicState {
  const destination = inputFor(scope, "destination");
  const departure = inputFor(scope, "departure");
  const returnInput = inputFor(scope, "return");
  return {
    ...selected,
    destination:
      selected.destination ??
      (destination ? destinationKeyFromLabel(locale, destination.value) : null),
    departure: selected.departure ?? departure?.dataset.localTravelIso ?? null,
    returnDate:
      selected.returnDate ?? returnInput?.dataset.localTravelIso ?? null,
    travelers: selected.travelers,
  };
}

function markError(
  input: HTMLInputElement,
  message: string,
  actions: Cleanup[]
): void {
  const base = fieldContainer(input);
  if (!base) return;
  const wrapper = base.querySelector<HTMLElement>(".ds-base-input__wrapper");
  const label = base.querySelector<HTMLElement>(".ds-base-input__label");
  if (wrapper) {
    rememberClass(wrapper, actions);
    wrapper.classList.add("ds-base-input__wrapper--error");
  }
  if (label) {
    rememberClass(label, actions);
    label.classList.add("ds-base-input__label--error");
  }
  rememberAttribute(input, "aria-invalid", actions);
  input.setAttribute("aria-invalid", "true");
  let list = base.querySelector<HTMLElement>("ul.ds-errors-list");
  if (list) rememberHtml(list, actions);
  else {
    list = input.ownerDocument.createElement("ul");
    list.className = "ds-errors-list text-small-regular";
    base.appendChild(list);
    const created = list;
    actions.push(() => created.remove());
  }
  list.textContent = "";
  const item = input.ownerDocument.createElement("li");
  item.className = "ds-errors-list__item";
  item.setAttribute("data-test", "ErrorsListItem");
  item.textContent = message;
  list.appendChild(item);
}

function clearError(input: HTMLInputElement): void {
  input.removeAttribute("aria-invalid");
  input.setCustomValidity("");
  const base = fieldContainer(input);
  base
    ?.querySelector<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.remove("ds-base-input__wrapper--error");
  base
    ?.querySelector<HTMLElement>(".ds-base-input__label")
    ?.classList.remove("ds-base-input__label--error");
  base?.querySelector("ul.ds-errors-list")?.remove();
}

function prepareDestinationList(
  scope: HTMLElement,
  locale: TravelLocale,
  actions: Cleanup[]
): HTMLElement | null {
  const destination = scope.querySelector<HTMLElement>(
    ".travel-form__destination"
  );
  if (!destination) return null;
  // The four source chips are persistent shortcuts, not the select popup.
  destination
    .querySelectorAll<HTMLElement>(".travel-form__options-list > li")
    .forEach(option => {
      const key = destinationKeyFromLabel(locale, option.textContent ?? "");
      if (!key) return;
      for (const name of ["data-local-travel-destination", "role", "tabindex"])
        rememberAttribute(option, name, actions);
      option.dataset.localTravelDestination = key;
      option.setAttribute("role", "button");
      option.tabIndex = 0;
    });
  const list = scope.ownerDocument.createElement("ul");
  list.className = `local-travel-destination-popup ds-base-dropdown ds-base-dropdown--${locale === "ar" ? "rtl" : "ltr"}`;
  list.setAttribute("data-local-travel-popup", "destination");
  list.setAttribute("role", "listbox");
  DESTINATIONS.forEach(item => {
    const option = list.ownerDocument.createElement("li");
    option.className = "travel-form__option ds-dropdown-option__inner";
    option.setAttribute("data-v-1d5c8edd", "");
    option.setAttribute("data-local-travel-destination", item.key);
    option.setAttribute("role", "option");
    option.tabIndex = 0;
    option.textContent = item[locale];
    list.appendChild(option);
  });
  list.hidden = true;
  destination.appendChild(list);
  actions.push(() => list.remove());
  return list;
}

function setInputEnabled(
  input: HTMLInputElement,
  actions: Cleanup[],
  readOnly: boolean
): void {
  rememberProperty(
    () => input.disabled,
    value => {
      input.disabled = value;
    },
    actions
  );
  rememberProperty(
    () => input.readOnly,
    value => {
      input.readOnly = value;
    },
    actions
  );
  rememberAttribute(input, "aria-disabled", actions);
  input.disabled = false;
  input.readOnly = readOnly;
  input.removeAttribute("aria-disabled");
}

function setProtected(input: HTMLInputElement, actions: Cleanup[]): void {
  rememberProperty(
    () => input.disabled,
    value => {
      input.disabled = value;
    },
    actions
  );
  rememberProperty(
    () => input.readOnly,
    value => {
      input.readOnly = value;
    },
    actions
  );
  rememberAttribute(input, "aria-disabled", actions);
  rememberAttribute(input, "data-local-phone", actions);
  rememberAttribute(input, "data-local-travel-protected", actions);
  rememberAttribute(input, "autocomplete", actions);
  rememberAttribute(input, "data-private", actions);
  rememberAttribute(input, "data-hj-suppress", actions);
  input.disabled = true;
  input.readOnly = true;
  input.setAttribute("aria-disabled", "true");
  input.setAttribute("data-local-travel-protected", "true");
  input.removeAttribute("data-local-phone");
}

function setLocalContactField(
  input: HTMLInputElement,
  actions: Cleanup[]
): void {
  rememberProperty(
    () => input.disabled,
    value => {
      input.disabled = value;
    },
    actions
  );
  rememberProperty(
    () => input.readOnly,
    value => {
      input.readOnly = value;
    },
    actions
  );
  [
    "aria-disabled",
    "data-local-phone",
    "data-local-travel-protected",
    "autocomplete",
    "data-private",
    "data-hj-suppress",
  ].forEach(name => rememberAttribute(input, name, actions));
  input.disabled = false;
  input.readOnly = false;
  input.removeAttribute("aria-disabled");
  input.removeAttribute("data-local-travel-protected");
  input.setAttribute("autocomplete", "off");
  input.setAttribute("data-private", "true");
  input.setAttribute("data-hj-suppress", "");
  if (
    input.dataset.localField === "phone" ||
    input.dataset.test?.toLocaleLowerCase().includes("phone")
  )
    // OriginalFlow's generic phone pass runs after this adapter.
    input.setAttribute("data-local-phone", "true");
}

function protectTravelSensitiveContacts(
  scope: HTMLElement,
  actions: Cleanup[]
): void {
  const protectedFields = scope.querySelectorAll<HTMLInputElement>(
    [
      'input[data-local-field="date-of-birth"]',
      'input[data-local-field="qid"]',
      'input[data-local-field="passport"]',
      'input[data-local-field="password"]',
      'input[data-local-field="otp"]',
      'input[data-test*="date-of-birth" i]',
      'input[data-test*="qid" i]',
      'input[data-test*="passport" i]',
      'input[type="password"]',
      'input[type="file"]',
    ].join(",")
  );
  protectedFields.forEach(field => setProtected(field, actions));
}

function setFieldValue(
  locale: TravelLocale,
  input: HTMLInputElement,
  iso: string | null,
  actions: Cleanup[]
): void {
  rememberProperty(
    () => input.value,
    value => {
      input.value = value;
    },
    actions
  );
  rememberAttribute(input, "data-local-travel-iso", actions);
  input.value = formatTravelDate(locale, iso);
  if (iso) input.setAttribute("data-local-travel-iso", iso);
  else input.removeAttribute("data-local-travel-iso");
  clearError(input);
}

function findButton(scope: HTMLElement, text: string): HTMLElement | null {
  return (
    scope.querySelector<HTMLElement>('[data-local-action="demo"]') ??
    Array.from(scope.querySelectorAll<HTMLElement>("button")).find(
      button => button.textContent?.replace(/\s+/g, " ").trim() === text
    ) ??
    null
  );
}

function contactField(
  scope: HTMLElement,
  field: "email" | "phone" | "marketing-consent"
): HTMLInputElement | null {
  return (
    scope.querySelector<HTMLInputElement>(
      `input[data-local-field="${field}"]`
    ) ??
    (field === "marketing-consent"
      ? scope.querySelector<HTMLInputElement>(
          "input.flow-contacts__agreed, input#agreed"
        )
      : null)
  );
}

function setContactsBoundary(scope: HTMLElement, actions: Cleanup[]): void {
  const email = contactField(scope, "email");
  const phone = contactField(scope, "phone");
  const marketing = contactField(scope, "marketing-consent");
  [email, phone, marketing].forEach(field => {
    if (field) setLocalContactField(field, actions);
  });
  protectTravelSensitiveContacts(scope, actions);
}

function landingInputs(
  scope: HTMLElement,
  locale: TravelLocale,
  state: TravelPublicState,
  actions: Cleanup[]
): void {
  const destination = inputFor(scope, "destination");
  const departure = inputFor(scope, "departure");
  const returnInput = inputFor(scope, "return");
  const travelers = inputFor(scope, "travelers");
  const dateRange = scope.querySelector<HTMLElement>(
    ".ds-input-date__trigger-range"
  );
  if (dateRange) {
    // The source range is RTL/row in Arabic, even inside Datepicker's LTR shell.
    rememberAttribute(dateRange, "style", actions);
    dateRange.style.direction = locale === "ar" ? "rtl" : "ltr";
  }
  [destination, departure, returnInput, travelers].forEach(field => {
    if (field) {
      setInputEnabled(field, actions, true);
      rememberClass(field, actions);
      const wrapper = fieldContainer(field)?.querySelector(
        ".ds-base-input__wrapper"
      );
      if (wrapper) rememberClass(wrapper, actions);
    }
  });
  if (destination) {
    rememberAttribute(destination, "data-local-field", actions);
    destination.setAttribute("data-local-field", "destination");
    rememberAttribute(destination, "aria-expanded", actions);
    rememberProperty(
      () => destination.value,
      value => {
        destination.value = value;
      },
      actions
    );
    destination.setAttribute("aria-expanded", "false");
    destination.value = state.destination
      ? (DESTINATIONS.find(item => item.key === state.destination)?.[locale] ??
        "")
      : "";
  }
  if (departure) {
    rememberAttribute(departure, "data-local-field", actions);
    departure.setAttribute("data-local-field", "departure");
    setInitialTravelValue(locale, departure, state.departure, actions);
  }
  if (returnInput) {
    rememberAttribute(returnInput, "data-local-field", actions);
    returnInput.setAttribute("data-local-field", "return");
    setInitialTravelValue(locale, returnInput, state.returnDate, actions);
  }
  if (travelers) {
    rememberAttribute(travelers, "data-local-field", actions);
    rememberProperty(
      () => travelers.value,
      value => {
        travelers.value = value;
      },
      actions
    );
    travelers.setAttribute("data-local-field", "travelers");
    travelers.value = travelPartySummary(locale, state.travelers);
    rememberAttribute(travelers, "aria-expanded", actions);
    rememberAttribute(travelers, "aria-haspopup", actions);
    travelers.setAttribute("aria-expanded", "false");
    travelers.setAttribute("aria-haspopup", "dialog");
    const wrapper = fieldContainer(travelers)?.querySelector(
      ".ds-base-input__wrapper"
    );
    if (wrapper) rememberClass(wrapper, actions);
  }
  [destination, departure, returnInput, travelers].forEach(input => {
    if (input) syncTravelInput(input);
  });
}

function setInitialTravelValue(
  locale: TravelLocale,
  input: HTMLInputElement,
  iso: string | null,
  actions: Cleanup[]
): void {
  rememberProperty(
    () => input.value,
    value => {
      input.value = value;
    },
    actions
  );
  rememberAttribute(input, "data-local-travel-iso", actions);
  setInputValueWithoutSnapshot(locale, input, iso);
}

function syncTravelInput(input: HTMLInputElement): void {
  const filled = Boolean(input.value);
  input.classList.toggle("ds-base-input__field--filled", filled);
  fieldContainer(input)
    ?.querySelector(".ds-base-input__wrapper")
    ?.classList.toggle("ds-base-input__wrapper--filled", filled);
}

function setInputValueWithoutSnapshot(
  locale: TravelLocale,
  input: HTMLInputElement,
  iso: string | null
): void {
  input.value = formatTravelDate(locale, iso);
  if (iso) input.setAttribute("data-local-travel-iso", iso);
  else input.removeAttribute("data-local-travel-iso");
  syncTravelInput(input);
}

export function maximumTravelDays(
  destination: TravelDestination | null
): number {
  // The public hero source uses a 60-day branch for Worldwide and US/Canada
  // destinations; the rule is destination-based, not locale-based. The
  // captured all-world option is kept in the same branch as Worldwide.
  return destination === "worldwide" ||
    destination === "worldwide-all" ||
    destination === "usa"
    ? 60
    : 90;
}

export function validTravelReturn(
  departure: string | null,
  returnDate: string | null,
  destination: TravelDestination | null
): boolean {
  if (!validIso(departure) || !validIso(returnDate)) return false;
  const duration =
    Date.parse(`${returnDate}T00:00:00Z`) -
    Date.parse(`${departure}T00:00:00Z`);
  return duration > 0 && duration <= maximumTravelDays(destination) * 86400000;
}

function updateTabClasses(
  scope: HTMLElement,
  selected: TravelTripType,
  actions: Cleanup[],
  locale: TravelLocale,
  destination: TravelDestination | null
): void {
  const byType: Record<TravelTripType, string> = {
    single: ".offer-travel__tab--single",
    multi: ".offer-travel__tab--multi",
    visit: ".offer-travel__tab--last",
  };
  (Object.keys(byType) as TravelTripType[]).forEach(type => {
    const tab = scope.querySelector<HTMLElement>(byType[type]);
    if (!tab) return;
    rememberClass(tab, actions);
    rememberAttribute(tab, "aria-selected", actions);
    tab.classList.toggle("offer-travel__tab--active", type === selected);
    tab.setAttribute("aria-selected", type === selected ? "true" : "false");
  });

  const singleDescription = scope.querySelector<HTMLElement>(
    ".offer-travel__tab--single .offer-travel__tab-desc"
  );
  if (singleDescription) {
    rememberProperty(
      () => singleDescription.textContent,
      value => {
        singleDescription.textContent = value;
      },
      actions
    );
    const maximumDays = maximumTravelDays(destination);
    singleDescription.textContent =
      locale === "ar"
        ? maximumDays === 60
          ? "تصل إلى 60 يوم"
          : "تصل إلى 90 يوما"
        : `Up to ${maximumDays} days`;
  }

  const multiDescription = scope.querySelector<HTMLElement>(
    ".offer-travel__tab--multi .offer-travel__tab-desc"
  );
  if (multiDescription) {
    rememberProperty(
      () => multiDescription.textContent,
      value => {
        multiDescription.textContent = value;
      },
      actions
    );
    multiDescription.textContent =
      locale === "ar" ? "خلال عام واحد" : "Within a year";
  }
  const form = scope.querySelector<HTMLElement>(".travel-form");
  if (form) {
    rememberAttribute(form, "data-local-travel-trip", actions);
    form.dataset.localTravelTrip = selected;
  }
  const departure = inputFor(scope, "departure");
  const returnInput = inputFor(scope, "return");
  const returnBase = returnInput ? fieldContainer(returnInput) : null;
  if (returnBase) {
    rememberAttribute(returnBase, "hidden", actions);
    returnBase.hidden = selected === "multi";
  }
  const label = departure
    ? fieldContainer(departure)?.querySelector("label")
    : null;
  if (label) {
    rememberHtml(label, actions);
    label.textContent =
      selected === "multi"
        ? locale === "ar"
          ? "تاريخ بداية التأمين"
          : "Policy start date"
        : locale === "ar"
          ? "الانطلاق"
          : "Departure";
  }
  syncTravelSidebarTabs(
    scope,
    locale,
    selected,
    maximumTravelDays(destination)
  );
}

/** Install only the public travel landing controls and the observed contacts boundary. */
export function installTravelControls(
  root: HTMLElement,
  context: TravelControlsContext
): () => void {
  const previous = installedRoots.get(root);
  if (previous) previous();
  const outboundPage = outboundPageForRoute(context.route);
  if (outboundPage && outboundPage !== "contacts") {
    const outboundScope = scopeFor(root);
    if (!outboundScope) return () => {};
    const outboundState = travelStateFromQuery(
      parseQuery(context.route).toString()
    );
    const outboundCleanup = installTravelOutboundControls(outboundScope, {
      ...context,
      state: outboundState,
      query: `?${travelQueryFromState(outboundState)}`,
      destinationLabel: travelSummaryDestination(
        context.locale,
        outboundState.destination
      ),
    });
    const cleanupOutbound = () => {
      outboundCleanup();
      installedRoots.delete(root);
    };
    installedRoots.set(root, cleanupOutbound);
    return cleanupOutbound;
  }
  if (
    !isTravelLandingRoute(context.route) &&
    !isTravelContactsRoute(context.route)
  )
    return () => {};
  const scope = scopeFor(root);
  if (!scope) return () => {};

  const actions: Cleanup[] = [];
  const listeners: Cleanup[] = [];
  const queryState = travelStateFromQuery(parseQuery(context.route).toString());
  let state: TravelPublicState = queryState;
  let party: TravelParty =
    lastTravelParty?.query === travelQueryFromState(queryState)
      ? { ...lastTravelParty.party }
      : { adults: state.travelers, children: 0 };
  let travelersPopup: HTMLElement | null = null;
  let travelersOverlay: HTMLElement | null = null;
  let calendarMonth = currentTravelMonth();
  let calendar: HTMLElement | null = null;
  let openCalendarField: CalendarField | null = null;
  let openDestination = false;
  let cleaned = false;
  let restorePopupBody: (() => void) | null = null;
  const lockPopupBody = () => {
    if (!isTravelCalendarMobile(scope.ownerDocument) || restorePopupBody)
      return;
    const body = scope.ownerDocument.body;
    const overflow = body.style.getPropertyValue("overflow");
    const priority = body.style.getPropertyPriority("overflow");
    const hadClass = body.classList.contains("ds-overflow-hidden");
    body.classList.add("ds-overflow-hidden");
    body.style.setProperty("overflow", "hidden");
    restorePopupBody = () => {
      if (overflow) body.style.setProperty("overflow", overflow, priority);
      else body.style.removeProperty("overflow");
      body.classList.toggle("ds-overflow-hidden", hadClass);
      restorePopupBody = null;
    };
  };

  const closeCalendar = () => {
    if (calendar) restorePopupBody?.();
    calendar?.remove();
    calendar = null;
    openCalendarField = null;
  };
  const closeTravelers = () => {
    if (travelersPopup) restorePopupBody?.();
    travelersPopup?.remove();
    travelersOverlay?.remove();
    travelersPopup = null;
    travelersOverlay = null;
    const input = inputFor(scope, "travelers");
    input?.setAttribute("aria-expanded", "false");
    if (input)
      fieldContainer(input)
        ?.querySelector(".ds-base-input__wrapper")
        ?.classList.remove("ds-base-input__wrapper--focus");
  };
  const destinationList = isTravelLandingRoute(context.route)
    ? prepareDestinationList(scope, context.locale, actions)
    : null;
  const destinationInput = inputFor(scope, "destination");
  const promoRoot = scope.querySelector<HTMLElement>(".contacts-promocode");
  const promoToggle =
    promoRoot?.querySelector<HTMLElement>(".accordion-qc__header") ?? null;
  let promoOpen = false;
  const setPromoOpen = (open: boolean): void => {
    promoOpen = open;
    if (promoRoot) {
      promoRoot.setAttribute(
        "data-local-travel-promo-state",
        open ? "open" : "closed"
      );
      promoRoot.classList.toggle("accordion-qc--open", open);
    }
    if (promoToggle)
      promoToggle.setAttribute("aria-expanded", open ? "true" : "false");
  };
  let contactsForm: ReturnType<typeof installOutboundContacts> | null = null;
  const submitContacts = () => {
    if (!contactsForm?.submit()) return;
    sendOutboundProgress(
      context.locale,
      queryState,
      travelSummaryDestination(context.locale, queryState.destination),
      "معلومات الاتصال",
      "التغطية"
    );
    context.navigate(
      `/${context.locale}/travel-insurance/outbound/select-plans?${travelQueryFromState(queryState)}`
    );
  };
  if (isTravelContactsRoute(context.route)) {
    setContactsBoundary(scope, actions);
    contactsForm = installOutboundContacts(scope, context.locale);
    const form = contactsForm;
    actions.push(() => form.cleanup());
    if (promoRoot && promoToggle) {
      rememberAttribute(promoRoot, "data-local-travel-promo-state", actions);
      rememberClass(promoRoot, actions);
      rememberAttribute(promoToggle, "aria-expanded", actions);
      rememberAttribute(promoToggle, "role", actions);
      rememberProperty(
        () => promoToggle.tabIndex,
        value => {
          promoToggle.tabIndex = value;
        },
        actions
      );
      promoToggle.setAttribute("role", "button");
      promoToggle.tabIndex = 0;
      setPromoOpen(false);
    }
    const continueButton =
      scope.querySelector<HTMLElement>(
        '[data-local-action="preview-no-submit"]'
      ) ?? findButton(scope, COPY[context.locale].continue);
    if (continueButton) {
      rememberProperty(
        () => (continueButton as HTMLButtonElement).disabled,
        value => {
          (continueButton as HTMLButtonElement).disabled = value;
        },
        actions
      );
      rememberAttribute(continueButton, "aria-disabled", actions);
      (continueButton as HTMLButtonElement).disabled = false;
      continueButton.removeAttribute("aria-disabled");
      rememberAttribute(continueButton, "data-local-travel-continue", actions);
      continueButton.setAttribute("data-local-travel-continue", "true");
    }
  } else {
    landingInputs(scope, context.locale, state, actions);
    const quoteButton = scope.querySelector<HTMLButtonElement>(
      '[data-local-action="demo"], [data-test="travel-quote-cta"]'
    );
    if (quoteButton) {
      rememberProperty(
        () => quoteButton.disabled,
        value => {
          quoteButton.disabled = value;
        },
        actions
      );
      rememberAttribute(quoteButton, "aria-disabled", actions);
      quoteButton.disabled = false;
      quoteButton.removeAttribute("aria-disabled");
    }
    const tabs: Array<[TravelTripType, string]> = [
      ["single", ".offer-travel__tab--single"],
      ["multi", ".offer-travel__tab--multi"],
      ["visit", ".offer-travel__tab--last"],
    ];
    updateTabClasses(
      scope,
      state.tripType,
      actions,
      context.locale,
      state.destination
    );
    tabs.forEach(([type, selector]) => {
      const tab = scope.querySelector<HTMLElement>(selector);
      if (!tab) return;
      const onTabKey = (event: Event) => {
        event.preventDefault();
        state = { ...state, tripType: type };
        updateTabClasses(
          scope,
          type,
          actions,
          context.locale,
          state.destination
        );
      };
      tab.addEventListener("click", onTabKey);
      listeners.push(() => tab.removeEventListener("click", onTabKey));
    });
  }

  const showDestination = () => {
    if (!destinationList || !destinationInput) return;
    closeCalendar();
    closeTravelers();
    destinationList.hidden = false;
    openDestination = true;
    destinationInput.setAttribute("aria-expanded", "true");
  };
  const hideDestination = () => {
    openDestination = false;
    if (!destinationList || !destinationInput) return;
    destinationList.hidden = true;
    destinationInput.setAttribute("aria-expanded", "false");
  };
  const chooseDestination = (option: HTMLElement) => {
    const key =
      validDestination(option.dataset.localTravelDestination ?? null) ??
      destinationKeyFromLabel(context.locale, option.textContent ?? "");
    if (!key || !destinationInput) return;
    state = { ...state, destination: key };
    if (
      state.returnDate &&
      !validTravelReturn(state.departure, state.returnDate, key)
    ) {
      state = { ...state, returnDate: null };
      const returnInput = inputFor(scope, "return");
      if (returnInput)
        setInputValueWithoutSnapshot(context.locale, returnInput, null);
    }
    destinationInput.value =
      DESTINATIONS.find(item => item.key === key)?.[context.locale] ?? "";
    updateTabClasses(
      scope,
      state.tripType,
      actions,
      context.locale,
      state.destination
    );
    syncTravelInput(destinationInput);
    clearError(destinationInput);
    hideDestination();
  };
  const openDate = (field: CalendarField) => {
    closeCalendar();
    hideDestination();
    closeTravelers();
    if (state.tripType === "multi" || (field === "return" && !state.departure))
      field = "departure";
    const input = inputFor(scope, field);
    if (!input) return;
    calendar = makeTravelCalendar(
      scope.ownerDocument,
      context.locale,
      state.departure,
      field,
      maximumTravelDays(state.destination),
      calendarMonth,
      state.tripType === "multi",
      state.returnDate
    );
    const host =
      input.closest<HTMLElement>(".travel-form__dates-wrapper") ?? scope;
    // Native phone modal is teleported out of the form, whose desktop menu
    // border/width rules must not leak into the inline phone calendar.
    (isTravelCalendarMobile(scope.ownerDocument) ? scope : host).appendChild(
      calendar
    );
    lockPopupBody();
    fitTravelCalendar(calendar, host, context.locale);
    openCalendarField = field;
  };
  const openTravelers = () => {
    closeCalendar();
    hideDestination();
    const host = scope.querySelector<HTMLElement>(
      ".travellers-widget__container"
    );
    const input = inputFor(scope, "travelers");
    if (!host || !input) return;
    travelersPopup = makeTravelersPopup(scope.ownerDocument, context.locale);
    syncTravelersPopup(travelersPopup, party);
    travelersOverlay = scope.ownerDocument.createElement("div");
    travelersOverlay.className = "travellers-widget__popup-overlay";
    travelersOverlay.setAttribute("data-v-c7cd744c", "");
    travelersOverlay.setAttribute("data-local-travel-travelers-close", "");
    host.append(travelersOverlay, travelersPopup);
    lockPopupBody();
    input.setAttribute("aria-expanded", "true");
    fieldContainer(input)
      ?.querySelector(".ds-base-input__wrapper")
      ?.classList.add("ds-base-input__wrapper--focus");
  };
  const chooseDate = (iso: string) => {
    if (!openCalendarField || !validIso(iso)) return;
    const field = openCalendarField;
    if (
      field === "return" &&
      !validTravelReturn(state.departure, iso, state.destination)
    )
      return;
    state =
      field === "departure"
        ? { ...state, departure: iso, returnDate: null }
        : { ...state, returnDate: iso };
    const input = inputFor(scope, field);
    if (input) setInputValueWithoutSnapshot(context.locale, input, iso);
    if (input) clearError(input);
    if (field === "departure") {
      const returnInput = inputFor(scope, "return");
      if (returnInput)
        setInputValueWithoutSnapshot(context.locale, returnInput, null);
      if (state.tripType === "multi") {
        if (!isTravelCalendarMobile(scope.ownerDocument)) closeCalendar();
        else openDate("departure");
        return;
      }
      openCalendarField = "return";
      if (calendar) {
        const replacement = makeTravelCalendar(
          scope.ownerDocument,
          context.locale,
          iso,
          "return",
          maximumTravelDays(state.destination),
          calendarMonth,
          false,
          state.returnDate
        );
        calendar.replaceWith(replacement);
        calendar = replacement;
        const host = input?.closest<HTMLElement>(".travel-form__dates-wrapper");
        if (host) fitTravelCalendar(calendar, host, context.locale);
      }
    } else if (isTravelCalendarMobile(scope.ownerDocument)) openDate("return");
    else closeCalendar();
  };
  const landingQuery = () => {
    const current = publicStateFromDom(context.locale, state, scope);
    return travelQueryFromState(
      current.tripType === "multi" ? { ...current, returnDate: null } : current
    );
  };
  const validateLanding = (): boolean => {
    const current = publicStateFromDom(context.locale, state, scope);
    state = current;
    let valid = true;
    const destination = inputFor(scope, "destination");
    const departure = inputFor(scope, "departure");
    const returnInput = inputFor(scope, "return");
    [destination, departure, returnInput].forEach(field => {
      if (field) clearError(field);
    });
    if (!current.destination && destination) {
      markError(destination, COPY[context.locale].destinationRequired, actions);
      valid = false;
    }
    if (!validIso(current.departure) && departure) {
      markError(departure, COPY[context.locale].dateRequired, actions);
      valid = false;
    }
    if (
      current.tripType !== "multi" &&
      !validTravelReturn(
        current.departure,
        current.returnDate,
        current.destination
      ) &&
      returnInput
    ) {
      markError(returnInput, COPY[context.locale].dateRequired, actions);
      valid = false;
    }
    return valid;
  };

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (!scope.contains(target)) {
      closeCalendar();
      hideDestination();
      closeTravelers();
      return;
    }
    if (isTravelContactsRoute(context.route)) {
      const promoTarget = target.closest<HTMLElement>(
        '[data-local-travel-promo-toggle="true"], .contacts-promocode .accordion-qc__header'
      );
      if (promoTarget && promoToggle && promoRoot?.contains(promoTarget)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        setPromoOpen(!promoOpen);
        return;
      }
      const back = target.closest<HTMLElement>(
        ".back-button-qc, .flow-widget__header-return, .return_rr"
      );
      if (back) {
        event.preventDefault();
        event.stopImmediatePropagation();
        context.navigate(
          `/${context.locale}/travel-insurance${
            parseQuery(context.route).toString()
              ? `?${parseQuery(context.route).toString()}`
              : ""
          }`
        );
        return;
      }
      const continueButton = target.closest<HTMLElement>(
        '[data-local-action="preview-no-submit"], [data-local-travel-continue="true"], [data-test="flow-contacts-proceed"]'
      );
      if (continueButton) {
        event.preventDefault();
        event.stopImmediatePropagation();
        submitContacts();
        return;
      }
      return;
    }

    const insideDestination = Boolean(
      target.closest(".travel-form__destination")
    );
    const insideDate = Boolean(
      target.closest(
        'input[data-local-field="departure"], input[data-local-field="return"], [data-test="InputDateQC"], [data-local-travel-calendar]'
      )
    );
    if (openDestination && !insideDestination) hideDestination();
    if (calendar && !insideDate) closeCalendar();
    if (travelersPopup && !target.closest(".travellers-widget"))
      closeTravelers();

    const tab = target.closest<HTMLElement>(
      ".offer-travel__tab--single, .offer-travel__tab--multi, .offer-travel__tab--last, [data-local-travel-trip-type], [data-local-travel-visit]"
    );
    if (tab) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const type: TravelTripType =
        tab.dataset.localTravelTripType === "multi" ||
        tab.classList.contains("offer-travel__tab--multi")
          ? "multi"
          : tab.hasAttribute("data-local-travel-visit") ||
              tab.classList.contains("offer-travel__tab--last")
            ? "visit"
            : "single";
      if (type === "visit") {
        context.navigate(`/${context.locale}/visitors`);
        return;
      }
      closeCalendar();
      closeTravelers();
      state = { ...state, tripType: type };
      updateTabClasses(scope, type, actions, context.locale, state.destination);
      return;
    }
    const destinationTarget = target.closest<HTMLElement>(
      '.travel-form__destination, input[data-local-field="destination"]'
    );
    if (destinationTarget) {
      const option = target.closest<HTMLElement>(
        "[data-local-travel-destination]"
      );
      if (option && destinationTarget.contains(option)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        chooseDestination(option);
      } else if (!openDestination) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showDestination();
      } else {
        event.preventDefault();
        event.stopImmediatePropagation();
        hideDestination();
      }
      return;
    }
    const calendarClose = target.closest("[data-local-travel-calendar-close]");
    if (calendarClose && (calendar?.contains(calendarClose) || calendarClose.closest(".ds-modal"))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeCalendar();
      return;
    }
    const calendarField = target.closest<HTMLInputElement>(
      "[data-local-travel-calendar-field]"
    );
    if (calendarField && calendar?.contains(calendarField)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openDate(calendarField.dataset.localTravelCalendarField as CalendarField);
      return;
    }
    const monthStep = target.closest<HTMLElement>(
      "[data-local-travel-month-step]"
    );
    if (monthStep && calendar?.contains(monthStep) && openCalendarField) {
      event.preventDefault();
      event.stopImmediatePropagation();
      calendarMonth = normalizeTravelCalendarMonth(
        calendarMonth + Number(monthStep.dataset.localTravelMonthStep),
        state.tripType === "multi" ||
          isTravelCalendarMobile(scope.ownerDocument)
      );
      const replacement = makeTravelCalendar(
        scope.ownerDocument,
        context.locale,
        state.departure,
        openCalendarField,
        maximumTravelDays(state.destination),
        calendarMonth,
        state.tripType === "multi",
        state.returnDate
      );
      const host = calendar.parentElement;
      calendar.replaceWith(replacement);
      calendar = replacement;
      if (host) fitTravelCalendar(calendar, host, context.locale);
      return;
    }
    const dateTarget = target.closest<HTMLElement>(
      'input[data-local-field="departure"], input[data-local-field="return"], [data-test="InputDateQC"]'
    );
    if (dateTarget && !calendar?.contains(target)) {
      const clickedInput = target.closest<HTMLInputElement>(
        'input[data-local-field="departure"], input[data-local-field="return"]'
      );
      const clickedContainer = target.closest<HTMLElement>(".ds-base-input");
      const containerInput = clickedContainer?.querySelector<HTMLInputElement>(
        'input[data-local-field="departure"], input[data-local-field="return"]'
      );
      const field: CalendarField =
        (clickedInput ?? containerInput)?.dataset.localField === "return"
          ? "return"
          : "departure";
      if (!calendar || openCalendarField !== field) openDate(field);
      else closeCalendar();
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const day = target.closest<HTMLElement>("[data-local-travel-date]");
    if (day && calendar?.contains(day) && !day.hasAttribute("disabled")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      chooseDate(day.dataset.localTravelDate ?? "");
      return;
    }
    const partyButton = target.closest<HTMLButtonElement>(
      "[data-local-travel-party-group]"
    );
    if (partyButton && travelersPopup?.contains(partyButton)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (partyButton.disabled) return;
      const group = partyButton.dataset
        .localTravelPartyGroup as keyof TravelParty;
      party = changeTravelParty(
        party,
        group,
        Number(partyButton.dataset.localTravelPartyDelta)
      );
      state = { ...state, travelers: party.adults + party.children };
      const input = inputFor(scope, "travelers");
      if (input) {
        input.value = travelPartySummary(context.locale, state.travelers);
        syncTravelInput(input);
      }
      syncTravelersPopup(travelersPopup, party);
      return;
    }
    if (target.closest("[data-local-travel-travelers-close]")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeTravelers();
      return;
    }
    if (target.closest(".travellers-widget__link")) return;
    const travelers = target.closest<HTMLElement>(
      '.travellers-widget, input[data-local-field="travelers"]'
    );
    if (travelers) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!travelersPopup) openTravelers();
      else if (!travelersPopup.contains(target)) closeTravelers();
      return;
    }
    const quote = target.closest<HTMLElement>(
      '[data-local-action="demo"], .travel-form > .grid-list-small > button.ds-base-button--primary'
    );
    if (
      quote &&
      (quote.dataset.localAction === "demo" ||
        quote.textContent?.includes(COPY[context.locale].quote))
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!validateLanding()) return;
      const query = landingQuery();
      lastTravelParty = { query, party: { ...party } };
      context.navigate(
        `/${context.locale}/travel-insurance/outbound/contacts?${query}`
      );
    }
  };

  const handleKeydown = (event: KeyboardEvent) => {
    const target = event.target;
    if (event.key === "Escape") {
      if (calendar || openDestination || travelersPopup) {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeCalendar();
        hideDestination();
        closeTravelers();
      }
      return;
    }
    if (!(target instanceof Element) || !scope.contains(target)) return;
    if (
      (event.key === "Enter" || event.key === " ") &&
      target.matches('.travellers-widget__popup-header-close[role="button"]')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeTravelers();
      return;
    }
    if (
      (event.key === "Enter" || event.key === " ") &&
      target.matches('input[data-local-field="travelers"]')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (travelersPopup) closeTravelers();
      else openTravelers();
      return;
    }
    if (
      isTravelContactsRoute(context.route) &&
      (event.key === "Enter" || event.key === " ") &&
      promoToggle &&
      (target === promoToggle || promoToggle.contains(target))
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      setPromoOpen(!promoOpen);
      return;
    }
    if (
      (event.key === "Enter" || event.key === " ") &&
      target.matches("[data-local-travel-destination]")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      chooseDestination(target as HTMLElement);
      return;
    }
    if (
      event.key === "Enter" &&
      target.matches('input[data-local-field="destination"]')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      showDestination();
    }
  };
  const handleSubmit = (event: SubmitEvent) => {
    if (!scope.contains(event.target as Node)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (isTravelLandingRoute(context.route)) validateLanding();
    else submitContacts();
  };

  root.addEventListener("click", handleClick, true);
  root.addEventListener("keydown", handleKeydown, true);
  root.addEventListener("submit", handleSubmit, true);
  // The mobile sheet is portaled outside `root`; capture close taps at document level.
  const onSheetClose = (event: Event) => {
    const target = event.target as Element | null;
    const hit = target?.closest("[data-local-travel-calendar-close]");
    if (!hit || !calendar || !calendar.contains(hit)) return;
    event.preventDefault();
    event.stopPropagation();
    closeCalendar();
  };
  const sheetDoc = scope.ownerDocument;
  sheetDoc.addEventListener("click", onSheetClose, true);
  actions.push(() => sheetDoc.removeEventListener("click", onSheetClose, true));
  // Direct binding: the sheet is portaled outside `root`, so bind every close target as it appears.
  const bindSheetClosers = () => {
    sheetDoc.querySelectorAll<HTMLElement>("[data-local-travel-calendar-close]").forEach(el => {
      if (el.dataset.qicCloseBound === "1") return;
      el.dataset.qicCloseBound = "1";
      el.addEventListener("click", (event: Event) => {
        event.preventDefault();
        event.stopPropagation();
        const sheet = (event.currentTarget as Element).closest(".ds-modal");
        closeCalendar();
        if (sheet && sheet.isConnected) sheet.remove();
      });
    });
  };
  const sheetObserver = new MutationObserver(bindSheetClosers);
  sheetObserver.observe(sheetDoc.body, { childList: true, subtree: true });
  actions.push(() => sheetObserver.disconnect());
  const onSheetClosed = () => closeCalendar();
  sheetDoc.addEventListener("qic-travel-sheet-close", onSheetClosed);
  actions.push(() => sheetDoc.removeEventListener("qic-travel-sheet-close", onSheetClosed));
  const onTravelersClosed = () => closeTravelers();
  sheetDoc.addEventListener("qic-travel-travelers-close", onTravelersClosed);
  actions.push(() =>
    sheetDoc.removeEventListener("qic-travel-travelers-close", onTravelersClosed)
  );
  bindSheetClosers();
  listeners.push(() => root.removeEventListener("click", handleClick, true));
  listeners.push(() =>
    root.removeEventListener("keydown", handleKeydown, true)
  );
  listeners.push(() => root.removeEventListener("submit", handleSubmit, true));

  if (isTravelLandingRoute(context.route)) {
    actions.push(
      installTravelScrollLayout(root, scope, context.locale, () => {
        closeCalendar();
        hideDestination();
        closeTravelers();
        syncTravelSidebarTabs(
          scope,
          context.locale,
          state.tripType,
          maximumTravelDays(state.destination)
        );
      })
    );
  }

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    closeCalendar();
    closeTravelers();
    restorePopupBody?.();
    listeners.forEach(remove => remove());
    for (let index = actions.length - 1; index >= 0; index -= 1)
      actions[index]();
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}

export const installTravelProductControls = installTravelControls;
