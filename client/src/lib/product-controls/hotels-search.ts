import { captureForPath } from "../original-flow-pages";

/**
 * Local replica of the public hotels search form (destination autocomplete,
 * stay range calendar and guests counters) on /{locale}/travel/hotels.
 * Markup and class names follow the captured source widgets. Destination
 * suggestions come from a static capture of public keyword searches; nothing
 * is sent or stored.
 */

type Locale = "ar" | "en";
type Cleanup = () => void;

export type HotelsSearchContext = {
  locale: Locale;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
  /** Prefill (results page): stay keys parsed from the current URL. */
  initial?: URLSearchParams;
  /**
   * Hotel details stay form: no destination field; the dates/guests widgets
   * live in `root`, `submit` triggers `onSubmit` with the stay query.
   */
  stay?: {
    root: HTMLElement;
    submit: HTMLElement | null;
    onSubmit: (params: URLSearchParams) => void;
    /** Calendar menu offset relative to the datepicker root. */
    menuOffset?: () => { top: number; left: number };
  };
};

export type HotelDestination = {
  id: string;
  name: string;
  country: string;
  state: string;
  type: string;
  lat: number;
  long: number;
  icon: string;
};

type CatalogEntry = [string, string, string, string, string, number, number, string];
type Catalog = Record<
  Locale,
  { keys: Record<string, number[]>; entries: CatalogEntry[] }
>;

/** Local copies of webcdn.static.qic.online/qatar/mobile/city-icons/*.svg */
const ICON_BASE = "/qic-product-assets/city-icons/";
const MAX_NIGHTS = 28;
const ADULTS_MIN = 1;
const ADULTS_MAX = 30;
const CHILDREN_MAX = 8;
const CAL_HASH = "b68a4ab5";
const STAY_HASH = "67dfa1be";
const DEST_HASH = "d6c2d946";
const E = "<!---->";

const DEFAULTS: Record<Locale, HotelDestination[]> = {
  ar: [
    { id: "239450", name: "الدوحة", country: "قطر", state: "", type: "city", lat: 25.285448, long: 51.53104, icon: "pin" },
    { id: "467211", name: "لندن", country: "المملكة المتحدة", state: "", type: "city", lat: 51.50746, long: -0.127673, icon: "pin" },
    { id: "228786", name: "دبي", country: "الإمارات العربية المتحدة", state: "", type: "state", lat: 25.110714, long: 55.394882, icon: "pin" },
  ],
  en: [
    { id: "224115", name: "Doha", country: "Qatar", state: "", type: "city", lat: 25.285448, long: 51.53104, icon: "pin" },
    { id: "437162", name: "London", country: "United Kingdom", state: "", type: "city", lat: 51.50746, long: -0.127673, icon: "pin" },
    { id: "213394", name: "Dubai", country: "United Arab Emirates", state: "", type: "state", lat: 25.110714, long: 55.394882, icon: "pin" },
  ],
};

const TEXT = {
  ar: {
    placeholder: "المدينة، أو المعلم السياحي، أو الفندق",
    emptyTitle: "لا توجد نتائج مطابقة",
    emptySubtitle: "جرّب البحث المدينة، أو المعلم السياحي، أو الفندق",
    hotel: "فندق",
    poi: "معلم سياحي",
    pickDates: "اختر تواريخ رحلتك",
    adults: "الراشدين",
    adultsSub: "13 عامًا فما فوق",
    children: "الأطفال",
    childrenSub: "الأعمار 0-12",
    months: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
    shortMonths: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
    days: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
    unavailable:
      "نتائج البحث لهذه الوجهة غير متاحة في النسخة المحلية. لم تُرسل أي بيانات.",
  },
  en: {
    placeholder: "City, attraction, or hotel",
    emptyTitle: "No matching results",
    emptySubtitle: "Try searching by&nbsp;city,&nbsp;attraction, or hotel",
    hotel: "Hotel",
    poi: "",
    pickDates: "Select your travel dates",
    adults: "Adults",
    adultsSub: "Ages 13 or above",
    children: "Children",
    childrenSub: "Ages 0–12",
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
    shortMonths: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    unavailable:
      "Search results for this destination are not available in the local copy. No data was sent.",
  },
} as const;

const SVG_STYLE =
  'style="display: inline-block; min-width: 24px; min-height: 24px;"';
