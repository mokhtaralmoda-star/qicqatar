import {
  TPL_PLUS_EXTRA,
  type CarPlanQuote,
  type CarComprehensiveTariff,
} from "./car-market-price";

export type QuoteLocale = "ar" | "en";
export type QuotePlan = "comp" | "tpl" | "tplplus";
export type AddonKey =
  | "ppf"
  | "roadside"
  | "life"
  | "offroad"
  | "natural"
  | "personal"
  | "replacement"
  | "desert"
  | "gcc";

/**
 * Add-on prices measured on about 25 original quotes (V = insured car value):
 * natural disasters max(1000, 1% V), off-road max(500, 0.25% V),
 * off-road & desert max(750, 0.5% V), GCC max(500, 0.25% V),
 * personal accident 300 (400 for 7+ seat SUVs), replacement car 300,
 * PPF 550 (shown with a 50% discount tag), roadside 100, life protection 100.
 */
export function addonPrices(
  carValue: number,
  options: { bigSuv?: boolean } = {}
): Record<AddonKey, number> {
  const v = Math.max(0, carValue);
  return {
    ppf: 550,
    roadside: 100,
    life: 100,
    offroad: Math.max(500, Math.round(v * 0.0025)),
    natural: Math.max(1000, Math.round(v * 0.01)),
    personal: options.bigSuv ? 400 : 300,
    replacement: 300,
    desert: Math.max(750, Math.round(v * 0.005)),
    gcc: Math.max(500, Math.round(v * 0.0025)),
  };
}

/** Source behaviour: 11 equal-cent payments; the first one absorbs the remainder. */
export function monthlySplit(total: number): {
  monthly: number;
  first: number;
} {
  const cents = Math.round(Math.max(0, total) * 100);
  const monthlyCents = Math.round(cents / 12);
  return {
    monthly: monthlyCents / 100,
    first: (cents - monthlyCents * 11) / 100,
  };
}

const EN_NUMBER = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const EN_NUMBER_2 = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatQuoteMoney(
  locale: QuoteLocale,
  value: number,
  decimals: 0 | 2 = 0
): string {
  const number = (decimals === 2 ? EN_NUMBER_2 : EN_NUMBER).format(value);
  return locale === "ar" ? `ر.ق\u200e ${number}` : `QAR ${number}`;
}

export function formatAddonMoney(locale: QuoteLocale, value: number): string {
  return locale === "ar"
    ? `+ ر.ق\u200e ${EN_NUMBER.format(value)}`
    : `+QAR ${EN_NUMBER.format(value)}`;
}

const MONTHS: Record<QuoteLocale, readonly string[]> = {
  en: [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
  ar: [
    "يناير",
    "فبراير",
    "مارس",
    "أبريل",
    "مايو",
    "يونيو",
    "يوليو",
    "أغسطس",
    "سبتمبر",
    "أكتوبر",
    "نوفمبر",
    "ديسمبر",
  ],
};

function formatDay(locale: QuoteLocale, date: Date): string {
  return `${date.getDate()} ${MONTHS[locale][date.getMonth()]} ${date.getFullYear()}`;
}

export function parseIsoDay(value: string | null | undefined): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Insurance period: start date to the day before the next anniversary. */
export function insurancePeriod(locale: QuoteLocale, start: Date): string {
  const end = new Date(
    start.getFullYear() + 1,
    start.getMonth(),
    start.getDate() - 1
  );
  return `${formatDay(locale, start)} - ${formatDay(locale, end)}`;
}

/** Vehicle-type dropdown order of the source (same in ar/en); text stays English in both. */
const VEHICLE_TYPES: ReadonlyArray<{
  type: string;
  shape: string;
  usage: string;
}> = [
  { type: "Crossover", shape: "Station Wagon", usage: "Private" },
  { type: "Sedan", shape: "Saloon", usage: "Private" },
  { type: "SUV", shape: "Jeep", usage: "Private" },
  {
    type: "Pickup up to 1 ton",
    shape: "Single Cabin Pick Up",
    usage: "Commercial",
  },
  {
    type: "Pickup over 1 ton",
    shape: "Single Cabin Pick Up",
    usage: "Commercial",
  },
  { type: "Coupe", shape: "Coupe", usage: "Private" },
  { type: "Sports car", shape: "Sport", usage: "Private" },
  { type: "Hatchback", shape: "Hatch Back", usage: "Private" },
];

export function vehicleTypeInfo(index: number | null | undefined) {
  return (index != null ? VEHICLE_TYPES[index] : undefined) ?? VEHICLE_TYPES[1];
}

export type QuotePlanPricing = {
  annual: number;
  coins: number;
  deductible: number | null;
  tplPlusAnnual: number;
};

export function planPricing(
  plan: QuotePlan,
  quote: CarPlanQuote,
  deductible: number | null
): QuotePlanPricing {
  if (plan === "tpl")
    return {
      annual: quote.tpl.annual,
      coins: quote.tpl.coins,
      deductible: null,
      tplPlusAnnual: quote.tpl.annual + TPL_PLUS_EXTRA,
    };
  if (plan === "tplplus")
    return {
      annual: quote.tplPlus.annual,
      coins: quote.tplPlus.coins,
      deductible: null,
      tplPlusAnnual: quote.tplPlus.annual,
    };
  const tariffs = quote.comprehensive.tariffs;
  const chosen: CarComprehensiveTariff =
    tariffs.find(tariff => tariff.deductible === deductible) ??
    quote.comprehensive.cheapest;
  return {
    annual: chosen.annual,
    coins: quote.comprehensive.coins,
    deductible: chosen.deductible,
    tplPlusAnnual: chosen.annual,
  };
}
