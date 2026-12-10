/**
 * Local replica of the public Doha hotel results listing
 * (/ar/travel/hotels/qatar/doha). The source filters every request server
 * side; here the same filters (budget, stars, distance, hotel chains) and
 * sort options run over a static snapshot of the public listing captured for
 * a two-night stay. Nothing is sent or stored. URL keys mirror the source:
 * rating (repeatable), distance, min_price, max_price, chain (repeatable),
 * sort.
 */

import { nightsLabel } from "./hotels-search";

type Cleanup = () => void;

export type ResultsHotel = {
  id: string;
  name: string;
  city: string;
  stars: number;
  score: number | null;
  reviews: number | null;
  dist: number;
  nightly: number;
  beforeNightly: number | null;
  discount: number;
  imgs: string[];
  ams: [string, string][];
  more: number;
  chains: string[];
};

export type ResultsData = {
  chains: string[];
  nights: number;
  icons: Record<string, string>;
  svg: Record<string, string>;
  hotels: ResultsHotel[];
};

export type ResultsSort = "best" | "price_asc" | "price_desc";

export type ResultsState = {
  ratings: number[];
  distance: number | null;
  min: number | null;
  max: number | null;
  chains: string[];
  sort: ResultsSort;
};

export type HotelsResultsContext = {
  locale: "ar" | "en";
  route: string;
};

const PAGE = 20;
const STAY_KEYS = ["checkin_date", "checkout_date", "qty_adults", "qty_children"];
const FILTER_KEYS = ["rating", "distance", "min_price", "max_price", "chain", "sort"];
const DISTANCES = [2, 8, 16, 32, 50];
const LOCAL_SLUGS: Record<string, string> = {
  XNxTtFChG1TJ: "saraya-corniche-hotel-XNxTtFChG1TJ",
};
const SORT_LABELS: Record<ResultsSort, [string, string]> = {
  best: ["تصنيف النجوم", "تصنيف النجوم (الأعلى أولاً)"],
  price_asc: ["أقل سعر", "أقل سعر"],
  price_desc: ["أعلى سعر", "أعلى سعر"],
};
const SORTS: ResultsSort[] = ["best", "price_asc", "price_desc"];
const E = "<!---->";

// ---------- pure helpers (tested) ----------

export function parseResultsState(params: URLSearchParams): ResultsState {
  const num = (value: string | null): number | null => {
    if (value === null || value.trim() === "") return null;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const ratings = params
    .getAll("rating")
    .map(Number)
    .filter(n => Number.isInteger(n) && n >= 1 && n <= 5);
  const distance = num(params.get("distance"));
  const sort = params.get("sort");
  return {
    ratings: Array.from(new Set(ratings)),
    distance: distance !== null && DISTANCES.includes(distance) ? distance : null,
    min: num(params.get("min_price")),
    max: num(params.get("max_price")),
    chains: Array.from(new Set(params.getAll("chain").filter(Boolean))),
    sort: sort === "price_asc" || sort === "price_desc" ? sort : "best",
  };
}

export function resultsQuery(base: URLSearchParams, state: ResultsState): string {
  const params = new URLSearchParams();
  base.forEach((value, key) => {
    if (!FILTER_KEYS.includes(key)) params.append(key, value);
  });
  state.ratings.forEach(r => params.append("rating", String(r)));
  if (state.distance !== null) params.set("distance", String(state.distance));
  if (state.min !== null) params.set("min_price", String(state.min));
  if (state.max !== null) params.set("max_price", String(state.max));
  state.chains.forEach(c => params.append("chain", c));
  if (state.sort !== "best") params.set("sort", state.sort);
  const text = params.toString();
  return text ? `?${text}` : "";
}

export function stayNights(params: URLSearchParams, fallback: number): number {
  const parse = (value: string | null) => {
    const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : NaN;
  };
  const diff = Math.round(
    (parse(params.get("checkout_date")) - parse(params.get("checkin_date"))) /
      86400000
  );
  return Number.isFinite(diff) && diff > 0 ? diff : fallback;
}

/** Source star buckets: 4.5 counts (and displays) as 5, 3.5 as 4, … */
export function starBucket(stars: number): number {
  return Math.ceil(stars);
}

/**
 * One row of a per-occupancy snapshot:
 * [id, nightly, before nightly, discount %, hot deal].
 * Nightly is the source's total_rate_per_night for the captured stay, so the
 * same row prices a two-night and a three-week stay.
 */
export type OccupancyRow = [string, number, number | null, number | null, boolean | null];
export function occupancyKey(stay: URLSearchParams): string {
  const a = Number(stay.get("qty_adults"));
  const c = Number(stay.get("qty_children"));
  const adults = Number.isInteger(a) && a >= 1 && a <= 30 ? a : 2;
  const children = Number.isInteger(c) && c >= 0 && c <= 8 ? c : 0;
  return `${adults}_${children}`;
}
/**
 * Party sizes that were not captured fall back to a smaller one (never to the
 * unfiltered base list, which is what made larger parties look identical to
 * the default search). Children are the softer dimension, then adults.
 */
export function occupancyFallbacks(key: string): string[] {
  const [a0, c0] = key.split("_").map(Number);
  const out: string[] = [];
  const push = (a: number, c: number) => {
    if (a < 1 || c < 0) return;
    const k = `${a}_${c}`;
    if (!out.includes(k)) out.push(k);
  };
  push(a0, c0);
  for (let c = c0 - 1; c >= 0; c -= 1) push(a0, c);
  for (let a = a0 - 1; a >= 1; a -= 1) push(a, c0);
  push(2, 0);
  return out;
}
/**
 * The source re-queries availability for the chosen guests: fewer hotels can
 * host larger parties and prices change. Rows come from the same public
 * listing captured per occupancy; their order is the source "best" order.
 */
export function applyOccupancy(
  hotels: ResultsHotel[],
  rows: OccupancyRow[]
): ResultsHotel[] {
  const byId = new Map(hotels.map(hotel => [hotel.id, hotel]));
  const out: ResultsHotel[] = [];
  rows.forEach(([id, nightly, before, discount]) => {
    const hotel = byId.get(id);
    if (!hotel || typeof nightly !== "number") return;
    const disc = discount && discount > 0 ? discount : 0;
    out.push({
      ...hotel,
      nightly,
      beforeNightly: disc && before ? before : null,
      discount: disc,
    });
  });
  return out;
}
type OccupancyFile = { nights?: number; rows?: OccupancyRow[] };
const occupancyCache = new Map<string, Promise<OccupancyRow[] | null>>();
function fetchOccupancy(
  destId: string,
  key: string
): Promise<OccupancyRow[] | null> {
  const cacheKey = `${destId}/${key}`;
  let promise = occupancyCache.get(cacheKey);
  if (!promise) {
    promise = fetch(`/qic-product-assets/hotels-occ/${destId}/${key}.json`)
      .then(async response => {
        if (!response.ok) return null;
        const value = (await response.json()) as OccupancyFile | OccupancyRow[];
        if (Array.isArray(value)) return value;
        return Array.isArray(value.rows) ? value.rows : null;
      })
      .catch(() => null);
    occupancyCache.set(cacheKey, promise);
  }
  return promise;
}
/** First captured party size at or below the requested one. */
export async function loadOccupancy(
  destId: string,
  key: string
): Promise<OccupancyRow[]> {
  for (const candidate of occupancyFallbacks(key)) {
    const rows = await fetchOccupancy(destId, candidate);
    if (rows) return rows;
  }
  return [];
}
/**
 * The per-occupancy captures only carry availability + prices. The catalog is
 * the full hotel metadata for the reference party (2 adults) of the same stay,
 * so every hotel that is available for the chosen party can be rendered even
 * when the base snapshot came from another search.
 */
type CatalogFile = { nights?: number; chains?: string[]; hotels?: ResultsHotel[] };
export type Catalog = { hotels: ResultsHotel[]; nights?: number; chains?: string[] };
const catalogCache = new Map<string, Promise<Catalog | null>>();
export function loadCatalog(destId: string): Promise<Catalog | null> {
  if (!destId) return Promise.resolve(null);
  let promise = catalogCache.get(destId);
  if (!promise) {
    promise = fetch(`/qic-product-assets/hotels-occ/${destId}/catalog.json`)
      .then(async response => {
        if (!response.ok) return null;
        const value = (await response.json()) as CatalogFile;
        return Array.isArray(value.hotels)
          ? { hotels: value.hotels, nights: value.nights, chains: value.chains }
          : null;
      })
      .catch(() => null);
    catalogCache.set(destId, promise);
  }
  return promise;
}
export function totalPrice(hotel: ResultsHotel, nights: number): number {
  return Math.round(hotel.nightly * nights);
}

export function filterHotels(
  hotels: ResultsHotel[],
  state: ResultsState,
  nights: number
): ResultsHotel[] {
  const list = hotels.filter(hotel => {
    if (state.ratings.length && !state.ratings.includes(starBucket(hotel.stars)))
      return false;
    if (state.distance !== null && hotel.dist > state.distance) return false;
    const total = totalPrice(hotel, nights);
    if (state.min !== null && total < state.min) return false;
    if (state.max !== null && total > state.max) return false;
    if (state.chains.length && !hotel.chains.some(c => state.chains.includes(c)))
      return false;
    return true;
  });
  if (state.sort === "price_asc") list.sort((a, b) => a.nightly - b.nightly);
  else if (state.sort === "price_desc") list.sort((a, b) => b.nightly - a.nightly);
  return list;
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function money(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 0 });
}

