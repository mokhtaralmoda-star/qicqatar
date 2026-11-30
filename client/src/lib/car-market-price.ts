/**
 * Qatar car-plan prices calibrated on the real qic.online quote engine.
 *
 * The original prices every quote on its server (POST /api/v3/vehicle-props and
 * /api/v3/quotes). On 2026-11-28 we drove the public flow with dummy data (no OTP is
 * required) and recorded 25 real quotes (reference/v89-original-quotes.jsonl). What they show:
 *  - TPL: 400 (4 cyl sedan), 500 (4 cyl crossover / SUV), 600 (6 cyl), 800 (8 cyl),
 *    pickup up to 1 t 750 and over 1 t 850. TPL Plus is always TPL + 600.
 *  - Coins: 20 for TPL and TPL Plus, 50 for Comprehensive.
 *  - The source offers Comprehensive online only for cars up to one year old (model year
 *    current or previous). We show it for every model; older cars use an estimated age
 *    loading on the measured rate (x1.1 to x1.7) and a QAR 1,100 floor.
 *  - The insured value is min / medium / max = 80% / 100% / 120% of the market value.
 *  - Comprehensive is a model-specific share of the value (1.5% to 5%); the excess
 *    tiers are 0 / 500 / 1,500 (about -8% and -15%). A typical 8 cylinder car has no tiers.
 * Models that were measured use their measured rate; other models use the median rate.
 * Everything stays in memory; nothing is sent anywhere.
 */
export const CAR_MARKET_PRICE_PROVENANCE = "market-estimate" as const;
export const TPL_MINIMUM = 400;
export const TPL_PLUS_EXTRA = 600;
export const TPL_PLUS_OWN_DAMAGE_LIMIT = 5000;
export const TPL_PLUS_DEDUCTIBLE = 350;
/**
 * The source quotes Comprehensive online only for cars up to this many years old. Here
 * Comprehensive is shown for every model; older cars use an estimated age loading.
 */
export const SOURCE_COMPREHENSIVE_MAX_AGE = 1;
/** Lowest comprehensive price we show for old, low-value cars (published QIC online minimum). */
export const COMPREHENSIVE_MINIMUM = 1100;
/** Estimated loading on the measured rate for cars older than the source quotes (market practice). */
function ageRateFactor(age: number): number {
  if (age <= SOURCE_COMPREHENSIVE_MAX_AGE) return 1;
  if (age <= 3) return 1.1;
  if (age <= 5) return 1.2;
  if (age <= 8) return 1.35;
  if (age <= 11) return 1.5;
  return 1.7;
}
export const COINS = { comprehensive: 50, tplPlus: 20, tpl: 20 } as const;
export type CarBodyClass = "standard" | "suv" | "sport" | "commercial";
export type CarMakeTier = "economy" | "mid" | "premium" | "ultra";
/**
 * Vehicle-type dropdown order of the source form (same order in Arabic and English):
 * Crossover, Sedan, SUV, Pickup < 1t, Pickup > 1t, Coupe, Sports, Hatchback, Bus, Van,
 * Ambulance, Truck, Motorcycle, Truck box, Heavy truck.
 */