const PREV_SVG = `<svg data-v-${CAL_HASH}="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" ${SVG_STYLE} viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M15.7071 5.29289C16.0976 5.68342 16.0976 6.31658 15.7071 6.70711L10.4142 12L15.7071 17.2929C16.0976 17.6834 16.0976 18.3166 15.7071 18.7071C15.3166 19.0976 14.6834 19.0976 14.2929 18.7071L8.29289 12.7071C7.90237 12.3166 7.90237 11.6834 8.29289 11.2929L14.2929 5.29289C14.6834 4.90237 15.3166 4.90237 15.7071 5.29289Z" fill="var(--colorIcnSrfPrimary)"></path></svg>`;
const NEXT_SVG = `<svg data-v-${CAL_HASH}="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" width="24" height="24" ${SVG_STYLE}><path fill-rule="evenodd" clip-rule="evenodd" d="M8.2929 5.29289C8.68342 4.90237 9.31658 4.90237 9.70711 5.29289L15.7071 11.2929C16.0976 11.6834 16.0976 12.3166 15.7071 12.7071L9.70711 18.7071C9.31658 19.0976 8.68342 19.0976 8.29289 18.7071C7.90237 18.3166 7.90237 17.6834 8.29289 17.2929L13.5858 12L8.2929 6.70711C7.90237 6.31658 7.90237 5.68342 8.2929 5.29289Z" fill="var(--colorIcnSrfPrimary)"></path></svg>`;
const MINUS_PATH =
  "M4 12C4 11.4477 4.44772 11 5 11H19C19.5523 11 20 11.4477 20 12C20 12.5523 19.5523 13 19 13H5C4.44772 13 4 12.5523 4 12Z";
const PLUS_PATH =
  "M12 6C12.5523 6 13 6.44772 13 7V11H17C17.5523 11 18 11.4477 18 12C18 12.5523 17.5523 13 17 13H13V17C13 17.5523 12.5523 18 12 18C11.4477 18 11 17.5523 11 17V13H7C6.44772 13 6 12.5523 6 12C6 11.4477 6.44772 11 7 11H11V7C11 6.44772 11.4477 6 12 6Z";
const EMPTY_SVG = `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" ${SVG_STYLE} viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M11.5 4C7.35786 4 4 7.35786 4 11.5C4 15.6421 7.35786 19 11.5 19C13.5131 19 15.341 18.2069 16.6881 16.916C16.7192 16.8729 16.7542 16.8317 16.793 16.7929C16.8318 16.7541 16.873 16.7191 16.9161 16.688C18.2069 15.3409 19 13.5131 19 11.5C19 7.35786 15.6421 4 11.5 4ZM18.8876 17.4733C20.2086 15.8414 21 13.7631 21 11.5C21 6.25329 16.7467 2 11.5 2C6.25329 2 2 6.25329 2 11.5C2 16.7467 6.25329 21 11.5 21C13.7632 21 15.8415 20.2086 17.4734 18.8875L20.2929 21.7071C20.6834 22.0976 21.3166 22.0976 21.7071 21.7071C22.0976 21.3166 22.0976 20.6834 21.7071 20.2929L18.8876 17.4733Z" fill="var(--colorIcnSrfTertiary)"></path><path d="M10.5 16C10.5 15.4477 10.9477 15 11.5 15C12.0523 15 12.5 15.4477 12.5 16C12.5 16.5523 12.0523 17 11.5 17C10.9477 17 10.5 16.5523 10.5 16ZM10.5 8C10.5 7.44772 10.9477 7 11.5 7C12.0523 7 12.5 7.44772 12.5 8V12C12.5 12.5523 12.0523 13 11.5 13C10.9477 13 10.5 12.5523 10.5 12V8Z" fill="var(--colorIcnSrfTertiary)"></path></svg>`;

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Same-length normalization so match indices map back onto the raw name. */
function norm(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه");
}

// ---------- labels ----------

export function nightsLabel(locale: Locale, nights: number): string {
  if (locale === "en") return nights === 1 ? "1 night" : `${nights} nights`;
  if (nights === 1) return "ليلة واحدة";
  if (nights === 2) return "ليلتين";
  if (nights <= 10) return `${nights} ليالي`;
  return `${nights} ليلة`;
}

export function guestsLabel(locale: Locale, total: number): string {
  if (locale === "en") return total === 1 ? "1 guest" : `${total} guests`;
  if (total === 1) return "ضيف واحد";
  if (total === 2) return "ضيفين";
  if (total <= 10) return `${total} ضيوف`;
  return `${total} ضيف`;
}

export function destinationSubtitle(locale: Locale, item: HotelDestination): string {
  if (item.type === "property") return TEXT[locale].hotel;
  if (locale === "ar" && item.type === "pointofinterest") return TEXT.ar.poi;
  return item.state ? `${item.state}, ${item.country}` : item.country;
}

export function destinationValue(item: HotelDestination): string {
  return `${item.name}, ${item.country}`;
}

// ---------- dates ----------

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}
function sameDay(a: Date | null, b: Date | null): boolean {
  return !!a && !!b && a.getTime() === b.getTime();
}
function dayDiff(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86400000);
}
export function isoDate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}
export function displayDate(locale: Locale, date: Date): string {
  const month = TEXT[locale].shortMonths[date.getMonth()];
  return locale === "ar"
    ? `\u200f${date.getDate()} ${month} ${date.getFullYear()}`
    : `${date.getDate()} ${month} ${date.getFullYear()}`;
}
/** Source default preview: the coming Friday to Saturday. */
export function defaultStay(today: Date): [Date, Date] {
  const base = startOfDay(today);
  const start = addDays(base, (5 - base.getDay() + 7) % 7);
  return [start, addDays(start, 1)];
}

// ---------- catalog ----------