function reviewsLabel(n: number): string {
  const mod = n % 100;
  return `${n} ${mod >= 3 && mod <= 10 ? "تقييمات" : "تقييم"}`;
}

function scoreLabel(score: number): string {
  if (score >= 4.9) return "استثنائي";
  if (score >= 4.5) return "ممتاز";
  if (score >= 4) return "جيد";
  return "";
}

function starsLabel(stars: number): string {
  const n = starBucket(stars);
  if (n === 1) return "فندق نجمة واحدة";
  if (n === 2) return "فندق نجمتين";
  return `فندق ${n} نجوم`;
}

export function totalHeading(count: number, city = "الدوحة"): string {
  return count > 0 ? `${count} فندق في ${city}` : `فنادق في ${city}`;
}

/**
 * Staycation destinations are named after their card, not the city snapshot
 * they read from (Sealine opens the Al Wakra list, Simaisma the Al Khor one).
 * Keyed by the pinned hotel id, then by the destination snapshot id.
 */
const PLACE_NAMES: Record<string, string> = {
  XN9YULpvhtWO: "مخيم سيلاين",
  XNgOAD4u8eLz: "جزيرة الموز",
  XNesvir3gcbz: "سميسمة",
  "241645": "لوسيل وجزيرة اللؤلؤ",
  "238345": "مخيم سيلاين",
  "239450": "جزيرة الموز",
  "241643": "سميسمة",
};

export function resultsPlaceName(destCity: string, destId: string, pinnedId: string): string {
  return PLACE_NAMES[pinnedId] || PLACE_NAMES[destId] || destCity;
}

export function resultsTitle(count: number, place: string): string {
  return `${totalHeading(count, place)} | قطر للتأمين`;
}

// ---------- markup ----------

