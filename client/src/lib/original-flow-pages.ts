import captureRegistry from "./original-flow-pages.json";
import dohaHotelIds from "./hotels-doha-ids.json";
import extraHotelIds from "./product-controls/hotels-details-index.json";
import allHotelIds from "./product-controls/hotels-details-all.json";

export interface OriginalFlowVariant {
  key: string;
  label: string;
  htmlKey: string;
  styleHref: string;
  provenance: "observed" | "public-template";
  blocker: string;
  sourceUrls?: string[];
  missingRuntime?: string[];
}

export interface OriginalFlowCapture {
  productId: string;
  locale: "ar" | "en";
  route: string;
  entryRoute: string;
  title: string;
  htmlKey: string;
  styleHref: string;
  sourceUrl: string;
  blocker: string;
  entry: boolean;
  provenance?: "observed" | "public-template";
  sourceUrls?: string[];
  previousRoute?: string;
  nextRoute?: string;
  /** Conditional source edge; the product's local controller enforces it. */
  nextRouteCondition?: "beneficiary-adult";
  missingRuntime?: string[];
  variantKey?: string;
  variantLabel?: string;
  variants?: OriginalFlowVariant[];
}

type OriginalFlowRegistry = {
  captures: OriginalFlowCapture[];
};

const registry = captureRegistry as OriginalFlowRegistry;

export const captures: readonly OriginalFlowCapture[] = registry.captures;