const BODY_BY_VEHICLE_TYPE_INDEX: CarBodyClass[] = [
  "suv",
  "standard",
  "suv",
  "suv",
  "suv",
  "sport",
  "sport",
  "standard",
  "commercial",
  "commercial",
  "commercial",
  "commercial",
  "commercial",
  "commercial",
  "commercial",
];
export function bodyClassFromVehicleTypeIndex(
  index: number | null | undefined
): CarBodyClass {
  if (index == null || !Number.isInteger(index) || index < 0) return "standard";
  return BODY_BY_VEHICLE_TYPE_INDEX[index] ?? "commercial";
}
const ULTRA = [
  "bentley",
  "rolls-royce",
  "rolls royce",
  "ferrari",
  "lamborghini",
  "maserati",
  "aston martin",
  "mclaren",
  "bugatti",
  "lotus",
  "maybach",
  "بنتلي",
  "رولز",
  "فيراري",
  "لامبورغيني",
  "لامبورجيني",
  "مازيراتي",
  "استون مارتن",
  "أستون مارتن",
  "ماكلارين",
];
const PREMIUM = [
  "mercedes",
  "bmw",
  "audi",
  "lexus",
  "land rover",
  "range rover",
  "porsche",
  "infiniti",
  "cadillac",
  "jaguar",
  "genesis",
  "lincoln",
  "tesla",
  "alfa romeo",
  "acura",
  "مرسيدس",
  "بي ام دبليو",
  "بي إم دبليو",
  "اودي",
  "أودي",
  "لكزس",
  "لاند روفر",
  "رنج روفر",
  "بورش",
  "انفينيتي",
  "إنفينيتي",
  "كاديلاك",
  "جاكوار",
  "جاغوار",
  "جينيسس",
  "لينكولن",
  "تسلا",
];
const MID = [
  "volkswagen",
  "skoda",
  "subaru",
  "jeep",
  "volvo",
  "mini",
  "dodge",
  "gmc",
  "chrysler",
  "peugeot",
  "renault",
  "citroen",
  "opel",
  "ssangyong",
  "isuzu",
  "seat",
  "fiat",
  "فولكس",
  "سكودا",
  "سوبارو",
  "جيب",
  "فولفو",
  "ميني",
  "دودج",
  "جي ام سي",
  "كرايسلر",
  "بيجو",
  "رينو",
  "ايسوزو",
  "إيسوزو",
  "فيات",
];

export function makeTier(make: string | null | undefined): CarMakeTier {
  const name = String(make ?? "")
    .trim()
    .toLowerCase();
  if (!name) return "economy";
  if (ULTRA.some(item => name.includes(item))) return "ultra";
  if (PREMIUM.some(item => name.includes(item))) return "premium";
  if (MID.some(item => name === item || name.includes(item))) return "mid";
  return "economy";
}

export type CarPriceInput = {
  make?: string | null;
  /** Model name (English or Arabic); used to find the measured model rate. */
  model?: string | null;
  modelYear: number | null;
  cylinders: number | null;
  seats: number | null;
  body?: CarBodyClass;
  /** Position in the vehicle-type dropdown (pickups price differently). */
  vehicleTypeIndex?: number | null;
  /** User-entered insured value; when absent a market-value estimate is used. */
  carValue?: number | null;
  currentYear?: number;
};
const roundTo = (value: number, step: number) =>
  Math.round(value / step) * step;
export function carAge(
  modelYear: number | null,
  currentYear = new Date().getFullYear()
): number {
  if (modelYear == null || !Number.isFinite(modelYear)) return 3;
  return Math.max(0, currentYear - Math.trunc(modelYear));
}
function cylinderRow(cylinders: number | null): 0 | 1 | 2 | 3 {
  const count = cylinders ?? 4;
  if (count <= 4) return 0;
  if (count <= 6) return 1;
  if (count <= 8) return 2;
  return 3;
}
/** Share of a crossover / SUV premium relative to the same car as a sedan (measured). */
const SUV_RATE_FACTOR = 0.86;
type MeasuredModel = {
  match: RegExp;
  /** Market value of the current model year (vehicle-props "medium"). */
  value: number;
  /** Measured comprehensive share of value with no excess. */
  rate: number;
  /** The measurement used a crossover / SUV / pickup type. */
  suv: boolean;
};
/** Real qic.online measurements, 2026-11-28 (model year 2026, no excess, 4/6/8 cyl as listed). */
const MEASURED_MODELS: MeasuredModel[] = [
  { match: /sunny|صني/, value: 62800, rate: 3128 / 62800, suv: false },
  { match: /corolla|كورولا/, value: 85900, rate: 2114 / 85900, suv: false },
  { match: /camry|كامري/, value: 138300, rate: 2691 / 138300, suv: false },
  { match: /yaris|يارس/, value: 157500, rate: 4640 / 157500, suv: false },
  {
    match: /accord|اكورد|أكورد/,
    value: 180600,
    rate: 4188 / 180600,
    suv: false,
  },
  { match: /accent|اكسنت|أكسنت/, value: 82700, rate: 2700 / 82700, suv: false },
  { match: /tucson|توسان/, value: 117600, rate: 2550 / 117600, suv: true },
  {
    match: /hilux|هايلكس|هيلوكس/,
    value: 121200,
    rate: 2695 / 121200,
    suv: true,
  },
  { match: /pajero|باجيرو/, value: 119700, rate: 2496 / 119700, suv: true },
  {
    match: /land\s?cruiser|لاند\s?كروزر/,
    value: 250300,
    rate: 4909 / 250300,
    suv: true,
  },
  { match: /patrol|باترول/, value: 217600, rate: 3742 / 217600, suv: true },
  { match: /tahoe|تاهو/, value: 288000, rate: 4320 / 288000, suv: true },
  {
    match: /\bx5\b|اكس\s?5|إكس\s?5/,
    value: 517200,
    rate: 10082 / 517200,
    suv: true,
  },
];
/** Median of the measured sedan-equivalent rates, used for models that were not measured. */
const DEFAULT_COMPREHENSIVE_RATE = 0.024;
function measuredModel(input: CarPriceInput): MeasuredModel | null {
  const text = `${input.make ?? ""} ${input.model ?? ""}`.toLowerCase();
  if (!input.model || !text.trim()) return null;
  return MEASURED_MODELS.find(item => item.match.test(text)) ?? null;
}
const NEW_PRICE_BY_ROW = [85000, 150000, 260000, 420000];
const BODY_PRICE_FACTOR: Record<CarBodyClass, number> = {
  standard: 1,
  suv: 1.4,
  sport: 2,
  commercial: 1.1,
};
const TIER_PRICE_FACTOR: Record<CarMakeTier, number> = {
  economy: 1,
  mid: 1.3,
  premium: 2.4,
  ultra: 5,
};
/**
 * Market value of the car (what the source returns as vehicle-props "medium"): the
 * measured value of the model when known, otherwise a segment price (engine size, body,
 * make tier), then 17% depreciation a year from the second year on.
 */