let catalogPromise: Promise<Catalog> | null = null;
function loadCatalog(): Promise<Catalog> {
  if (!catalogPromise)
    catalogPromise = import("./hotels-destinations.json").then(
      module => (module.default ?? module) as unknown as Catalog
    );
  return catalogPromise;
}
function toDestination(entry: CatalogEntry): HotelDestination {
  const [id, name, country, state, type, lat, long, icon] = entry;
  return { id, name, country, state, type, lat, long, icon };
}

export function searchDestinations(
  catalog: Catalog | null,
  locale: Locale,
  query: string
): HotelDestination[] {
  const q = norm(query.trim());
  if (q.length < 2 || !catalog) return DEFAULTS[locale];
  const data = catalog[locale];
  const exact = Object.keys(data.keys).find(key => norm(key) === q);
  if (exact) return data.keys[exact].map(i => toDestination(data.entries[i]));
  const order: number[] = [];
  const seen = new Set<number>();
  const push = (i: number) => {
    if (!seen.has(i) && norm(data.entries[i][1]).includes(q)) {
      seen.add(i);
      order.push(i);
    }
  };
  Object.keys(data.keys)
    .filter(key => norm(key).startsWith(q))
    .forEach(key => data.keys[key].forEach(push));
  data.entries.forEach((entry, i) => {
    if (norm(entry[1]).startsWith(q)) push(i);
  });
  data.entries.forEach((_entry, i) => push(i));
  const items = order.map(i => toDestination(data.entries[i]));
  const places = items.filter(item => item.type !== "property").slice(0, 10);
  const hotels = items.filter(item => item.type === "property").slice(0, 10);
  return [...places, ...hotels];
}

function highlighted(name: string, query: string): string {
  const q = norm(query.trim());
  const at = q.length >= 2 ? norm(name).indexOf(q) : -1;
  if (at < 0) return `${esc(name)}${E}`;
  return `${esc(name.slice(0, at))}<mark data-v-${DEST_HASH}="" class="destination-select__match">${esc(name.slice(at, at + q.length))}</mark>${esc(name.slice(at + q.length))}`;
}

function optionHtml(locale: Locale, item: HotelDestination, index: number, query: string): string {
  const v = `data-v-${DEST_HASH}=""`;
  return `<div class="ds-dropdown-option text-small-medium ds-base-dropdown__option ds-base-dropdown__option--divider" data-test="DropdownOptionQC-${index}" data-local-hotel-option="${index}"><span class="ds-dropdown-option__inner">${E}${E}<div class="ds-dropdown-option__before-text"><picture ${v} class="destination-select__icon" width="24" height="24" loading="lazy">${E}<img class="destination-select__icon" width="24" height="24" loading="lazy" src="${ICON_BASE}${esc(item.icon || "pin")}.svg" alt=""></picture></div><span class="ds-dropdown-option__label"><span ${v} class="destination-select__option"><span ${v} class="text-small-medium"><bdi ${v}>${highlighted(item.name, query)}</bdi></span><span ${v} class="destination-select__subtitle caption-medium"><bdi ${v}>${esc(destinationSubtitle(locale, item))}</bdi></span></span>${E}</span><div class="ds-dropdown-option__after-text-slot"></div><div class="ds-dropdown-option__end">${E}${E}<div class="ds-dropdown-option__after-text"><div class="ds-dropdown-option__icon-placeholder"></div></div></div></span></div>`;
}

// ---------- controller ----------