function routeParts(path: string) {
  const withoutQueryOrHash = path.split(/[?#]/, 1)[0] ?? "";
  const withoutSlashes = withoutQueryOrHash.replace(/^\/+|\/+$/g, "");
  const localeMatch = withoutSlashes.match(/^(ar|en)(?:\/|$)/);
  const locale = localeMatch?.[1] as "ar" | "en" | undefined;
  const route = localeMatch
    ? withoutSlashes.slice(localeMatch[0].length)
    : withoutSlashes;
  return { locale, route };
}

const dohaHotels = dohaHotelIds as unknown as Record<string, [string, number]>;
const extraHotels = extraHotelIds as any;
const allHotels = allHotelIds as any;
const HOTEL_DETAIL_ROUTE = /^travel\/hotels\/[^/]+\/[^/]+\/(.+)$/;
const HOTEL_ID_SHAPE = /(XN[A-Za-z0-9]{8,})$/;

/**
 * Hotel id from a details route. The last segment may be "name-id" or a bare
 * id, and may be URL encoded. An id missing from the local metadata maps is
 * still returned, so a captured results card never dead-ends on a 404.
 */
export function dohaHotelIdFromRoute(route: string): string | null {
  const segment = route.match(HOTEL_DETAIL_ROUTE)?.[1];
  if (!segment) return null;
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    /* keep the raw segment */
  }
  if (!decoded || decoded.includes("/")) return null;
  return decoded.match(HOTEL_ID_SHAPE)?.[1] ?? decoded;
}

function starsTitle(stars: number): string {
  if (stars === 1) return "فندق نجمة واحدة";
  if (stars === 2) return "فندق نجمتين";
  return `فندق ${stars} نجوم`;
}

const fallbackCaptures = new Map<string, OriginalFlowCapture>();

export function captureForPath(path: string): OriginalFlowCapture | null {
  const { locale, route } = routeParts(path);
  const exact =
    captures.find(
      capture =>
        (!locale || capture.locale === locale) &&
        (capture.route === route ||
          (capture.entry && capture.entryRoute === route))
    ) ?? null;
  if (exact) return exact;
  if (route === "travel/hotels/checkout") {
    const cachedCheckout = fallbackCaptures.get(`${locale ?? "ar"}/${route}`);
    if (cachedCheckout) return cachedCheckout;
    const checkoutTemplate = captures.find(
      capture =>
        capture.locale === "ar" &&
        capture.htmlKey === "hotels/ar-saraya-details.html"
    );
    if (!checkoutTemplate) return null;
    const checkoutCapture: OriginalFlowCapture = {
      ...checkoutTemplate,
      locale: locale ?? checkoutTemplate.locale,
      route,
      previousRoute: "",
      title:
        locale === "en"
          ? "Checkout | Qatar Insurance"
          : "إتمام الحجز | قطر للتأمين",
    };
    fallbackCaptures.set(`${locale ?? "ar"}/${route}`, checkoutCapture);
    return checkoutCapture;
  }
  const id = dohaHotelIdFromRoute(route);
  if (!id) return null;
  const cacheKey = `${locale ?? "ar"}/${route}`;
  const cached = fallbackCaptures.get(cacheKey);
  if (cached) return cached;
  const template =
    captures.find(
      capture =>
        (!locale || capture.locale === locale) &&
        /(?:^|\/)saraya-details\.html$/.test(capture.htmlKey)
    ) ??
    captures.find(
      capture => capture.htmlKey === "hotels/ar-saraya-details.html"
    );
  if (!template) return null;
  const meta: [string, number, string?] =
    dohaHotels[id] ?? extraHotels[id] ?? allHotels[id] ?? [id, 0, ""];
  const [name, stars, city] = meta;
  const title =
    locale === "en"
      ? `${name} — ${stars ? `${stars} star hotel` : "Hotel"} in ${city || "Doha"} | Qatar Insurance`
      : `${name} — ${starsTitle(stars)} في ${city || "الدوحة"} | قطر للتأمين`;
  const fallback: OriginalFlowCapture = {
    ...template,
    locale: locale ?? template.locale,
    route,
    title,
  };
  fallbackCaptures.set(cacheKey, fallback);
  return fallback;
}

/** Explicit local display variant only; source path/product/locale remain unchanged. */
export function capturedDisplayVariant(
  capture: OriginalFlowCapture,
  key: string | null
): OriginalFlowCapture {
  const variant = key
    ? capture.variants?.find(item => item.key === key)
    : undefined;
  return variant
    ? {
        ...capture,
        htmlKey: variant.htmlKey,
        styleHref: variant.styleHref,
        provenance: variant.provenance,
        blocker: variant.blocker,
        sourceUrls: variant.sourceUrls ?? capture.sourceUrls,
        missingRuntime: variant.missingRuntime ?? capture.missingRuntime,
        variantKey: variant.key,
        variantLabel: variant.label,
      }
    : capture;
}

export function flowEntryPath(
  productId: string,
  locale: "ar" | "en"
): string | null {
  const capture = captures.find(
    item => item.productId === productId && item.locale === locale && item.entry
  );
  return capture ? `/${locale}/${capture.entryRoute}` : null;
}

function linkedCapturedPath(
  capture: OriginalFlowCapture,
  route: string | undefined
): string | null {
  if (!route || /^[\/]|[\s?#:]|(?:^|\/)\.\.(?:\/|$)/.test(route)) return null;
  const path = `/${capture.locale}/${route}`;
  const linked = captureForPath(path);
  return linked?.productId === capture.productId ? path : null;
}

/** Only source-defined links to registered local screens can advance the UI. */
export function nextCapturedPath(capture: OriginalFlowCapture): string | null {
  return linkedCapturedPath(capture, capture.nextRoute);
}

export function previousCapturedPath(
  capture: OriginalFlowCapture,
  productRoute: string
): string {
  const sourcePrevious = linkedCapturedPath(capture, capture.previousRoute);
  if (sourcePrevious) return sourcePrevious;
  if (
    capture.productId === "car" &&
    capture.route === "car-insurance/flow/more-details"
  ) {
    const previous = `/${capture.locale}/car-insurance/flow/chassis-number`;
    return captureForPath(previous)
      ? previous
      : `/${capture.locale}/${productRoute}`;
  }
  if (
    capture.productId === "school" &&
    capture.route === "school-fees/personal-details"
  )
    return `/${capture.locale}/school-fees/about`;
  if (
    capture.productId === "hotels" &&
    capture.route.startsWith("travel/hotels/qatar/doha/")
  ) {
    const previous = `/${capture.locale}/travel/hotels/qatar/doha`;
    return captureForPath(previous)
      ? previous
      : `/${capture.locale}/${productRoute}`;
  }
  return `/${capture.locale}/${productRoute}`;
}