function cardHtml(
  data: ResultsData,
  hotel: ResultsHotel,
  nights: number,
  href: string
): string {
  const alt = esc(hotel.name);
  const imgs = hotel.imgs.length ? hotel.imgs.slice(0, 4) : [""];
  while (imgs.length < 4) imgs.push(imgs[imgs.length - 1]);
  const img = (src: string) =>
    `<div class="base-image"><img alt="${alt}" class="base-image__img" decoding="async" draggable="false" fetchpriority="auto" loading="lazy" src="${esc(src)}"></div>`;
  const more = `<div class="more-photos-overlay caption-medium">${data.svg.more ?? ""} المزيد من الصور</div>`;
  const zones = imgs.map(() => '<div class="image-hover-gallery__zone"></div>').join("");
  const dots = imgs.map(() => '<div class="image-hover-gallery__indicator"></div>').join("");
  const slides = imgs
    .map(
      (src, i) =>
        `<div class="image-carousel__slide">${img(src)}${i === imgs.length - 1 ? more.replace("more-photos-overlay caption-medium", "more-photos-overlay caption-medium more-photos-overlay--active") : ""}</div>`
    )
    .join("");
  const score = hotel.score && hotel.score > 0 ? hotel.score : null;
  const rating = score
    ? `<div class="hotel-card__rating text-small-medium"><span class="hotel-card__rating-score">${score.toFixed(1)}</span><span>${[scoreLabel(score), hotel.reviews ? reviewsLabel(hotel.reviews) : ""].filter(Boolean).join(" · ")}</span></div>`
    : "";
  const stars =
    hotel.stars > 0
      ? `<div class="hotel-card__stars text-small-medium">${data.svg.star ?? ""} ${starsLabel(hotel.stars)}</div>`
      : "";
  const chips = hotel.ams
    .map(
      ([name, icon]) =>
        `<li class="hotel-amenities__item"><span class="hotel-chip hotel-chip--text-secondary hotel-chip--neutral">${data.icons[icon] ?? data.icons.other ?? ""}<span class="hotel-chip__text text-small-medium">${esc(name)}</span></span></li>`
    )
    .join("");
  const moreChip =
    hotel.more > 0
      ? `<li class="hotel-amenities__item"><span class="hotel-chip hotel-chip--text-secondary hotel-chip--neutral"><span class="hotel-chip__text text-small-medium">المزيد +${hotel.more}</span></span></li>`
      : "";
  const total = totalPrice(hotel, nights);
  const perNight = Math.round(hotel.nightly);
  const totalText = `\u200f${money(total)}\u00a0ر.ق.\u200f`;
  const discounted = hotel.discount > 0 && hotel.beforeNightly;
  const amount = discounted
    ? `<div class="hotel-discount-price hotel-discount-price--discounted"><p class="hotel-discount-price__before text-small-medium">\u200f${money(Math.round(hotel.beforeNightly! * nights))}\u00a0ر.ق.\u200f</p><div class="hotel-discount-price__total-line"><p class="hotel-card__total heading-4">${totalText}</p><span class="hotel-chip hotel-chip--text-secondary hotel-chip--success" dir="ltr"><span class="hotel-chip__text text-small-medium">- ${hotel.discount}%</span></span></div></div>`
    : `<div class="hotel-card__amount"><div class="hotel-card__total-line"><p class="hotel-card__total heading-4">${totalText}</p></div></div>`;
  return `<a class="hotel-card" href="${esc(href)}" data-local-link="" data-local-hotel-id="${esc(hotel.id)}"><div class="hotel-card__gallery"><div class="image-hover-gallery hotel-card__hover-gallery">${img(imgs[0])}${more}<div class="image-hover-gallery__zones">${zones}</div><div class="image-hover-gallery__indicators">${dots}</div></div><div class="ds-carousel image-carousel hotel-card__carousel"><div class="ds-carousel__inner"><div class="ds-carousel__viewport" style="--slide-size: calc((100% - 0px) / 1); --gap: 4px;"><div class="ds-carousel__container" style="transform: translate3d(0px, 0px, 0px);">${slides}</div></div></div></div></div><div class="hotel-card__info"><div class="hotel-card__head${score ? " hotel-card__head--rated" : ""}">${rating}${stars}<p class="hotel-card__name" dir="auto">${alt}</p><p class="hotel-card__meta text-small-medium"><span class="hotel-card__meta-item hotel-card__city" dir="auto">${esc(hotel.city)}</span><span class="hotel-card__meta-item">${hotel.dist} كيلومتر من موقع بحثك</span></p></div><ul class="hotel-amenities hotel-card__amenities">${chips}${moreChip}</ul></div><div class="hotel-card__price"><div class="hotel-card__price-info${discounted ? " hotel-card__price-info--discounted" : ""}">${amount}<p class="hotel-card__meta text-small-medium"><span class="hotel-card__meta-item">${nightsLabel("ar", nights)}</span><span class="hotel-card__meta-item">شامل الرسوم والضرائب</span><span class="hotel-card__meta-item hotel-card__per-night hotel-card__per-night--inline">${money(perNight)} ر.ق لكل ليلة</span></p><p class="hotel-card__per-night hotel-card__per-night--line text-small-medium">${money(perNight)} ر.ق لكل ليلة</p></div><div class="hotel-card__button"><button class="ds-base-button ds-base-button--small ds-base-button--outline text-small-medium" style="width: 100%;" tabindex="-1" type="button"><div class="ds-base-button__content"><span class="ds-base-button__content-inner">عرض الفندق</span></div></button></div></div></a>`;
}

function emptyHtml(clearSvg: string): string {
  return `<div class="hotels-listing__state" data-local-hotels-empty=""><div class="listing-message"><picture class="listing-message__image">${E}<img class="listing-message__image" src="/qic-product-assets/search-illustration.png" alt=""></picture><div class="listing-message__text"><p class="listing-message__title">لا توجد فنادق مطابقة لهذه الخيارات</p><p class="listing-message__subtitle text-small-regular">حاول توسيع نطاق البحث، أو تعديل ميزانيتك، أو تغيير فئة الفندق</p></div><button type="button" class="ds-base-button ds-base-button--small ds-base-button--outline text-small-medium listing-message__action" data-local-hotels-clear=""><div class="ds-base-button__content">${clearSvg}<span class="ds-base-button__content-inner">مسح خيارات البحث</span></div></button></div></div>`;
}

function checkboxOption(label: string, index: number, checked: boolean): string {
  const id = `local-chain-${index}`;
  return `<div class="ds-dropdown-option text-small-medium ds-dropdown-option--with-checkbox ds-base-dropdown__option ds-base-dropdown__option--divider${checked ? " ds-dropdown-option--selected" : ""}" data-local-chain="${esc(label)}"><span class="ds-dropdown-option__inner"><span class="ds-dropdown-option__label">${esc(label)}</span><div class="ds-dropdown-option__end"><div class="ds-dropdown-option__after-text"><div class="ds-base-checkbox"><input id="${id}" type="checkbox" class="ds-base-checkbox__input ds-base-checkbox__input--large"${checked ? " checked" : ""} tabindex="-1"><label for="${id}"><span class="ds-base-checkbox__checkmark"></span></label></div></div></div></span></div>`;
}

/** Remove the captured "still loading" state from static images. */
export function settleCapturedImages(scope: HTMLElement): void {
  scope
    .querySelectorAll<HTMLImageElement>("img.base-image__img--loading")
    .forEach(img => img.classList.remove("base-image__img--loading"));
  scope.querySelectorAll(".base-image__loader").forEach(node => node.remove());
}

// ---------- controller ----------

const SNAPSHOTS = import.meta.glob("./hotels-results-*.json");
import DEST_INDEX from "./hotels-results-index.json";
const INDEX = DEST_INDEX as any;

/** Snapshot id for a destination name (or explicit destid), "" when unknown. */
export function resolveDestId(destName = "", destId = ""): string {
  const mapped = destName ? INDEX[String(destName).trim()] : "";
  return (
    mapped ||
    (destId && SNAPSHOTS[`./hotels-results-${destId}.json`] ? destId : "")
  );
}

const dataPromises = new Map();
function loadData(destName = "", destId = "") {
  const id = resolveDestId(destName, destId);
  const key = id ? `./hotels-results-${id}.json` : "./hotels-results-doha.json";
  const loader = SNAPSHOTS[key] ?? SNAPSHOTS["./hotels-results-doha.json"];
  let promise = dataPromises.get(key);
  if (!promise) {
    promise = loader().then(
      module => ((module as any).default ?? module) as ResultsData
    );
    dataPromises.set(key, promise);
  }
  return promise;
}

function replaceUrl(search: string): void {
  // Native call: keeps the router (and the mounted capture) untouched while
  // the address bar mirrors the source's filter keys.
  try {
    const url = `${window.location.pathname}${search}${window.location.hash}`;
    History.prototype.replaceState.call(window.history, window.history.state, "", url);
  } catch {
    /* ignore */
  }
}