export function installHotelsSearch(
  scope: HTMLElement,
  context: HotelsSearchContext
): Cleanup {
  const stayForm = context.stay;
  const form: HTMLElement | null =
    stayForm?.root ?? scope.querySelector<HTMLFormElement>("form.hotels-search-form");
  const destInput = stayForm
    ? null
    : form?.querySelector<HTMLInputElement>(
        '[data-test="hotels-search-form-destination-input"]'
      );
  const dpMain = form?.querySelector<HTMLElement>(
    '[data-test="hotels-search-form-dates-datepicker"]'
  );
  const guestsRoot = form?.querySelector<HTMLElement>(".guests-input");
  const guestsInput = form?.querySelector<HTMLInputElement>(
    '[data-test="hotels-search-form-guests"]'
  );
  if (!form || (!destInput && !stayForm) || !dpMain || !guestsRoot || !guestsInput)
    return () => {};

  const { locale } = context;
  const t = TEXT[locale];
  const rtl = locale === "ar";
  const destRoot: HTMLElement | null = destInput
    ? destInput.closest<HTMLElement>(".ds-base-select") ?? destInput
    : null;
  const destWrapper = destInput?.closest<HTMLElement>(".ds-base-input__wrapper") ?? null;
  const chevron = destRoot?.querySelector<SVGElement>(".ds-base-select__arrow, svg") ?? null;
  const chevronPath = chevron?.querySelector("path");
  const chevronFill = chevronPath?.getAttribute("fill") ?? "";
  const trigger = dpMain.querySelector<HTMLElement>(".ds-input-date__trigger-range");
  const dateInputs = Array.from(
    dpMain.querySelectorAll<HTMLInputElement>('input[data-test="InputQC"]')
  );
  const menuHost = dpMain.children[1] as HTMLElement | undefined;
  const guestsWrapper = guestsInput.closest<HTMLElement>(".ds-base-input__wrapper");
  if (!trigger || dateInputs.length < 2 || !menuHost) return () => {};

  let catalog: Catalog | null = null;
  let destination: HotelDestination | null = null;
  let query = "";
  let results: HotelDestination[] = DEFAULTS[locale];
  let dropdown: HTMLElement | null = null;
  let start: Date | null = null;
  let end: Date | null = null;
  let picking: Date | null = null;
  let hover: Date | null = null;
  let view = new Date();
  let compact = false;
  let lastPick: Date | null = null;
  let datesOpen = false;
  let adults = 2;
  let children = 0;
  let popover: HTMLElement | null = null;
  let disposed = false;
  const listeners: Cleanup[] = [];
  const on = <K extends keyof HTMLElementEventMap>(
    target: HTMLElement | Document | Window,
    type: K,
    handler: (event: HTMLElementEventMap[K]) => void,
    capture = false
  ) => {
    target.addEventListener(type, handler as EventListener, capture);
    listeners.push(() =>
      target.removeEventListener(type, handler as EventListener, capture)
    );
  };

  loadCatalog()
    .then(value => {
      catalog = value;
      if (!disposed && dropdown) refreshResults();
    })
    .catch(() => {});

  guestsInput.value = guestsLabel(locale, adults + children);

  // Source datepicker sets --dp-direction on its root; without it the
  // arrival/departure inputs render swapped in RTL.
  const previousDirection = dpMain.style.getPropertyValue("--dp-direction");
  if (rtl) dpMain.style.setProperty("--dp-direction", "rtl");
  listeners.push(() => {
    if (previousDirection) dpMain.style.setProperty("--dp-direction", previousDirection);
    else dpMain.style.removeProperty("--dp-direction");
  });

  if (context.initial) {
    const parse = (value: string | null): Date | null => {
      const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
    };
    const s = parse(context.initial.get("checkin_date"));
    const e = parse(context.initial.get("checkout_date"));
    if (s && e && e > s) {
      start = s;
      end = e;
    }
    const a = Number(context.initial.get("qty_adults"));
    const c = Number(context.initial.get("qty_children"));
    if (Number.isInteger(a) && a >= ADULTS_MIN && a <= ADULTS_MAX) adults = a;
    if (Number.isInteger(c) && c >= 0 && c <= CHILDREN_MAX) children = c;
    destination = DEFAULTS[locale][0];
    if (destInput) {
      destInput.value = destinationValue(destination);
      destWrapper?.classList.add("ds-base-input__wrapper--filled");
      destInput.classList.add("ds-base-input__field--filled");
    }
    guestsInput.value = guestsLabel(locale, adults + children);
    updateDateInputs();
  }

  // ----- destination -----
  function setDestFocus(focused: boolean) {
    destWrapper?.classList.toggle("ds-base-input__wrapper--focus", focused);
    destInput!.classList.toggle("ds-base-input__field--focus", focused);
    destInput!.classList.toggle(
      "ds-base-input__field--placeholder",
      focused && !destInput!.value
    );
    destInput!.placeholder = focused ? t.placeholder : " ";
    chevron?.classList.toggle("ds-base-select__arrow--active", focused);
    if (chevronPath)
      chevronPath.setAttribute(
        "fill",
        focused ? "var(--colorIcnInputHover)" : chevronFill
      );
  }
  function setDestFilled() {
    const filled = !!destInput!.value;
    destWrapper?.classList.toggle("ds-base-input__wrapper--filled", filled && !dropdown);
    destInput!.classList.toggle("ds-base-input__field--filled", filled && !dropdown);
  }
  function positionDropdown() {
    if (!dropdown) return;
    const box = destInput!
      .closest<HTMLElement>(".ds-base-input")!
      .getBoundingClientRect();
    const parent = (dropdown.offsetParent as HTMLElement | null) ?? document.body;
    const base =
      parent === document.body || parent === document.documentElement
        ? { left: -window.scrollX, top: -window.scrollY }
        : parent.getBoundingClientRect();
    dropdown.style.width = `${box.width}px`;
    dropdown.style.top = `${box.bottom - base.top + 4}px`;
    dropdown.style.left = `${box.left - base.left}px`;
  }
  function renderDropdown() {
    if (!dropdown) return;
    const searching = norm(query.trim()).length >= 2;
    const empty = results.length === 0;
    const height = empty ? 48 : Math.min(316, results.length * 63 + 1);
    dropdown.className = [
      "ds-base-dropdown",
      searching ? "ds-base-dropdown--with-scroll" : "",
      empty ? "ds-base-dropdown--empty" : "",
      rtl ? "ds-base-dropdown--rtl" : "",
      "ds-base-select__dropdown",
    ]
      .filter(Boolean)
      .join(" ");
    dropdown.style.setProperty("--v2f8120d8", `${height}px`);
    dropdown.style.setProperty("--effedd7c", `${height}px`);
    dropdown.innerHTML = empty
      ? `<div class="ds-base-dropdown__inner"><div class="ds-base-dropdown__empty-list">${EMPTY_SVG}<div class="ds-base-dropdown__empty-list-text"><div class="text-medium ds-base-dropdown__empty-list-title">${t.emptyTitle}</div><div class="text-small-medium ds-base-dropdown__empty-list-subtitle">${t.emptySubtitle}</div></div></div></div>`
      : `<div class="ds-base-dropdown__inner">${results
          .map((item, i) => optionHtml(locale, item, i, searching ? query : ""))
          .join("")}</div>`;
    dropdown.scrollTop = 0;
    positionDropdown();
  }
  function refreshResults() {
    results = searchDestinations(catalog, locale, query);
    renderDropdown();
  }
  function openDest() {
    if (dropdown) return;
    closeDates();
    closeGuests();
    dropdown = document.createElement("div");
    dropdown.setAttribute("data-test", "hotels-search-form-destination-dropdown");
    dropdown.style.position = "absolute";
    dropdown.style.zIndex = "10000";
    scope.appendChild(dropdown);
    query = destination && destInput!.value === destinationValue(destination) ? "" : destInput!.value;
    setDestFocus(true);
    setDestFilled();
    refreshResults();
  }
  function closeDest() {
    if (!dropdown) return;
    dropdown.remove();
    dropdown = null;
    destInput!.value = destination ? destinationValue(destination) : "";
    query = "";
    setDestFocus(false);
    setDestFilled();
    if (document.activeElement === destInput) destInput!.blur();
  }
  function selectDestination(item: HotelDestination) {
    destination = item;
    destInput!.value = destinationValue(item);
    closeDest();
    openDates();
  }

  if (destInput) {
  on(destInput!, "focus", () => openDest());
  on(destInput!, "click", () => openDest());
  on(destInput!, "input", () => {
    if (!dropdown) openDest();
    query = destInput!.value;
    destInput!.classList.toggle("ds-base-input__field--placeholder", !query);
    refreshResults();
  });
  on(destInput!, "keydown", event => {
    if (event.key === "Enter") {
      event.preventDefault();
      if (dropdown && results.length) selectDestination(results[0]);
    } else if (event.key === "Escape") {
      closeDest();
    } else if (event.key === "Tab") {
      closeDest();
    }
  });
  const chevronButton = destRoot!.querySelector<HTMLElement>(
    '[data-test="hotels-search-form-destination-chevron"]'
  );
  if (chevronButton)
    on(chevronButton, "click", event => {
      event.preventDefault();
      event.stopPropagation();
      if (dropdown) closeDest();
      else destInput!.focus();
    });
  }
  const optionPick = (event: Event) => {
    const option = (event.target as Element | null)?.closest<HTMLElement>(
      "[data-local-hotel-option]"
    );
    if (!option || !dropdown?.contains(option)) return;
    event.preventDefault();
    if (event.type !== "mousedown") return;
    const item = results[Number(option.dataset.localHotelOption)];
    if (item) selectDestination(item);
  };
  on(scope, "mousedown", optionPick, true);
  on(window, "resize", () => {
    positionDropdown();
    if (datesOpen) renderDates();
  });

  form.querySelectorAll<HTMLButtonElement>(".destination-chips__select").forEach(
    (chip, i) =>
      on(chip, "click", event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        const item = DEFAULTS[locale][i];
        if (item) {
          closeGuests();
          selectDestination(item);
        }
      })
  );

  // ----- dates -----
  function cellClass(day: Date, today: Date): { cls: string; attrs: string } {
    const classes = ["dp__cell_inner"];
    let disabled = false;
    let selected = false;
    const past = day < today;
    const shownStart = picking ?? start ?? (end ? null : defaultStay(today)[0]);
    let shownEnd: Date | null = null;
    if (picking) shownEnd = hover && hover > picking ? hover : null;
    else if (start && end) shownEnd = end;
    else shownEnd = defaultStay(today)[1];
    const focused = !picking || !!shownEnd;
    if (past) {
      disabled = true;
      classes.push("dp__cell_disabled", "dp--past");
    } else if (picking && (sameDay(day, picking) || dayDiff(picking, day) > MAX_NIGHTS)) {
      disabled = true;
      classes.push("dp__cell_disabled");
    } else {
      classes.push("dp__pointer");
    }
    if (day > today) classes.push("dp--future");
    if (sameDay(day, shownStart)) {
      classes.push("dp__range_start");
      selected = true;
    }
    if (picking && hover && sameDay(day, hover) && shownEnd) {
      classes.push("dp__date_hover", "dp__date_hover_end");
    } else if (!picking && sameDay(day, shownEnd)) {
      classes.push("dp__range_end");
      selected = true;
    }
    if (shownStart && shownEnd && day > shownStart && day < shownEnd)
      classes.push("dp__range_between");
    let cls = classes.join(" ");
    if (focused) cls += "  ds-is_focused_dates";
    const attrs = ` aria-selected="${selected}" tabindex="0"${disabled ? ' aria-disabled="true"' : ""}`;
    return { cls, attrs };
  }
  function monthHtml(year: number, month: number, index: number, today: Date): string {
    const first = new Date(year, month, 1);
    const gridStart = addDays(first, -first.getDay());
    const prev = index === 0;
    const showNext = compact ? index === 0 : index === 1;
    const nav = prev
      ? `<button type="button" data-dp-element="action-prev" class="dp__btn dp--arrow-btn-nav" tabindex="0" aria-label="Previous month"><span class="dp__inner_nav">${PREV_SVG}${E}</span></button>`
      : "";
    const next = showNext
      ? `<button type="button" data-dp-element="action-next" class="dp__btn dp--arrow-btn-nav" tabindex="0" aria-label="Next month"><span class="dp__inner_nav">${NEXT_SVG}${E}</span></button>`
      : "";
    const monthName = t.months[month];
    const header = `<div class="dp--header-wrap">${E}<div class="dp__month_year_wrap">${nav || E}<div class="dp__month_year_wrap"><button type="button" class="dp__btn dp__month_year_select" data-dp-element="overlay-month" aria-label="${monthName}-Open months overlay" data-test-id="month-toggle-overlay-${index}">${E}${monthName}</button>${E}<button type="button" class="dp__btn dp__month_year_select" data-dp-element="overlay-year" aria-label="${year}-Open years overlay" data-test-id="year-toggle-overlay-${index}">${E}${year}</button>${E}</div>${E}${next || E}</div></div>`;
    const heads = t.days
      .map(
        day =>
          `<div class="dp__calendar_header_item" role="gridcell" data-test-id="calendar-header">${E}${day}</div>`
      )
      .join("");
    let rows = "";
    for (let r = 0; r < 6; r += 1) {
      let cells = "";
      for (let c = 0; c < 7; c += 1) {
        const day = addDays(gridStart, r * 7 + c);
        const id = `dp-${isoDate(day)}`;
        if (day.getMonth() !== month) {
          cells += `<div id="${id}" role="gridcell" class="dp__calendar_item" data-test-id="${id}"><div class="dp__cell_inner">${E}${E}${E}${E}</div></div>`;
          continue;
        }
        const { cls, attrs } = cellClass(day, today);
        cells += `<div id="${id}" role="gridcell" class="dp__calendar_item"${attrs} data-test-id="${id}" data-local-hotel-day="${isoDate(day)}"><div class="${cls}"><span data-v-${CAL_HASH}="" class="ds-base-calendar-menu-day text-regular">${day.getDate()}</span>${E}${E}${E}</div></div>`;
      }
      rows += `<div class="dp__calendar_row" role="row">${E}${cells}</div>`;
    }
    return `<div class="dp__instance_calendar">${header}<div class="dp__calendar${index ? " dp__calendar_next" : ""}"><div class="" role="grid"><div class="dp__calendar_header" role="row">${E}${heads}</div><div class="dp__calendar_header_separator"></div><div class="dp__calendar" role="rowgroup">${rows}</div></div></div></div>`;
  }
  function footerText(today: Date): string {
    if (picking) {
      if (hover && hover > picking && dayDiff(picking, hover) <= MAX_NIGHTS)
        return nightsLabel(locale, dayDiff(picking, hover));
      return t.pickDates;
    }
    const [s, e] = start && end ? [start, end] : defaultStay(today);
    return nightsLabel(locale, dayDiff(s, e));
  }
  function renderDates() {
    if (!datesOpen) {
      menuHost!.innerHTML = E;
      return;
    }
    const today = startOfDay(new Date());
    const box = trigger!.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    compact = vw <= 768;
    const menuWidth = compact ? Math.min(vw - 24, 380) : 740;
    const second = new Date(view.getFullYear(), view.getMonth() + 1, 1);
    const offset = stayForm?.menuOffset?.();
    let wrapStyle: string;
    if (compact) {
      const left = Math.min(
        Math.max(12, box.left + box.width / 2 - menuWidth / 2),
        Math.max(12, vw - 12 - menuWidth)
      );
      const below = vh - box.bottom - 16;
      const above = box.top - 16;
      const up = below < 300 && above > below;
      const limit = Math.min(520, Math.max(240, up ? above : below));
      wrapStyle =
        "position: fixed; " +
        (up
          ? `bottom: ${Math.round(vh - box.top + 8)}px; `
          : `top: ${Math.round(box.bottom + 8)}px; `) +
        `left: ${Math.round(left)}px; right: auto; width: ${Math.round(menuWidth)}px; ` +
        `max-height: ${Math.round(limit)}px; overflow: auto; z-index: 2147483000;`;
    } else {
      const left = offset ? offset.left : Math.round((box.width - 740) / 2);
      wrapStyle = `top: ${offset ? offset.top : Math.round(box.height + 4)}px; left: ${left}px;`;
    }
    const months = compact
      ? monthHtml(view.getFullYear(), view.getMonth(), 0, today)
      : `${monthHtml(view.getFullYear(), view.getMonth(), 0, today)}${monthHtml(second.getFullYear(), second.getMonth(), 1, today)}`;
    menuHost!.innerHTML = `<div class="dp__outer_menu_wrap dp--menu-wrapper" style="${wrapStyle} --calendar-width: ${Math.round(menuWidth)}px;${rtl ? " --dp-direction: rtl;" : ""}"><div tabindex="0" role="dialog" class="dp__menu dp__menu_index ds-base-calendar-menu  ds-base-calendar-menu-disable-month-year-select${rtl ? " ds-base-calendar--rtl" : ""} dp__theme_light" style="--dp-arrow-left: 50%;${compact ? " width: 100%; max-width: 100%;" : ""}">${E}${E}<div class="dp__arrow_top"></div><div class="" style="--dp-menu-width: ${compact ? Math.round(menuWidth) : 690}px;">${E}${E}<div class="dp__instance_calendar" role="document"><div class="dp__menu_inner dp__flex_display">${months}</div>${E}</div>${E}<div class="dp__action_extra"><div data-v-${CAL_HASH}="" class="ds-base-calendar__action-extra"><p data-v-${STAY_HASH}="" class="stay-dates-input__nights" data-test="hotels-search-form-nights">${footerText(today)}</p></div></div></div>${E}</div></div>`;
  }
  function updateDateInputs() {
    const s = picking ?? start;
    const e = picking ? null : end;
    dateInputs[0].value = s ? displayDate(locale, s) : "";
    dateInputs[1].value = e ? displayDate(locale, e) : "";
    dateInputs.forEach((input, i) => {
      const focused = datesOpen && i === 0;
      input.classList.toggle("ds-base-input__field--focus", focused);
      input.classList.toggle("ds-base-input__field--placeholder", focused && !input.value);
      input
        .closest(".ds-base-input__wrapper")
        ?.classList.toggle("ds-base-input__wrapper--focus", focused);
    });
  }
  function openDates() {
    if (datesOpen) return;
    closeDest();
    closeGuests();
    const today = startOfDay(new Date());
    const anchor = start ?? defaultStay(today)[0];
    view = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    datesOpen = true;
    picking = null;`n    lastPick = null;
    hover = null;
    renderDates();
    updateDateInputs();
  }
  function closeDates() {
    if (!datesOpen) return;
    if (picking) {
      start = picking;
      end = addDays(picking, 1);
      picking = null;
    }
    hover = null;
    datesOpen = false;
    renderDates();
    updateDateInputs();
  }
  function pickDay(day: Date) {
    const today = startOfDay(new Date());
    if (day < today) return;
    if (!picking) {
      picking = day;
      start = null;
      end = null;
      hover = null;
    } else if (day <= picking) {
      if (sameDay(day, picking)) return;
      picking = day;
      hover = null;
    } else {
      if (dayDiff(picking, day) > MAX_NIGHTS) return;
      start = picking;
      end = day;
      picking = null;
      hover = null;
      datesOpen = false;
      menuHost!.innerHTML = E;
      updateDateInputs();
      return;
    }
    renderDates();
    updateDateInputs();
  }
  dateInputs.forEach(input =>
    on(input, "click", event => {
      event.preventDefault();
      if (datesOpen) closeDates();
      else openDates();
    })
  );
  on(menuHost, "mousedown", event => event.preventDefault());
  on(menuHost, "click", event => {
    const target = event.target as Element;
    event.stopPropagation();
    const today = startOfDay(new Date());
    if (target.closest('[data-dp-element="action-prev"]')) {
      const prev = new Date(view.getFullYear(), view.getMonth() - 1, 1);
      if (prev >= new Date(today.getFullYear(), today.getMonth(), 1)) {
        view = prev;
        renderDates();
      }
      return;
    }
    if (target.closest('[data-dp-element="action-next"]')) {
      view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
      renderDates();
      return;
    }
    const cell = target.closest<HTMLElement>("[data-local-hotel-day]");
    if (cell && cell.getAttribute("aria-disabled") !== "true") {
      const [y, m, d] = cell.dataset.localHotelDay!.split("-").map(Number);
      const day = new Date(y, m - 1, d);
      if (compact && !picking && lastPick && !start && day > lastPick)
        picking = lastPick;
      pickDay(day);
      if (compact && start && end && !picking) {
        datesOpen = false;
        menuHost!.innerHTML = E;
        updateDateInputs();
        lastPick = null;
      } else if (compact) {
        lastPick = picking;
      }
    }
  });
  on(menuHost, "mouseover", event => {
    if (!picking) return;
    const cell = (event.target as Element).closest<HTMLElement>(
      "[data-local-hotel-day]"
    );
    let next: Date | null = null;
    if (cell && cell.getAttribute("aria-disabled") !== "true") {
      const [y, m, d] = cell.dataset.localHotelDay!.split("-").map(Number);
      const day = new Date(y, m - 1, d);
      if (day > picking) next = day;
    }
    if (!sameDay(next, hover) && (next || hover)) {
      hover = next;
      renderDates();
    }
  });

  // ----- guests -----
  function counterButton(kind: "adults" | "children", action: "decrease" | "increase", disabled: boolean): string {
    const fill = disabled
      ? "var(--colorIcnBtnCounterDisabled)"
      : action === "decrease"
        ? "var(--colorIcnBtnCounterDefault)"
        : "var(--colorIcnBtnOutlineDefault)";
    return `<button type="button" class="ds-base-counter__btn"${disabled ? ' disabled=""' : ""} data-test="hotels-search-form-${kind}-${action}" aria-label="${action === "decrease" ? "Decrease" : "Increase"}" data-local-hotel-counter="${kind}:${action}"><svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" ${SVG_STYLE} viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="${action === "decrease" ? MINUS_PATH : PLUS_PATH}" fill="${fill}"></path></svg></button>`;
  }
  function counterRow(kind: "adults" | "children", title: string, subtitle: string, value: number, min: number, max: number): string {
    const v = 'data-v-f0a6037f=""';
    return `<div ${v} class="guests-counters__row"><div ${v} class="guests-counters__label"><p ${v} class="guests-counters__title">${title}</p><p ${v} class="guests-counters__subtitle">${subtitle}</p></div><div ${v} class="ds-base-counter">${counterButton(kind, "decrease", value <= min)}<div class="ds-base-counter__amount heading-6">${value}</div>${counterButton(kind, "increase", value >= max)}</div></div>`;
  }
  function renderGuests() {
    guestsInput!.value = guestsLabel(locale, adults + children);
    if (!popover) return;
    popover.innerHTML = `<div data-v-f0a6037f="" data-v-86322199="" class="guests-counters" data-test="hotels-search-form-guests-counters">${counterRow("adults", t.adults, t.adultsSub, adults, ADULTS_MIN, ADULTS_MAX)}${counterRow("children", t.children, t.childrenSub, children, 0, CHILDREN_MAX)}</div>`;
  }
  function openGuests() {
    if (popover) return;
    closeDest();
    closeDates();
    popover = document.createElement("div");
    popover.setAttribute("data-v-86322199", "");
    popover.className = "guests-input__popover";
    popover.setAttribute("data-test", "hotels-search-form-guests-popover");
    guestsRoot!.appendChild(popover);
    guestsWrapper?.classList.add("ds-base-input__wrapper--focus");
    guestsInput!.classList.add("ds-base-input__field--focus");
    renderGuests();
  }
  function closeGuests() {
    if (!popover) return;
    popover.remove();
    popover = null;
    guestsWrapper?.classList.remove("ds-base-input__wrapper--focus");
    guestsInput!.classList.remove("ds-base-input__field--focus");
  }
  on(guestsInput, "click", event => {
    event.preventDefault();
    if (popover) closeGuests();
    else openGuests();
  });
  on(guestsRoot, "click", event => {
    const button = (event.target as Element).closest<HTMLButtonElement>(
      "[data-local-hotel-counter]"
    );
    if (!button || button.disabled) return;
    event.preventDefault();
    event.stopPropagation();
    const [kind, action] = button.dataset.localHotelCounter!.split(":");
    const delta = action === "increase" ? 1 : -1;
    if (kind === "adults")
      adults = Math.min(ADULTS_MAX, Math.max(ADULTS_MIN, adults + delta));
    else children = Math.min(CHILDREN_MAX, Math.max(0, children + delta));
    renderGuests();
  });

  // ----- global close -----
  on(
    document,
    "mousedown",
    event => {
      const target = event.target as Node;
      if (dropdown && !dropdown.contains(target) && !destRoot?.contains(target)) closeDest();
      if (datesOpen && !dpMain!.contains(target)) closeDates();
      if (popover && !guestsRoot!.contains(target)) closeGuests();
    },
    true
  );
  on(document, "keydown", event => {
    if (event.key !== "Escape") return;
    closeDest();
    closeDates();
    closeGuests();
  });

  // ----- submit -----
  const submit = (event: Event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (stayForm) {
      closeDates();
      closeGuests();
      const today = startOfDay(new Date());
      const [s, e] = start && end ? [start, end] : defaultStay(today);
      stayForm.onSubmit(
        new URLSearchParams({
          checkin_date: isoDate(s),
          checkout_date: isoDate(e),
          qty_adults: String(adults),
          qty_children: String(children),
        })
      );
      return;
    }
    if (!destination) {
      closeDates();
      closeGuests();
      destInput!.focus();
      openDest();
      return;
    }
    closeDest();
    closeDates();
    closeGuests();
    const today = startOfDay(new Date());
    const [s, e] = start && end ? [start, end] : defaultStay(today);
    const params = new URLSearchParams({
      checkin_date: isoDate(s),
      checkout_date: isoDate(e),
      qty_adults: String(adults),
      qty_children: String(children),
    });
    params.set("destination", destination.name);
    params.set("destid", destination.id);
    params.set("country", destination.country);
    const path = `/${locale}/travel/hotels/qatar/doha?${params.toString()}`;
    if (captureForPath(path)?.productId === "hotels") context.navigate(path);
    else context.onNotice(t.unavailable);
  };
  if (!stayForm) on(form, "submit", submit, true);
  const submitButton = stayForm
    ? stayForm.submit
    : form.querySelector<HTMLElement>('[data-test="hotels-search-form-submit"]');
  if (submitButton)
    on(submitButton, "click", event => {
      event.stopImmediatePropagation();
      submit(event);
    });

  return () => {
    disposed = true;
    listeners.forEach(off => off());
    dropdown?.remove();
    popover?.remove();
    dropdown = null;
    popover = null;
  };
}