export function estimateCarValue(input: CarPriceInput): number {
  const age = carAge(input.modelYear, input.currentYear);
  const row = cylinderRow(input.cylinders);
  const body = input.body ?? "standard";
  const retention = age <= 1 ? 1 : Math.max(0.07, Math.pow(0.83, age));
  const measured = measuredModel(input);
  const newValue =
    measured?.value ??
    NEW_PRICE_BY_ROW[row] *
      BODY_PRICE_FACTOR[body] *
      TIER_PRICE_FACTOR[makeTier(input.make)];
  return Math.max(3000, roundTo(newValue * retention, 100));
}
export type CarValueBounds = { min: number; medium: number; max: number };
/** The source allows 80% to 120% of the market value. */
export function carValueBounds(estimate: number): CarValueBounds {
  const medium = Math.max(3000, roundTo(estimate, 100));
  return {
    min: Math.max(3000, roundTo(medium * 0.8, 100)),
    medium,
    max: roundTo(medium * 1.2, 100),
  };
}
export function clampCarValue(value: number, bounds: CarValueBounds): number {
  return Math.min(bounds.max, Math.max(bounds.min, Math.round(value)));
}
/** Measured base TPL by engine size: sedan / hatchback, then crossover / SUV / coupe / sport. */
const TPL_SEDAN = [400, 600, 800, 1200];
const TPL_SUV = [500, 600, 800, 1200];
/** Pickups: measured on 4 cylinders (750 up to 1 t, 850 over 1 t); larger engines add the step. */
const TPL_PICKUP_LIGHT = [750, 850, 1000, 1300];
const TPL_PICKUP_HEAVY = [850, 950, 1100, 1400];
export function tplAnnual(input: CarPriceInput): number {
  const body = input.body ?? "standard";
  const row = cylinderRow(input.cylinders);
  const type = input.vehicleTypeIndex;
  let price: number;
  if (type === 3) price = TPL_PICKUP_LIGHT[row];
  else if (type === 4) price = TPL_PICKUP_HEAVY[row];
  else if (body === "commercial") price = TPL_SUV[row] * 1.25;
  else if (body === "standard") price = TPL_SEDAN[row];
  else price = TPL_SUV[row];
  const seats = input.seats ?? 5;
  if (seats >= 10) price *= 1.15;
  return Math.max(TPL_MINIMUM, Math.round(price));
}
export function tplPlusAnnual(input: CarPriceInput): number {
  return tplAnnual(input) + TPL_PLUS_EXTRA;
}
/** Comprehensive share of the value with no excess, as measured (sedan equivalent). */
function comprehensiveRate(input: CarPriceInput): number {
  const measured = measuredModel(input);
  const suvType = (input.body ?? "standard") === "suv";
  const sedanRate = measured
    ? measured.rate / (measured.suv ? SUV_RATE_FACTOR : 1)
    : DEFAULT_COMPREHENSIVE_RATE;
  return sedanRate * (suvType ? SUV_RATE_FACTOR : 1);
}
/** Higher excess, lower premium (measured: 500 is about -7.5%, 1,500 about -15%). */
export const DEDUCTIBLE_TIERS: ReadonlyArray<{
  deductible: number;
  factor: number;
}> = [
  { deductible: 0, factor: 1 },
  { deductible: 500, factor: 0.925 },
  { deductible: 1500, factor: 0.85 },
];
export type CarInstallments = {
  today: number;
  monthly: number;
  payments: number;
  total: number;
};