export function installHotelsResults(
  scope: HTMLElement,
  context: HotelsResultsContext
): Cleanup {
  const foundListing = scope.querySelector<HTMLElement>("section.hotels-listing");
  const foundCards = foundListing?.querySelector<HTMLElement>(".hotels-listing__cards");
  const foundHeading = foundListing?.querySelector<HTMLElement>(".hotels-listing__total");
  const foundPanel = scope.querySelector<HTMLElement>(".hotels-filters-panel");
  if (
    !foundListing ||
    !foundCards ||
    !foundHeading ||
    !foundPanel ||
    context.locale !== "ar"
  )
    return () => {};
  const listing: HTMLElement = foundListing;
  const cards: HTMLElement = foundCards;
  const heading: HTMLElement = foundHeading;
  const panel: HTMLElement = foundPanel;

  const restores: Cleanup[] = [];
  const listeners: Cleanup[] = [];
  const on = (
    target: EventTarget,
    type: string,
    handler: (event: Event) => void,
    capture = false
  ) => {
    target.addEventListener(type, handler, capture);
    listeners.push(() => target.removeEventListener(type, handler, capture));
  };
  let disposed = false;

  // Snapshot what we rewrite so a reinstall (new stay query) starts clean.
  const cardsHtml = cards.innerHTML;
  const headingText = heading.textContent;
  restores.push(() => {
    cards.innerHTML = cardsHtml;
    heading.textContent = headingText;
    listing.querySelector("[data-local-hotels-empty]")?.remove();
    cards.hidden = false;
  });
  settleCapturedImages(scope);

  const routeQuery = context.route.match(/\?([^#]*)/)?.[1] ?? "";
  const base = new URLSearchParams(routeQuery);
  const destCity = base.get("destination") || "الدوحة";
  const destId = base.get("destid") || "";
  const destCountry = base.get("country") || "";
  // A staycation card can preselect one hotel: it leads the listing.
  const pinnedId = base.get("hotel_id") || "";
  const destInput = scope.querySelector<HTMLInputElement>(
    '[data-test="hotels-search-form-destination-input"]'
  );
  if (destInput && base.get("destination")) {
    destInput.value = [base.get("destination"), destCountry].filter(Boolean).join(", ");
  }
  const stay = new URLSearchParams();
  STAY_KEYS.forEach(key => {
    const value = base.get(key);
    if (value) stay.set(key, value);
  });
  let state = parseResultsState(base);
  let data: ResultsData | null = null;
  let nights = 2;
  let list: ResultsHotel[] = [];
  let shown = 0;

  // ----- filter controls -----
  const starInputs = Array.from(
    panel.querySelectorAll<HTMLInputElement>(".star-rating-filter input[type=checkbox]")
  );
  const distInputs = Array.from(
    panel.querySelectorAll<HTMLInputElement>(".distance-filter input[type=checkbox]")
  );
  const budget = Array.from(
    panel.querySelectorAll<HTMLInputElement>(".budget-filter__input")
  );
  const starValue = (input: HTMLInputElement) => Number(input.id.split("-").pop());
  const distValue = (input: HTMLInputElement) => Number(input.id.split("-").pop());

  const enable = (input: HTMLInputElement) => {
    const disabled = input.disabled;
    const aria = input.getAttribute("aria-disabled");
    const checked = input.checked;
    const value = input.value;
    restores.push(() => {
      input.disabled = disabled;
      if (aria === null) input.removeAttribute("aria-disabled");
      else input.setAttribute("aria-disabled", aria);
      input.checked = checked;
      if (input.type !== "checkbox") input.value = value;
    });
    input.disabled = false;
    input.removeAttribute("aria-disabled");
  };
  [...starInputs, ...distInputs, ...budget].forEach(enable);

  const setFilled = (input: HTMLInputElement) => {
    const filled = input.value !== "";
    input.classList.toggle("ds-base-input__field--filled", filled);
    input
      .closest(".ds-base-input__wrapper")
      ?.classList.toggle("ds-base-input__wrapper--filled", filled);
  };
  budget.forEach(input => {
    on(input, "focus", () => {
      input.classList.add("ds-base-input__field--focus");
      input.closest(".ds-base-input__wrapper")?.classList.add("ds-base-input__wrapper--focus");
    });
    on(input, "blur", () => {
      input.classList.remove("ds-base-input__field--focus");
      input.closest(".ds-base-input__wrapper")?.classList.remove("ds-base-input__wrapper--focus");
      setFilled(input);
    });
    restores.push(() => {
      input.classList.remove("ds-base-input__field--filled", "ds-base-input__field--focus");
      input
        .closest(".ds-base-input__wrapper")
        ?.classList.remove("ds-base-input__wrapper--filled", "ds-base-input__wrapper--focus");
    });
  });

  // ----- chains multi-select -----
  const chainRoot = panel.querySelector<HTMLElement>(".hotel-chains-filter__select");
  const chainInput = chainRoot?.querySelector<HTMLInputElement>("input");
  const chainScroll = chainInput?.parentElement ?? null;
  const chainWrapper = chainInput?.closest<HTMLElement>(".ds-base-input__wrapper") ?? null;
  const chainAfter = chainRoot?.querySelector<HTMLElement>(".ds-base-input__content-after") ?? null;
  let chainDropdown: HTMLElement | null = null;
  let chainQuery = "";
  if (chainRoot && chainInput) {
    enable(chainInput);
    const cls = chainRoot.className;
    const pos = chainRoot.style.position;
    restores.push(() => {
      chainRoot.className = cls;
      chainRoot.style.position = pos;
      chainRoot.querySelectorAll("[data-local-chain-badge], [data-local-chain-clear]").forEach(n => n.remove());
      chainDropdown?.remove();
      chainWrapper?.classList.remove("ds-base-input__wrapper--focus", "ds-base-input__wrapper--filled");
      chainInput.classList.remove("ds-base-input__field--focus", "ds-base-input__field--filled");
    });
    chainRoot.style.position = "relative";
  }

  function renderChainBadges() {
    if (!chainRoot || !chainInput || !chainScroll || !data) return;
    chainRoot.querySelectorAll("[data-local-chain-badge]").forEach(n => n.remove());
    state.chains.forEach((chain, i) => {
      const badge = document.createElement("div");
      badge.className = "ds-base-badge ds-base-badge--neutral ds-base-badge--medium ds-base-select__badge";
      badge.setAttribute("data-local-chain-badge", chain);
      badge.setAttribute("data-test", `BadgeQC-${i}`);
      badge.innerHTML = `<span class="text-small-medium ds-base-badge__text"><span class="ds-base-select__badge-inner">${esc(chain)} ${data!.svg.badgeX ?? "×"}</span></span>`;
      chainScroll.insertBefore(badge, chainInput);
    });
    const filled = state.chains.length > 0;
    chainRoot.classList.toggle("hotel-chains-filter__select--filled", filled);
    chainWrapper?.classList.toggle("ds-base-input__wrapper--filled", filled || !!chainDropdown);
    chainInput.classList.toggle("ds-base-input__field--filled", filled);
    let clear = chainRoot.querySelector<HTMLElement>("[data-local-chain-clear]");
    if (filled && !clear && chainAfter && data.svg.clear) {
      const holder = document.createElement("span");
      holder.setAttribute("data-local-chain-clear", "");
      holder.style.display = "inline-flex";
      holder.style.cursor = "pointer";
      holder.innerHTML = data.svg.clear;
      chainAfter.insertBefore(holder, chainAfter.firstChild);
      clear = holder;
    } else if (!filled && clear) clear.remove();
  }

  function renderChainDropdown() {
    if (!chainDropdown || !data) return;
    const q = chainQuery.trim().toLocaleLowerCase();
    const items = data.chains.filter(c => !q || c.toLocaleLowerCase().includes(q));
    const height = items.length ? Math.min(246, items.length * 48 + 2) : 48;
    chainDropdown.style.setProperty("--v2f8120d8", `${height}px`);
    chainDropdown.style.setProperty("--effedd7c", `${height}px`);
    chainDropdown.innerHTML = `<div class="ds-base-dropdown__inner">${
      items.length
        ? items.map((c, i) => checkboxOption(c, i, state.chains.includes(c))).join("")
        : '<div class="ds-base-dropdown__empty-list"><div class="ds-base-dropdown__empty-list-text"><div class="text-medium ds-base-dropdown__empty-list-title">لا توجد نتائج مطابقة</div></div></div>'
    }</div>`;
  }

  function openChains() {
    if (chainDropdown || !chainRoot || !chainInput || !data) return;
    closeSort();
    chainDropdown = document.createElement("div");
    chainDropdown.className =
      "ds-base-dropdown ds-base-dropdown--with-scroll ds-base-dropdown--rtl ds-base-select__dropdown";
    chainDropdown.setAttribute("data-test", "hotel-chains-filter-select-dropdown");
    Object.assign(chainDropdown.style, {
      position: "absolute",
      zIndex: "10000",
      top: "calc(100% + 4px)",
      insetInlineStart: "0",
      width: "100%",
    });
    chainRoot.appendChild(chainDropdown);
    chainRoot.classList.add("hotel-chains-filter__select--open");
    chainWrapper?.classList.add("ds-base-input__wrapper--focus", "ds-base-input__wrapper--filled");
    chainInput.classList.add("ds-base-input__field--focus");
    renderChainDropdown();
  }

  function closeChains() {
    if (!chainDropdown || !chainRoot || !chainInput) return;
    chainDropdown.remove();
    chainDropdown = null;
    chainQuery = "";
    chainInput.value = "";
    chainRoot.classList.remove("hotel-chains-filter__select--open");
    chainWrapper?.classList.remove("ds-base-input__wrapper--focus");
    chainInput.classList.remove("ds-base-input__field--focus");
    renderChainBadges();
  }

  if (chainRoot && chainInput) {
    on(chainInput, "focus", () => openChains());
    on(chainInput, "click", () => openChains());
    on(chainInput, "input", () => {
      chainQuery = chainInput.value;
      if (!chainDropdown) openChains();
      renderChainDropdown();
    });
    on(chainInput, "keydown", event => {
      const key = (event as KeyboardEvent).key;
      if (key === "Escape" || key === "Tab") closeChains();
      if (key === "Enter") event.preventDefault();
    });
    on(chainRoot, "mousedown", event => {
      const target = event.target as Element;
      const option = target.closest<HTMLElement>("[data-local-chain]");
      const badge = target.closest<HTMLElement>("[data-local-chain-badge]");
      const clear = target.closest<HTMLElement>("[data-local-chain-clear]");
      const chevron = target.closest<HTMLElement>(".ds-base-select--icon-button");
      if (option) {
        event.preventDefault();
        const chain = option.dataset.localChain!;
        state.chains = state.chains.includes(chain)
          ? state.chains.filter(c => c !== chain)
          : [...state.chains, chain];
        renderChainDropdown();
        renderChainBadges();
        apply();
      } else if (badge && target.closest("svg")) {
        event.preventDefault();
        state.chains = state.chains.filter(c => c !== badge.dataset.localChainBadge);
        renderChainBadges();
        renderChainDropdown();
        apply();
      } else if (clear) {
        event.preventDefault();
        state.chains = [];
        renderChainBadges();
        renderChainDropdown();
        apply();
      } else if (chevron) {
        event.preventDefault();
        if (chainDropdown) {
          closeChains();
          chainInput.blur();
        } else chainInput.focus();
      }
    });
  }

  // ----- sort dropdown -----
  const sortRoot = listing.querySelector<HTMLElement>(".hotel-sort-dropdown");
  const sortButton = sortRoot?.querySelector<HTMLButtonElement>("button");
  const sortLabel = sortButton?.querySelector<HTMLElement>(".ds-base-button__content-inner");
  const mobileSortLabel = scope.querySelector<HTMLElement>(
    ".hotel-sort-mobile__button .ds-base-button__content-inner"
  );
  let sortList: HTMLElement | null = null;
  if (sortLabel) {
    const text = sortLabel.textContent;
    const mobileText = mobileSortLabel?.textContent ?? null;
    restores.push(() => {
      sortLabel.textContent = text;
      if (mobileSortLabel) mobileSortLabel.textContent = mobileText;
      sortList?.remove();
    });
  }
  function renderSortLabel() {
    if (sortLabel) sortLabel.textContent = SORT_LABELS[state.sort][0];
    if (mobileSortLabel) mobileSortLabel.textContent = SORT_LABELS[state.sort][0];
  }
  function openSort() {
    if (sortList || !sortRoot || !data) return;
    closeChains();
    sortList = document.createElement("div");
    sortList.className = "ds-base-dropdown ds-base-dropdown--rtl hotel-sort-dropdown__list";
    sortList.setAttribute("data-test", "hotel-sort-dropdown-list");
    sortList.style.setProperty("--v2f8120d8", "148px");
    sortList.style.setProperty("--effedd7c", "148px");
    sortList.innerHTML = `<div class="ds-base-dropdown__inner">${SORTS.map(
      (sort, i) =>
        `<div class="ds-dropdown-option text-small-medium${sort === state.sort ? " ds-dropdown-option--selected" : ""} ds-base-dropdown__option ds-base-dropdown__option--divider" data-test="DropdownOptionQC-${i}" data-local-sort="${sort}"><span class="ds-dropdown-option__inner"><span class="ds-dropdown-option__label">${SORT_LABELS[sort][1]}</span><div class="ds-dropdown-option__end"><div class="ds-dropdown-option__after-text">${sort === state.sort ? data!.svg.check ?? "" : '<div class="ds-dropdown-option__icon-placeholder"></div>'}</div></div></span></div>`
    ).join("")}</div>`;
    sortRoot.appendChild(sortList);
  }
  function closeSort() {
    sortList?.remove();
    sortList = null;
  }
  if (sortRoot && sortButton) {
    on(
      sortButton,
      "click",
      event => {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (sortList) closeSort();
        else openSort();
      },
      true
    );
    on(sortRoot, "click", event => {
      const option = (event.target as Element).closest<HTMLElement>("[data-local-sort]");
      if (!option) return;
      event.preventDefault();
      event.stopPropagation();
      state.sort = option.dataset.localSort as ResultsSort;
      closeSort();
      renderSortLabel();
      apply();
    });
  }

  // ----- mobile toolbar: filters sheet + sort list -----
  const filtersMobileBtn = scope.querySelector<HTMLElement>(
    ".hotels-filters-mobile__button"
  );
  const sortMobileBtn = scope.querySelector<HTMLElement>(
    ".hotel-sort-mobile__button"
  );
  const filtersHost =
    panel.closest<HTMLElement>(".hotels-search-layout__filters") ?? panel;
  let filtersBackdrop: HTMLElement | null = null;
  let filtersPlaceholder: Comment | null = null;
  let filtersOpen = false;
  let sortMobileList: HTMLElement | null = null;
  const setImp = (el: HTMLElement, css: Record<string, string>) => {
    Object.keys(css).forEach(key =>
      el.style.setProperty(key, css[key], "important")
    );
  };

  function closeFiltersSheet() {
    if (!filtersOpen) return;
    filtersOpen = false;
    filtersBackdrop?.remove();
    filtersBackdrop = null;
    filtersHost.removeAttribute("data-local-sheet");
    if (filtersPlaceholder?.parentElement) {
      filtersPlaceholder.parentElement.insertBefore(filtersHost, filtersPlaceholder);
      filtersPlaceholder.remove();
    }
    filtersPlaceholder = null;
    filtersHost.style.cssText = "";
    document.body.style.removeProperty("overflow");
  }

  const SHEET_CSS = [
    "[data-local-sheet] *{box-sizing:border-box}",
    "[data-local-sheet] .hotel-filters-form{display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:18px!important;width:100%!important;padding:0 16px!important}",
    "[data-local-sheet] .filter-category{display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:10px!important;width:100%!important}",
    "[data-local-sheet] .filter-category__header,[data-local-sheet] .filter-category__title-row{display:flex!important;align-items:center!important;gap:8px!important;width:100%!important}",
    "[data-local-sheet] .star-rating-filter,[data-local-sheet] .distance-filter{display:flex!important;flex-direction:column!important;align-items:stretch!important;gap:2px!important;width:100%!important}",
    "[data-local-sheet] .star-rating-filter label,[data-local-sheet] .distance-filter label{display:flex!important;align-items:center!important;gap:10px!important;width:100%!important;padding:9px 0!important;justify-content:flex-start!important}",
    "[data-local-sheet] .budget-filter{display:flex!important;gap:10px!important;width:100%!important}",
    "[data-local-sheet] .budget-filter .ds-base-input,[data-local-sheet] .hotel-chains-filter__select,[data-local-sheet] .ds-base-input,[data-local-sheet] .ds-base-input__wrapper{width:100%!important;max-width:100%!important}",
    "[data-local-sheet] .hotels-filters-panel__form{padding-bottom:8px!important}",
    "[data-local-sheet] .hotels-filters-panel{position:static!important;display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;margin:0!important;padding:0!important;border:0!important;background:#fff!important;box-shadow:none!important;height:auto!important;top:auto!important;overflow:visible!important}",
    "[data-local-sheet],[data-local-sheet] .hotels-filters-panel{opacity:1!important;visibility:visible!important;filter:none!important}",
    "[data-local-sheet] .filter-category__content{display:block!important;max-height:none!important;overflow:visible!important;height:auto!important;opacity:1!important}",
    "[data-local-sheet] .ds-base-select,[data-local-sheet] .hotel-chains-filter__select{width:100%!important;max-width:100%!important}",
    "[data-local-sheet] .ds-base-checkbox{display:block!important;position:relative!important;width:100%!important}",
    "[data-local-sheet] .ds-base-checkbox__input{position:absolute!important;opacity:0!important;width:22px!important;height:22px!important;margin:0!important;top:50%!important;inset-inline-start:0!important;transform:translateY(-50%)!important;z-index:2!important;cursor:pointer!important}",
    "[data-local-sheet] .ds-base-checkbox__checkmark{display:block!important;position:relative!important;flex:0 0 22px!important;width:22px!important;height:22px!important;min-width:22px!important;border:2px solid #cbd5e1!important;border-radius:6px!important;background:#fff!important;box-sizing:border-box!important}",
    "[data-local-sheet] .ds-base-checkbox__checkmark::after{content:\"\"!important;position:absolute!important;left:6px!important;top:2px!important;width:6px!important;height:11px!important;border:solid #fff!important;border-width:0 2px 2px 0!important;transform:rotate(45deg)!important;opacity:0!important}",
    "[data-local-sheet] .ds-base-checkbox input:checked+label .ds-base-checkbox__checkmark{background:#6568f4!important;border-color:#6568f4!important}",
    "[data-local-sheet] .ds-base-checkbox input:checked+label .ds-base-checkbox__checkmark::after{opacity:1!important}",
    "[data-local-sheet] .star-rating-filter__label,[data-local-sheet] .distance-filter__label{flex:1 1 auto!important;text-align:start!important}"
  ].join("");
  function openFiltersSheet() {
    if (filtersOpen) return;
    if (!document.getElementById("qic-filters-sheet-css")) {
      const st = document.createElement("style");
      st.id = "qic-filters-sheet-css";
      st.textContent = SHEET_CSS;
      document.head.appendChild(st);
    }
    closeSortMobile();
    closeSort();
    filtersOpen = true;
    filtersPlaceholder = document.createComment("filters-sheet");
    filtersHost.parentElement?.insertBefore(filtersPlaceholder, filtersHost);
    document.body.appendChild(filtersHost);
    filtersBackdrop = document.createElement("div");
    setImp(filtersBackdrop, {
      position: "fixed",
      inset: "0",
      background: "rgba(15,23,42,.45)",
      "z-index": "2147482900",
    });
    filtersBackdrop.addEventListener("click", closeFiltersSheet);
    document.body.appendChild(filtersBackdrop);
    filtersHost.setAttribute("data-local-sheet", "");
    setImp(filtersHost, {
      position: "fixed",
      top: "auto",
      left: "0",
      right: "0",
      bottom: "0",
      width: "100%",
      "max-width": "100%",
      "max-height": "88vh",
      overflow: "auto",
      "z-index": "2147483000",
      display: "block",
      background: "#fff",
      "border-radius": "18px 18px 0 0",
      margin: "0",
      padding: "0 0 22px",
      transform: "none",
      "box-sizing": "border-box",
      "box-shadow": "0 -10px 40px rgba(15,23,42,.22)",
      opacity: "1",
      visibility: "visible",
      filter: "none",
    });
    setImp(panel, { background: "#fff", "box-sizing": "border-box" });
    panel
      .querySelectorAll<HTMLInputElement>(".ds-base-checkbox__input")
      .forEach(el => {
        el.removeAttribute("disabled");
        el.removeAttribute("aria-disabled");
      });
    document.body.style.setProperty("overflow", "hidden");
    const head = panel.querySelector<HTMLElement>(
      ".hotels-filters-panel__header"
    );
    if (head) {
      setImp(head, {
        position: "sticky",
        top: "0",
        background: "#fff",
        "z-index": "2",
        display: "flex",
        "align-items": "center",
        "justify-content": "space-between",
        gap: "12px",
        padding: "16px 16px 10px",
      });
      if (!head.querySelector("[data-local-sheet-close]")) {
        const close = document.createElement("button");
        close.type = "button";
        close.setAttribute("data-local-sheet-close", "");
        close.textContent = "إغلاق";
        setImp(close, {
          border: "0",
          background: "transparent",
          color: "#6568f4",
          "font-weight": "700",
          "font-size": "14px",
          "font-family": "inherit",
          cursor: "pointer",
          padding: "6px 2px",
        });
        close.addEventListener("click", closeFiltersSheet);
        head.appendChild(close);
      }
    }
  }

  function closeSortMobile() {
    sortMobileList?.remove();
    sortMobileList = null;
  }

  function openSortMobile() {
    if (sortMobileList || !sortMobileBtn || !data) return;
    closeFiltersSheet();
    const box = sortMobileBtn.getBoundingClientRect();
    const vw = window.innerWidth || document.documentElement.clientWidth;
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const width = Math.min(Math.max(200, box.width), vw - 24);
    const left = Math.min(
      Math.max(12, box.left),
      Math.max(12, vw - 12 - width)
    );
    const below = vh - box.bottom - 16;
    const up = below < 220;
    sortMobileList = document.createElement("div");
    sortMobileList.className =
      "ds-base-dropdown ds-base-dropdown--rtl hotel-sort-dropdown__list";
    sortMobileList.setAttribute("data-local-sort-mobile", "");
    sortMobileList.innerHTML = `<div class="ds-base-dropdown__inner">${SORTS.map(
      (sort, i) =>
        `<div class="ds-dropdown-option text-small-medium${sort === state.sort ? " ds-dropdown-option--selected" : ""} ds-base-dropdown__option ds-base-dropdown__option--divider" data-test="DropdownOptionQC-${i}" data-local-sort="${sort}"><span class="ds-dropdown-option__inner"><span class="ds-dropdown-option__label">${SORT_LABELS[sort][1]}</span><div class="ds-dropdown-option__end"><div class="ds-dropdown-option__after-text">${sort === state.sort ? data.svg.check ?? "" : '<div class="ds-dropdown-option__icon-placeholder"></div>'}</div></div></span></div>`
    ).join("")}</div>`;
    setImp(sortMobileList, {
      position: "fixed",
      left: `${Math.round(left)}px`,
      right: "auto",
      width: `${Math.round(width)}px`,
      "z-index": "2147483000",
      background: "#fff",
      "border-radius": "12px",
      "box-shadow": "0 14px 36px rgba(15,23,42,.22)",
      overflow: "auto",
      "max-height": `${Math.round(
        Math.max(140, Math.min(240, up ? box.top - 16 : below))
      )}px`,
    });
    if (up) {
      setImp(sortMobileList, { top: "auto", bottom: `${Math.round(vh - box.top + 8)}px` });
    } else {
      setImp(sortMobileList, { bottom: "auto", top: `${Math.round(box.bottom + 8)}px` });
    }
    document.body.appendChild(sortMobileList);
    sortMobileList.addEventListener("click", event => {
      const option = (event.target as Element).closest<HTMLElement>(
        "[data-local-sort]"
      );
      if (!option) return;
      event.preventDefault();
      state.sort = option.dataset.localSort as ResultsSort;
      closeSortMobile();
      renderSortLabel();
      apply();
    });
  }

  if (filtersMobileBtn)
    on(filtersMobileBtn, "click", event => {
      event.preventDefault();
      event.stopPropagation();
      if (filtersOpen) closeFiltersSheet();
      else openFiltersSheet();
    });
  if (sortMobileBtn)
    on(sortMobileBtn, "click", event => {
      event.preventDefault();
      event.stopPropagation();
      if (sortMobileList) closeSortMobile();
      else openSortMobile();
    });
  // ----- outside close -----
  on(
    document,
    "mousedown",
    event => {
      const target = event.target as Node;
      if (chainDropdown && chainRoot && !chainRoot.contains(target)) closeChains();
      if (sortList && sortRoot && !sortRoot.contains(target)) closeSort();
      if (sortMobileList && sortMobileBtn && !sortMobileBtn.contains(target) && !sortMobileList.contains(target)) closeSortMobile();
    },
    true
  );
  on(document, "keydown", event => {
    if ((event as KeyboardEvent).key === "Escape") {
      closeChains();
      closeSort();
    }
  });

  // ----- inputs -> state -----
  function syncControls() {
    starInputs.forEach(input => (input.checked = state.ratings.includes(starValue(input))));
    distInputs.forEach(input => (input.checked = state.distance === distValue(input)));
    if (budget[0]) budget[0].value = state.min === null ? "" : String(state.min);
    if (budget[1]) budget[1].value = state.max === null ? "" : String(state.max);
    budget.forEach(setFilled);
    renderChainBadges();
    renderSortLabel();
  }

  on(panel, "change", event => {
    const input = event.target as HTMLInputElement;
    if (starInputs.includes(input)) {
      const value = starValue(input);
      state.ratings = input.checked
        ? [...state.ratings.filter(r => r !== value), value]
        : state.ratings.filter(r => r !== value);
      apply();
    } else if (distInputs.includes(input)) {
      state.distance = input.checked ? distValue(input) : null;
      distInputs.forEach(other => {
        if (other !== input) other.checked = false;
      });
      apply();
    }
  });

  let budgetTimer: ReturnType<typeof setTimeout> | null = null;
  const readBudget = () => {
    const parse = (input?: HTMLInputElement) => {
      const digits = (input?.value ?? "").replace(/\D/g, "");
      return digits ? Number(digits) : null;
    };
    state.min = parse(budget[0]);
    state.max = parse(budget[1]);
    apply();
  };
  budget.forEach(input => {
    on(input, "input", () => {
      const digits = input.value.replace(/\D/g, "").slice(0, 7);
      if (digits !== input.value) input.value = digits;
      if (budgetTimer) clearTimeout(budgetTimer);
      budgetTimer = setTimeout(readBudget, 700);
    });
    on(input, "keydown", event => {
      if ((event as KeyboardEvent).key === "Enter") {
        event.preventDefault();
        if (budgetTimer) clearTimeout(budgetTimer);
        readBudget();
      }
    });
  });
  listeners.push(() => {
    if (budgetTimer) clearTimeout(budgetTimer);
  });

  // ----- listing -----
  function hrefFor(hotel: ResultsHotel): string {
    const id = (hotel.id ?? "").trim();
    const slug = LOCAL_SLUGS[id] ?? id;
    const q = stay.toString();
    const path = slug ? `/${encodeURIComponent(slug)}` : "";
    return `/${context.locale}/travel/hotels/qatar/doha${path}${q ? `?${q}` : ""}`;
  }
  function appendPage() {
    if (!data) return;
    const next = list.slice(shown, shown + PAGE);
    if (!next.length) return;
    cards.insertAdjacentHTML(
      "beforeend",
      next.map(h => cardHtml(data!, h, nights, hrefFor(h))).join("")
    );
    shown += next.length;
    sentinel.remove();
    if (shown < list.length) cards.after(sentinel);
  }
  const sentinel = document.createElement("div");
  sentinel.setAttribute("data-local-hotels-more", "");
  sentinel.style.height = "1px";
  restores.push(() => sentinel.remove());
  let observer: IntersectionObserver | null = null;
  if (typeof IntersectionObserver === "function") {
    observer = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) appendPage();
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(sentinel);
    listeners.push(() => observer?.disconnect());
  }

  function render() {
    if (!data || disposed) return;
    list = filterHotels(data.hotels, state, nights);
    if (pinnedId) {
      const pinned = list.filter(h => h.id === pinnedId);
      if (pinned.length) list = [...pinned, ...list.filter(h => h.id !== pinnedId)];
    }
    const place = resultsPlaceName(destCity, destId, pinnedId);
    heading.textContent = totalHeading(list.length, place);
    document.title = resultsTitle(list.length, place);
    listing.querySelector("[data-local-hotels-empty]")?.remove();
    cards.innerHTML = "";
    shown = 0;
    if (!list.length) {
      cards.hidden = true;
      sentinel.remove();
      listing.insertAdjacentHTML("beforeend", emptyHtml(data.svg.clear ?? ""));
      return;
    }
    cards.hidden = false;
    appendPage();
  }

  function apply() {
    replaceUrl(resultsQuery(base, state));
    render();
  }

  on(listing, "click", event => {
    const clear = (event.target as Element).closest("[data-local-hotels-clear]");
    if (!clear) return;
    event.preventDefault();
    event.stopPropagation();
    state = { ratings: [], distance: null, min: null, max: null, chains: [], sort: state.sort };
    syncControls();
    apply();
  });

  // Hover gallery (desktop): zone i previews photo i, as in the source card.
  on(
    cards,
    "error",
    event => {
      const img = event.target as HTMLElement;
      if (img instanceof HTMLImageElement) img.style.opacity = "0";
    },
    true
  );
  on(cards, "mouseover", event => {
    const zone = (event.target as Element).closest<HTMLElement>(".image-hover-gallery__zone");
    if (!zone) return;
    const gallery = zone.closest<HTMLElement>(".image-hover-gallery");
    const card = zone.closest<HTMLElement>("[data-local-hotel-id]");
    if (!gallery || !card || !data) return;
    const hotel = data.hotels.find(h => h.id === card.dataset.localHotelId);
    const zones = Array.from(gallery.querySelectorAll(".image-hover-gallery__zone"));
    const index = zones.indexOf(zone);
    if (!hotel || index < 0) return;
    const img = gallery.querySelector<HTMLImageElement>(".base-image img");
    const src = hotel.imgs[Math.min(index, hotel.imgs.length - 1)];
    if (img && src && img.getAttribute("src") !== src) img.setAttribute("src", src);
    gallery
      .querySelectorAll(".image-hover-gallery__indicator")
      .forEach((dot, i) => dot.classList.toggle("image-hover-gallery__indicator--active", i === index));
    gallery
      .querySelector(".more-photos-overlay")
      ?.classList.toggle("more-photos-overlay--active", index === zones.length - 1);
  });
  on(cards, "mouseout", event => {
    const gallery = (event.target as Element).closest<HTMLElement>(".image-hover-gallery");
    const related = (event as MouseEvent).relatedTarget as Node | null;
    if (!gallery || (related && gallery.contains(related))) return;
    const card = gallery.closest<HTMLElement>("[data-local-hotel-id]");
    const hotel = data?.hotels.find(h => h.id === card?.dataset.localHotelId);
    const img = gallery.querySelector<HTMLImageElement>(".base-image img");
    if (img && hotel?.imgs[0]) img.setAttribute("src", hotel.imgs[0]);
    gallery
      .querySelectorAll(".image-hover-gallery__indicator--active")
      .forEach(dot => dot.classList.remove("image-hover-gallery__indicator--active"));
    gallery.querySelector(".more-photos-overlay")?.classList.remove("more-photos-overlay--active");
  });

  const occupancy = occupancyKey(stay);
  const destKey = resolveDestId(destCity, destId);
  Promise.all([
    loadData(destCity, destId),
    loadOccupancy(destKey, occupancy),
    loadCatalog(destKey),
  ])
    .then(([value, rows, catalog]) => {
      const base = catalog?.hotels?.length ? catalog.hotels : value.hotels;
      const nights = catalog?.nights ?? value.nights;
      const chains = catalog?.chains?.length ? catalog.chains : value.chains;
      // No captured rows means the destination has no occupancy capture yet:
      // keep the base listing (or the catalog when there is one).
      if (!rows.length) return { ...value, hotels: base, nights, chains };
      // The rows decide the list, so the bundled snapshot can only contribute
      // metadata: a hotel can be bookable for three guests and not for two.
      const lookup = new Map(value.hotels.map(hotel => [hotel.id, hotel]));
      base.forEach(hotel => lookup.set(hotel.id, hotel));
      return {
        ...value,
        hotels: applyOccupancy(Array.from(lookup.values()), rows),
        nights,
        chains,
      };
    })
    .then(value => {
      if (disposed) return;
      data = value;
      nights = stayNights(stay, value.nights);
      state.chains = state.chains.filter(c => value.chains.includes(c));
      syncControls();
      render();
    })
    .catch(() => {});

  return () => {
    disposed = true;
    listeners.forEach(off => off());
    closeChains();
    closeSort();
    for (let i = restores.length - 1; i >= 0; i -= 1) restores[i]();
  };
}
