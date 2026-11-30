export const BOAT_DETAIL_STEPS = [
  "boat-name",
  "boat-registration",
  "boat-chassis",
  "boat-port",
  "boat-engine",
  "boat-capacity",
  "boat-number-engines",
  "user-startdate",
  "user-name",
  "user-id",
  "user-email",
  "plan-select",
  "plan-tpl-commercialtype",
  "tpl-quote",
] as const;

export type BoatDetailStep = (typeof BOAT_DETAIL_STEPS)[number];
export type BoatDetailLocale = "ar" | "en";
const prefix = "boat-yacht-insurance/";

/** The user's sent order, not a claim that every provider branch is reproduced. */
export function boatDetailStep(route: string): BoatDetailStep | null {
  const leaf = route
    .split(/[?#]/, 1)[0]
    ?.replace(/^\/+|\/+$/g, "")
    .replace(/^(ar|en)\//, "");
  if (!leaf?.startsWith(prefix)) return null;
  const step = leaf.slice(prefix.length);
  return BOAT_DETAIL_STEPS.includes(step as BoatDetailStep)
    ? (step as BoatDetailStep)
    : null;
}

export function boatDetailPath(
  locale: BoatDetailLocale,
  step: BoatDetailStep
): string {
  return `/${locale}/${prefix}${step}`;
}

export function boatDetailPrevious(
  locale: BoatDetailLocale,
  step: BoatDetailStep
): string {
  const index = BOAT_DETAIL_STEPS.indexOf(step);
  return index <= 0
    ? `/${locale}/${prefix}boat-speed`
    : boatDetailPath(locale, BOAT_DETAIL_STEPS[index - 1]!);
}

export function boatDetailNext(
  locale: BoatDetailLocale,
  step: BoatDetailStep
): string | null {
  const next = BOAT_DETAIL_STEPS[BOAT_DETAIL_STEPS.indexOf(step) + 1];
  return next ? boatDetailPath(locale, next) : null;
}
