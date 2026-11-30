export type VisitorMarketTrip = {
  durationCode: string;
  durationDays: number;
};

export const VISITOR_MARKET_PRICE_PROVENANCE = "market-estimate" as const;

/**
 * Official Decision 17/2022 provides the single public government rate used by
 * this local estimate: QAR 50 per month for the visitor health cover.
 */
export const VISITOR_HEALTH_MONTHLY_RATE_QAR = 50;

/**
 * User-approved local assumption for the optional Belongings/trip addon:
 * QAR 25 per month per visitor. This is not a published Qatar market price
 * or QIC tariff.
 */
export const VISITOR_ADDON_LOCAL_MONTHLY_RATE_QAR = 25;

/** Explicit product-code to month mapping; V365 is twelve months, not thirteen. */
export const VISITOR_DURATION_MONTHS = {
  V30: 1,
  V60: 2,
  V90: 3,
  V120: 4,
  V150: 5,
  V180: 6,
  V210: 7,
  V240: 8,
  V270: 9,
  V300: 10,
  V330: 11,
  V365: 12,
} as const;

/** Explicit product-code to expected source duration-day mapping. */
export const VISITOR_DURATION_EXPECTED_DAYS = {
  V30: 30,
  V60: 60,
  V90: 90,
  V120: 120,
  V150: 150,
  V180: 180,
  V210: 210,
  V240: 240,
  V270: 270,
  V300: 300,
  V330: 330,
  V365: 365,
} as const;

type VisitorDurationCode = keyof typeof VISITOR_DURATION_MONTHS;

export type VisitorMarketPriceResult = {
  provenance: typeof VISITOR_MARKET_PRICE_PROVENANCE;
  months: number | null;
  healthPerPerson: number | null;
  healthTotal: number | null;
  addonPerPerson: number | null;
  addonTotal: number | null;
  total: number | null;
};

function emptyMarketPrice(): VisitorMarketPriceResult {
  return {
    provenance: VISITOR_MARKET_PRICE_PROVENANCE,
    months: null,
    healthPerPerson: null,
    healthTotal: null,
    addonPerPerson: null,
    addonTotal: null,
    total: null,
  };
}

function validDurationCode(
  trip: VisitorMarketTrip | null
): VisitorDurationCode | null {
  if (!trip || typeof trip !== "object") return null;
  if (
    typeof trip.durationCode !== "string" ||
    !Number.isFinite(trip.durationDays)
  )
    return null;

  const code = trip.durationCode;
  if (
    !Object.hasOwn(VISITOR_DURATION_MONTHS, code) ||
    !Object.hasOwn(VISITOR_DURATION_EXPECTED_DAYS, code)
  )
    return null;

  const durationCode = code as VisitorDurationCode;
  return trip.durationDays === VISITOR_DURATION_EXPECTED_DAYS[durationCode]
    ? durationCode
    : null;
}

function validVisitorCount(visitorCount: number): boolean {
  return (
    Number.isInteger(visitorCount) && visitorCount >= 1 && visitorCount <= 10
  );
}

/**
 * Estimate the local visitor health price from duration and visitor count only.
 *
 * The multi-visitor sum is a local estimator assumption, not a QIC quote: it
 * applies no discounts, fees, age, gender, or nationality modifiers. It also
 * makes no policy-eligibility guarantee and does not source prices from a QIC
 * backend. The health rate is the public-tariff input for this estimate; the
 * optional addon is only the user-approved local assumption documented above,
 * not a published Qatar market price or QIC tariff.
 */
export function calculateVisitorMarketPrice(
  trip: VisitorMarketTrip | null,
  visitorCount: number,
  addonSelected = false
): VisitorMarketPriceResult {
  const durationCode = validDurationCode(trip);
  if (!durationCode || !validVisitorCount(visitorCount))
    return emptyMarketPrice();

  const months = VISITOR_DURATION_MONTHS[durationCode];
  const healthPerPerson = VISITOR_HEALTH_MONTHLY_RATE_QAR * months;
  const healthTotal = healthPerPerson * visitorCount;
  const addonPerPerson = VISITOR_ADDON_LOCAL_MONTHLY_RATE_QAR * months;
  const addonTotal = addonPerPerson * visitorCount;

  return {
    provenance: VISITOR_MARKET_PRICE_PROVENANCE,
    months,
    healthPerPerson,
    healthTotal,
    addonPerPerson,
    addonTotal,
    total: addonSelected ? healthTotal + addonTotal : healthTotal,
  };
}

/** Render only finite, whole, positive QAR amounts; callers add currency labels. */
export function formatVisitorMarketAmount(value: number | null): string {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    Number.isInteger(value) &&
    value > 0
    ? String(value)
    : "—";
}