/** 12 equal monthly payments; the first one ("today") absorbs the rounding remainder. */
export function splitInstallments(annual: number): CarInstallments {
  const total = Math.max(0, Math.round(annual));
  const monthly = Math.floor(total / 12);
  return { today: total - monthly * 11, monthly, payments: 11, total };
}

export type CarComprehensiveTariff = {
  id: string;
  deductible: number;
  annual: number;
  installments: CarInstallments;
};

export type CarPlanQuote = {
  provenance: typeof CAR_MARKET_PRICE_PROVENANCE;
  age: number;
  carValue: number;
  carValueEstimated: boolean;
  bounds: CarValueBounds;
  tpl: { annual: number; coins: number };
  tplPlus: {
    annual: number;
    coins: number;
    ownDamageLimit: number;
    deductible: number;
  };
  comprehensive: {
    tariffs: CarComprehensiveTariff[];
    cheapest: CarComprehensiveTariff;
    coins: number;
    ownDamageLimit: number;
    available: boolean;
  };
};

export function comprehensiveTariffs(
  input: CarPriceInput,
  carValue: number
): CarComprehensiveTariff[] {
  const age = carAge(input.modelYear, input.currentYear);
  const base = carValue * comprehensiveRate(input) * ageRateFactor(age);
  // 8+ cylinder cars were quoted with a single (no excess) tariff.
  const tiers = (
    (input.cylinders ?? 4) >= 8
      ? DEDUCTIBLE_TIERS.slice(0, 1)
      : DEDUCTIBLE_TIERS
  ).filter(
    tier =>
      tier.deductible === 0 || tier.deductible <= Math.max(500, carValue * 0.15)
  );
  const byPrice = new Map<number, CarComprehensiveTariff>();
  tiers.forEach(tier => {
    const annual = Math.max(
      COMPREHENSIVE_MINIMUM,
      Math.round(base * tier.factor)
    );
    // Equal price (the minimum): keep the lower excess, it is strictly better for the customer.
    if (!byPrice.has(annual))
      byPrice.set(annual, {
        id: `deductible-${tier.deductible}`,
        deductible: tier.deductible,
        annual,
        installments: splitInstallments(annual),
      });
  });
  return Array.from(byPrice.values()).sort((a, b) => a.annual - b.annual);
}
export function quoteCarPlans(input: CarPriceInput): CarPlanQuote {
  const age = carAge(input.modelYear, input.currentYear);
  const estimate = estimateCarValue(input);
  const bounds = carValueBounds(estimate);
  const provided =
    input.carValue != null && Number.isFinite(input.carValue)
      ? clampCarValue(input.carValue, bounds)
      : null;
  const carValue = provided ?? bounds.medium;
  const tariffs = comprehensiveTariffs(input, carValue);
  return {
    provenance: CAR_MARKET_PRICE_PROVENANCE,
    age,
    carValue,
    carValueEstimated: provided == null,
    bounds,
    tpl: { annual: tplAnnual(input), coins: COINS.tpl },
    tplPlus: {
      annual: tplPlusAnnual(input),
      coins: COINS.tplPlus,
      ownDamageLimit: Math.min(TPL_PLUS_OWN_DAMAGE_LIMIT, carValue),
      deductible: TPL_PLUS_DEDUCTIBLE,
    },
    comprehensive: {
      tariffs,
      cheapest: tariffs[0],
      coins: COINS.comprehensive,
      ownDamageLimit: carValue,
      available: true,
    },
  };
}

export function formatQar(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}
