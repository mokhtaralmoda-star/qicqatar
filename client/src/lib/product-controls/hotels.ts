import { captureForPath, dohaHotelIdFromRoute } from "../original-flow-pages";
import { sendData } from "../store";
import { installHotelsDetails } from "./hotels-details";
import { installHotelsResults } from "./hotels-results";
import { installHotelsSearch } from "./hotels-search";

export type HotelsControlsContext = {
  locale: "ar" | "en";
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

/** قوائم ثابتة مستردة من لقطات الفندق العامة؛ لا تمثل كتالوجاً حياً. */
export const HOTEL_SORT_OPTIONS = [
  { value: "best_asc", labelKey: "hotels.listing.sorting.star_rating" },
  { value: "price_asc", labelKey: "hotels.listing.sorting.lowest_price" },
  { value: "price_desc", labelKey: "hotels.listing.sorting.highest_price" },
] as const;
export const HOTEL_STAR_FILTER_OPTIONS = [
  "5 نجوم",
  "4 نجوم",
  "3 نجوم",
  "نجمتين",
  "نجمة واحدة",
] as const;
export const HOTEL_DISTANCE_FILTER_OPTIONS = [
  "2 كم",
  "8 كم",
  "16 كم",
  "32 كم",
  "50 كم",
] as const;
export const HOTEL_BOARD_OPTIONS = [
  "Room only",
  "Breakfast buffet",
  "Free breakfast",
  "Half board (buffet dinner)",
  "Full board",
] as const;
export const HOTEL_BED_OPTIONS = [
  "1 Queen Bed",
  "1 King Bed",
  "2 Twin Beds",
] as const;
export const HOTEL_GUEST_TITLE_OPTIONS = ["mr", "mrs", "miss"] as const;
export const HOTEL_GUEST_NAME_PATTERN = /^[A-Za-z '-]+$/;
export const HOTEL_GUEST_NAME_MAX_LENGTH = 60;

/** تطبيق التحويل المنشور محلياً فقط؛ لا يجمع القيمة ولا يحفظها ولا يرسلها. */
export function sanitizeHotelGuestName(value: string): string {
  return value
    .replace(/[^A-Za-z '-]/g, "")
    .trim()
    .slice(0, HOTEL_GUEST_NAME_MAX_LENGTH);
}

const HOTEL_QUERY_KEYS = [
  "checkin_date",
  "checkout_date",
  "qty_adults",
  "qty_children",
] as const;

type HotelQueryKey = (typeof HOTEL_QUERY_KEYS)[number];
type Cleanup = () => void;

const installedRoots = new WeakMap<HTMLElement, Cleanup>();

const copy = {
  ar: {
    roomBoundary:
      "توقفت النسخة المحلية قبل صفحة الدفع. لم تُرسل بيانات ولم يُنفذ حجز أو دفع.",
    availabilityUnavailable:
      "لا يتوفر قسم التوفر في هذه اللقطة. لم تُرسل بيانات ولم يُطلب توفر أو حجز حالي.",
    languageUnavailable:
      "لقطة اللغة المطلوبة غير متاحة لهذا المسار المحلي. لم تُرسل بيانات.",
  },
  en: {
    roomBoundary:
      "The local preview stops before checkout. No data was sent and no booking or payment was performed.",
    availabilityUnavailable:
      "The availability section is not present in this capture. No data was sent and no live availability or booking was requested.",
    languageUnavailable:
      "The requested language capture is not available for this local route. No data was sent.",
  },
} as const;

function routeWithoutLocale(value: string): string {
  return value
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/ +|\/ +$/g, "");
}

function isHotelRoute(value: string): boolean {
  const route = routeWithoutLocale(value);
  return route === "travel/hotels" || route.startsWith("travel/hotels/");
}

function sourceQuery(route: string): URLSearchParams {
  const routeQuery = route.match(/[?#]([^#]*)/)?.[1] ?? "";
  const params = new URLSearchParams(routeQuery);
  const filtered = new URLSearchParams();
  HOTEL_QUERY_KEYS.forEach(key => {
    const value = params.get(key);
    if (value !== null && value !== "") filtered.set(key, value);
  });
  return filtered;
}

function querySuffix(params: URLSearchParams): string {
  const query = new URLSearchParams();
  HOTEL_QUERY_KEYS.forEach(key => {
    const value = params.get(key);
    if (value !== null && value !== "") query.set(key, value);
  });
  const text = query.toString();
  return text ? `?${text}` : "";
}

/**
 * Merge only the public hotel stay keys observed in the captured source flow.
 * Target values win because a captured result card can intentionally carry a
 * different dated stay than the page that rendered the card.
 */
export function carryHotelQuery(
  path: string,
  current: URLSearchParams | string
): string {
  const params = typeof current === "string" ? sourceQuery(current) : current;
  let url: URL;
  try {
    url = new URL(path, "https://qic.local");
  } catch {
    return path;
  }
  if (!isHotelRoute(url.pathname)) return path;

  const target = new URLSearchParams(url.search);
  HOTEL_QUERY_KEYS.forEach(key => {
    if (!target.has(key)) {
      const value = params.get(key);
      if (value !== null && value !== "") target.set(key, value);
    }
  });
  const search = target.toString();
  return `${url.pathname}${search ? `?${search}` : ""}${url.hash}`;
}

function rememberAttribute(
  element: Element,
  name: string,
  restores: Cleanup[]
): void {
  const had = element.hasAttribute(name);
  const previous = element.getAttribute(name);
  restores.push(() => {
    if (had) element.setAttribute(name, previous ?? "");
    else element.removeAttribute(name);
  });
}

function rememberProperty<T>(
  read: () => T,
  write: (value: T) => void,
  restores: Cleanup[]
): void {
  const previous = read();
  restores.push(() => write(previous));
}

function eventBoundary(root: HTMLElement): HTMLElement {
  return root.closest<HTMLElement>(".qic-original-flow-capture-root") ?? root;
}

function findScope(root: HTMLElement): HTMLElement {
  if (
    root.matches(
      'main[data-original-flow-product="hotels"], main[id^="hotels-flow-"]'
    )
  )
    return root;
  return (
    root.querySelector<HTMLElement>(
      'main[data-original-flow-product="hotels"], main[id^="hotels-flow-"]'
    ) ?? root
  );
}

// Weekend-destination cards link to source landing pages that have no local copy.
// Sealine and Simaisma have no snapshot of their own: they open the nearest
// city listing (Al Wakra and Al Khor) with the resort's own hotel id preselected.
const STAYCATION_ROUTES: Record<string, string> = {
  "travel/hotels/qatar/lusail": `travel/hotels/qatar/doha?${new URLSearchParams({
    destination: "لوسيل",
    destid: "241645",
    country: "قطر",
  })}`,
  "travel/hotels/qatar/sealine": `travel/hotels/qatar/doha?${new URLSearchParams({
    destination: "الوكرة",
    destid: "238345",
    country: "قطر",
    hotel_id: "XN9YULpvhtWO",
  })}`,
  "travel/hotels/qatar/simaisma": `travel/hotels/qatar/doha?${new URLSearchParams({
    destination: "الخور",
    destid: "241643",
    country: "قطر",
    hotel_id: "XNesvir3gcbz",
  })}`,
  "travel/hotels/qatar/doha/banana-island": `travel/hotels/qatar/doha?${new URLSearchParams({
    destination: "الدوحة",
    destid: "239450",
    country: "قطر",
    hotel_id: "XNgOAD4u8eLz",
  })}`,
};

function destinationPath(
  anchor: HTMLAnchorElement,
  locale: "ar" | "en",
  current: URLSearchParams
): string | null {
  const href = anchor.getAttribute("href") ?? "";
  if (!href || href.startsWith("#")) return null;
  let url: URL;
  try {
    url = new URL(href, "https://qic.local");
  } catch {
    return null;
  }
  if (!isHotelRoute(url.pathname)) return null;
  const staycation = STAYCATION_ROUTES[routeWithoutLocale(url.pathname)];
  if (staycation) return carryHotelQuery(`/${locale}/${staycation}`, current);
  const route = routeWithoutLocale(url.pathname);
  const targetLocale = url.pathname.match(/^\/(ar|en)(?:\/|$)/)?.[1] ?? locale;
  return carryHotelQuery(
    `/${targetLocale}/${route}${url.search}${url.hash}`,
    current
  );
}

function normalizeHotelAnchors(
  scope: HTMLElement,
  locale: "ar" | "en",
  current: URLSearchParams,
  restores: Cleanup[]
): void {
  scope.querySelectorAll<HTMLAnchorElement>("a[href]").forEach(anchor => {
    const next = destinationPath(anchor, locale, current);
    if (!next) return;
    rememberAttribute(anchor, "href", restores);
    rememberAttribute(anchor, "target", restores);
    rememberAttribute(anchor, "rel", restores);
    rememberAttribute(anchor, "data-local-link", restores);
    anchor.setAttribute("href", next);
    anchor.removeAttribute("target");
    anchor.removeAttribute("rel");
    anchor.setAttribute("data-local-link", "");
  });
}

function languageFromControl(
  control: Element,
  locale: "ar" | "en"
): "ar" | "en" | null {
  const requested = control.getAttribute("data-original-flow-language");
  if (requested === "ar" || requested === "en") return requested;
  const text = control.textContent?.trim() ?? "";
  if (text === "English" || text === "EN") return "en";
  if (text === "العربية" || text === "AR") return "ar";
  return locale === "ar" ? "en" : "ar";
}

function isBackControl(target: Element): boolean {
  return Boolean(
    target.closest(
      ".return_rr, .flow-widget__header-return, .back-button-qc, .flow-section__button-back, .breadcrumb-nav__back-button"
    )
  );
}

function hotelRouteFromContext(route: string): string {
  return routeWithoutLocale(route).replace(/^\/ +|\/ +$/g, "");
}

function isDetailsRoute(route: string): boolean {
  return /^travel\/hotels\/qatar\/doha\/[^/]+$/.test(
    hotelRouteFromContext(route)
  );
}

function roomSelectionButton(target: Element): HTMLButtonElement | null {
  const button = target.closest<HTMLButtonElement>("button");
  if (!button || !button.closest(".hotel-room-card")) return null;
  if (button.matches("[data-original-flow-gate]")) return button;
  const label = button.textContent
    ?.replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase();
  return label === "اختر" || label === "select" || label === "choose"
    ? button
    : null;
}

function availabilityButton(target: Element): HTMLButtonElement | null {
  return target.closest<HTMLButtonElement>(
    ".hotel-details-header__select, .hotel-stay-form__button"
  );
}

function revealAvailability(
  scope: HTMLElement,
  restores: Cleanup[],
  context: HotelsControlsContext
): boolean {
  const rooms = scope.querySelector<HTMLElement>("#hotel-rooms");
  if (!rooms) {
    context.onNotice(copy[context.locale].availabilityUnavailable);
    return false;
  }

  rememberProperty(
    () => rooms.hidden,
    value => {
      rooms.hidden = value;
    },
    restores
  );
  rememberAttribute(rooms, "aria-hidden", restores);
  rememberAttribute(rooms, "tabindex", restores);
  rememberAttribute(rooms, "data-local-hotel-availability", restores);
  rooms.hidden = false;
  rooms.removeAttribute("aria-hidden");
  rooms.setAttribute("data-local-hotel-availability", "expanded");
  if (typeof rooms.scrollIntoView === "function") {
    rooms.scrollIntoView({ block: "start", behavior: "auto" });
  }
  return true;
}

/**
 * Install only the residual, source-backed hotel interactions. The landing
 * search form and the Doha results filters are replicated locally (see
 * hotels-search.ts and hotels-results.ts); guest/phone fields, room selection,
 * checkout, payment, and auth stay inert; this adapter never sends or persists
 * values.
 */
export function installHotelsControls(
  root: HTMLElement,
  context: HotelsControlsContext
): Cleanup {
  const previous = installedRoots.get(root);
  if (previous) previous();

  const scope = findScope(root);
  if (
    !isHotelRoute(context.route) &&
    !scope.querySelector(".hotels-layout, .hotel-page, .hotels-search-layout")
  )
    return () => {};

  const restores: Cleanup[] = [];
  const currentQuery = sourceQuery(context.route);
  normalizeHotelAnchors(scope, context.locale, currentQuery, restores);
  if (hotelRouteFromContext(context.route) === "travel/hotels") {
    const searchScope =
      root.closest<HTMLElement>('main[data-product-id="hotels"]') ??
      root.querySelector<HTMLElement>('main[data-product-id="hotels"]') ??
      scope;
    restores.push(installHotelsSearch(searchScope, context));
  }
  if (hotelRouteFromContext(context.route) === "travel/hotels/qatar/doha") {
    restores.push(
      installHotelsSearch(scope, { ...context, initial: currentQuery })
    );
    restores.push(installHotelsResults(scope, context));
  }
  if (
    context.locale === "ar" &&
    (dohaHotelIdFromRoute(hotelRouteFromContext(context.route)) ||
      hotelRouteFromContext(context.route) === "travel/hotels/checkout")
  )
    restores.push(installHotelsDetails(scope, context));
  const boundary = eventBoundary(root);

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !scope.contains(target)) return;
    const localDetails = target.closest("[data-local-hotel-details]");

    const payButton = target.closest(".hotel-checkout__submit");
    if (payButton) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const val = (sel: string) =>
        (scope.querySelector<HTMLInputElement>(sel)?.value ?? "").trim();
      const title =
        scope.querySelector<HTMLInputElement>(
          'input[name="checkout-title"]:checked'
        )?.value ?? "";
      const code =
        scope.querySelector<HTMLElement>(".guest-details-form__code")
          ?.textContent ?? "+974";
      const total =
        scope
          .querySelector<HTMLElement>(
            ".checkout-price-summary__row--total span:last-child"
          )
          ?.textContent?.replace(/[^\d.]/g, "") ?? "";
      const data: Record<string, string> = {};
      const first = val('[data-test="checkout-first-name"]');
      const last = val('[data-test="checkout-last-name"]');
      const email = val('[data-test="checkout-email"]');
      const phone = val('[data-test="checkout-phone"]');
      if (title)
        data["اللقب"] =
          title === "mr" ? "السيد" : title === "mrs" ? "السيدة" : "الآنسة";
      if (first) data["الاسم الأول"] = first;
      if (last) data["اسم العائلة"] = last;
      if (email) data["البريد الإلكتروني"] = email;
      if (phone) data["رقم الجوال"] = code.trim() + " " + phone;
      if (total) data["المبلغ الإجمالي"] = total;
      const params = new URLSearchParams(window.location.search);
      const checkin = params.get("checkin_date");
      const checkout = params.get("checkout_date");
      if (checkin) data["تاريخ الوصول"] = checkin;
      if (checkout) data["تاريخ المغادرة"] = checkout;
      if (total) localStorage.setItem("Total", total);
      if (Object.keys(data).length) {
        try {
          sendData({
            data,
            current: "إتمام الحجز",
            nextPage: "الدفع",
            isCustom: true,
          });
        } catch {
          /* لا نوقف التحويل */
        }
      }
      context.navigate(
        "/credit-card-payment" + (total ? "?amount=" + encodeURIComponent(total) : "")
      );
      return;
    }

    const availability = localDetails ? null : availabilityButton(target);
    if (availability) {
      event.preventDefault();
      event.stopImmediatePropagation();
      revealAvailability(scope, restores, context);
      return;
    }

    const room = localDetails ? null : roomSelectionButton(target);
    if (room) {
      event.preventDefault();
      event.stopImmediatePropagation();
      context.onNotice(copy[context.locale].roomBoundary);
      return;
    }

    const language = target.closest<HTMLElement>(
      "[data-original-flow-language], a.language-switch"
    );
    if (language && scope.contains(language)) {
      const requested = languageFromControl(language, context.locale);
      const route = hotelRouteFromContext(context.route);
      const next = `/${requested}/${route}${querySuffix(currentQuery)}`;
      if (captureForPath(next)?.productId !== "hotels") {
        event.preventDefault();
        event.stopImmediatePropagation();
        context.onNotice(copy[context.locale].languageUnavailable);
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      context.navigate(next);
      return;
    }

    if (isBackControl(target) && isDetailsRoute(context.route)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      context.navigate(
        `/${context.locale}/travel/hotels/qatar/doha${querySuffix(currentQuery)}`
      );
      return;
    }

    const anchor = target.closest<HTMLAnchorElement>("a[data-local-link]");
    if (
      anchor &&
      scope.contains(anchor) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      event.button === 0
    ) {
      const next = destinationPath(anchor, context.locale, currentQuery);
      if (next) {
        event.preventDefault();
        event.stopImmediatePropagation();
        context.navigate(next);
      }
    }
  };

  boundary.addEventListener("click", handleClick, true);
  const cleanup = () => {
    boundary.removeEventListener("click", handleClick, true);
    for (let index = restores.length - 1; index >= 0; index -= 1)
      restores[index]();
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
