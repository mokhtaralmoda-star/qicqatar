import type { ProductControlContext as FullContext } from "./types";
import { HOME_COVERAGE_ICON_PATHS } from "./home-coverage-icons";
import {
  HOME_ABOUT_PROPERTY_ROUTE,
  HOME_OWNER_PROPERTY_ROUTE,
  HOME_PROPERTY_ROOT_SELECTOR,
  HOME_TENANT_COVERAGE_ROUTE,
  HOME_TENANT_QUOTE_ROUTE,
  formatHomePolicyDate,
  homePropertyStoreSnapshot,
  homeValidUntil,
} from "./home-property";

type ProductControlContext = Omit<FullContext, "productId">;
type Locale = "ar" | "en";
type Cleanup = () => void;

/**
 * Local controls for the captured QIC tenant "Your coverage" step
 * (`/{locale}/home-insurance/coverage`).
 *
 * Mirrors the source YourCoverage view: liability tabs, coverage cards,
 * add-on carousels, the injury / domestic-staff / belongings popups, the
 * sidebar totals (source pricing `cE`) and the add-on toast. Every value
 * lives in module RAM only: nothing is stored, no URL is changed and no
 * request is sent.
 */

export const HOME_COVERAGE_ROUTE = HOME_TENANT_COVERAGE_ROUTE;
export type HomeCoverageType = "basic" | "premium" | "premium_plus";
export const HOME_COVERAGE_TYPES: HomeCoverageType[] = [
  "basic",
  "premium",
  "premium_plus",
];
/** Fallback contents value of the captured page (only if RAM is empty). */
const CAPTURED_COST = "434,343";

/* ------------------------------------------------------------------ */
/* Source pricing tables (`F_`, `v4`, `Mu`, `Nu`, `Lu`, `Fu`)          */
/* ------------------------------------------------------------------ */

const BASE_TABLE: Array<{
  sumInsured: number;
  premium: Record<HomeCoverageType, number>;
}> = [
  { sumInsured: 5e4, premium: { basic: 400, premium: 500, premium_plus: 600 } },
  { sumInsured: 1e5, premium: { basic: 500, premium: 580, premium_plus: 700 } },
  {
    sumInsured: 15e4,
    premium: { basic: 630, premium: 675, premium_plus: 750 },
  },
  {
    sumInsured: 25e4,
    premium: { basic: 1e3, premium: 1050, premium_plus: 1125 },
  },
  {
    sumInsured: 35e4,
    premium: { basic: 1050, premium: 1225, premium_plus: 1575 },
  },
  {
    sumInsured: 4e5,
    premium: { basic: 1400, premium: 1600, premium_plus: 1800 },
  },
  {
    sumInsured: 5e5,
    premium: { basic: 2e3, premium: 2100, premium_plus: 2500 },
  },
];
const ITEMS_BANDS = [
  { min: 1, max: 1e4, premium: 300 },
  { min: 10001, max: 25e3, premium: 400 },
  { min: 25001, max: 5e4, premium: 500 },
  { min: 50001, max: 75e3, premium: 700 },
  { min: 75001, max: 1e5, premium: 1200 },
  { min: 100001, max: 15e4, premium: 1500 },
];
type Level = { coverageLimit: number; premium: number };
export const HOME_POLICYHOLDER_LEVELS: Level[] = [
  { coverageLimit: 25e3, premium: 0 },
  { coverageLimit: 5e4, premium: 100 },
  { coverageLimit: 1e5, premium: 150 },
];
export const HOME_SPOUSE_LEVELS: Level[] = [
  { coverageLimit: 25e3, premium: 50 },
  { coverageLimit: 5e4, premium: 100 },
  { coverageLimit: 1e5, premium: 150 },
];
export const HOME_CHILD_LEVELS: Level[] = HOME_SPOUSE_LEVELS;
export const HOME_DOMESTIC_LEVELS: Level[] = [
  { coverageLimit: 5e4, premium: 200 },
  { coverageLimit: 1e5, premium: 250 },
];
const TENANT_OVERLIMIT = 5e5;
const ACCIDENTAL_RATE = 0.1;
const ACCIDENTAL_PREMIUM_RATE = 0.02;
const ITEMS_RATE = 0.35;
const ITEMS_VISIBLE_MAX = 428e3;
const CYBER_PRICE = 100;
const CYBER_COVERAGE = 5e3;
const PV_RATE = 0.00225;
const PV_MIN = 500;
const SELF_DEFAULT = 25e3;
const MAX_CHILDREN = 30;
const MAX_WORKERS = 30;
export const HOME_ACCIDENTAL_CODE = "04047";
export const HOME_ITEMS_CODE = "0";
const GUESTS_LIMIT: Record<HomeCoverageType, number> = {
  basic: 2500,
  premium: 3000,
  premium_plus: 3500,
};

/* ------------------------------------------------------------------ */
/* RAM state                                                           */
/* ------------------------------------------------------------------ */

export type HomeBelongingCode =
  | typeof HOME_ACCIDENTAL_CODE
  | typeof HOME_ITEMS_CODE;
export type HomeBelongingItem = {
  id: number;
  code: HomeBelongingCode;
  type: string;
  description: string;
  value: number;
};
export type HomeWorker = {
  firstName: string;
  familyName: string;
  dob: Date;
  qid: string;
  contractExpiry: Date;
};
export type HomeCoverageState = {
  coverageType: HomeCoverageType;
  withPabSelf: boolean;
  pabSelfLimit: number | null;
  withSpouse: boolean;
  spouseLimit: number | null;
  withChildren: boolean;
  childrenLimit: number | null;
  countChildren: number;
  withDomestic: boolean;
  domesticLimit: number | null;
  countWorkers: number;
  workers: HomeWorker[];
  withAccidental: boolean;
  withItems: boolean;
  withCyber: boolean;
  withPoliticalViolence: boolean;
  items: HomeBelongingItem[];
};

export function createHomeCoverageState(): HomeCoverageState {
  return {
    coverageType: "premium_plus",
    withPabSelf: false,
    pabSelfLimit: null,
    withSpouse: false,
    spouseLimit: null,
    withChildren: false,
    childrenLimit: null,
    countChildren: 1,
    withDomestic: false,
    domesticLimit: null,
    countWorkers: 1,
    workers: [],
    withAccidental: false,
    withItems: false,
    withCyber: false,
    withPoliticalViolence: false,
    items: [],
  };
}

const state: HomeCoverageState = createHomeCoverageState();
let nextItemId = 1;

/** Test/reset hook for the RAM-only coverage state. */
export function resetHomeCoverageState(): void {
  Object.assign(state, createHomeCoverageState());
  nextItemId = 1;
}
export function homeCoverageStateSnapshot(): Readonly<HomeCoverageState> {
  return { ...state, workers: [...state.workers], items: [...state.items] };
}

/* Source store setters. */
function setPabSelfCoverageLimit(limit: number): void {
  const withSelf = limit !== SELF_DEFAULT;
  state.withPabSelf = withSelf;
  state.pabSelfLimit = withSelf ? limit : null;
}
function setPabSpouse(limit: number, enabled: boolean): void {
  state.withSpouse = enabled;
  state.spouseLimit = enabled ? limit : null;
}
function setPabChildren(limit: number, count: number, enabled: boolean): void {
  state.withChildren = enabled;
  state.childrenLimit = enabled ? limit : null;
  state.countChildren = enabled ? count : 1;
}
function setPabDomesticStaff(
  limit: number,
  count: number,
  enabled: boolean
): void {
  state.withDomestic = enabled;
  state.domesticLimit = enabled ? limit : null;
  state.countWorkers = enabled ? count : 1;
}
function resolvedPabSelfLimit(s: HomeCoverageState): number {
  return s.withPabSelf ? (s.pabSelfLimit ?? SELF_DEFAULT) : SELF_DEFAULT;
}

/* ------------------------------------------------------------------ */
/* Pricing (source `cE`)                                               */
/* ------------------------------------------------------------------ */

export function homeBasePremium(cost: number, type: HomeCoverageType): number {
  if (!Number.isFinite(cost) || cost <= 0) return 0;
  const exact = BASE_TABLE.find(row => row.sumInsured === cost);
  if (exact) return exact.premium[type];
  const next = BASE_TABLE.find(row => row.sumInsured > cost);
  return (next ?? BASE_TABLE[BASE_TABLE.length - 1]).premium[type];
}
export function homeItemsBandPrice(sum: number): number {
  return (
    (ITEMS_BANDS.find(band => band.min <= sum && sum <= band.max) ??
      ITEMS_BANDS[ITEMS_BANDS.length - 1]).premium
  );
}
function levelPrice(levels: Level[], limit: number | null): number {
  return levels.find(level => level.coverageLimit === limit)?.premium ?? 0;
}

export type HomeAddonPricing = {
  fromPrice: number;
  addedPrice: number;
  coverageSum: number;
  visible: boolean;
};
export type HomeCoveragePricing = {
  basePremium: number;
  accidentalDamage: HomeAddonPricing;
  itemsYouCarry: HomeAddonPricing;
  cyberSecurity: HomeAddonPricing;
  politicalViolence: HomeAddonPricing;
  policyholderInjury: HomeAddonPricing;
  spouseInjury: HomeAddonPricing;
  childInjury: HomeAddonPricing;
  domesticStaffInjury: HomeAddonPricing;
  addonsTotal: number;
  total: number;
};

export function homeCoveragePricing(
  cost: number,
  s: HomeCoverageState
): HomeCoveragePricing {
  const type = s.coverageType;
  const basePremium = homeBasePremium(cost, type);
  const accidentalSum = cost * ACCIDENTAL_RATE;
  const accidentalPrice = Math.round(accidentalSum * ACCIDENTAL_PREMIUM_RATE);
  const accidentalDamage = {
    fromPrice: accidentalPrice,
    addedPrice: s.withAccidental ? accidentalPrice : 0,
    coverageSum: accidentalSum,
    visible: true,
  };
  const itemsSum = cost * ITEMS_RATE;
  const itemsVisible = cost <= ITEMS_VISIBLE_MAX;
  const itemsPrice = homeItemsBandPrice(itemsSum);
  const itemsYouCarry = {
    fromPrice: itemsPrice,
    addedPrice: s.withItems && itemsVisible ? itemsPrice : 0,
    coverageSum: itemsSum,
    visible: itemsVisible,
  };
  const cyberSecurity = {
    fromPrice: CYBER_PRICE,
    addedPrice: s.withCyber ? CYBER_PRICE : 0,
    coverageSum: CYBER_COVERAGE,
    visible: true,
  };
  const pvPrice = Math.round(Math.max(cost * PV_RATE, PV_MIN));
  const politicalViolence = {
    fromPrice: pvPrice,
    addedPrice: s.withPoliticalViolence ? pvPrice : 0,
    coverageSum: cost,
    visible: true,
  };
  const selfVisible = type !== "basic";
  const policyholderInjury = {
    fromPrice: HOME_POLICYHOLDER_LEVELS[0].premium,
    addedPrice:
      s.withPabSelf && selfVisible
        ? levelPrice(HOME_POLICYHOLDER_LEVELS, s.pabSelfLimit)
        : 0,
    coverageSum: s.pabSelfLimit ?? HOME_POLICYHOLDER_LEVELS[0].coverageLimit,
    visible: selfVisible,
  };
  const spouseInjury = {
    fromPrice: HOME_SPOUSE_LEVELS[0].premium,
    addedPrice: s.withSpouse
      ? levelPrice(HOME_SPOUSE_LEVELS, s.spouseLimit)
      : 0,
    coverageSum: s.spouseLimit ?? HOME_SPOUSE_LEVELS[0].coverageLimit,
    visible: true,
  };
  const childInjury = {
    fromPrice: HOME_CHILD_LEVELS[0].premium,
    addedPrice: s.withChildren
      ? levelPrice(HOME_CHILD_LEVELS, s.childrenLimit) * (s.countChildren ?? 1)
      : 0,
    coverageSum: s.childrenLimit ?? HOME_CHILD_LEVELS[0].coverageLimit,
    visible: true,
  };
  const domesticStaffInjury = {
    fromPrice: HOME_DOMESTIC_LEVELS[0].premium,
    addedPrice: s.withDomestic
      ? levelPrice(HOME_DOMESTIC_LEVELS, s.domesticLimit) *
        (s.countWorkers ?? 1)
      : 0,
    coverageSum: s.domesticLimit ?? HOME_DOMESTIC_LEVELS[0].coverageLimit,
    visible: true,
  };
  const addonsTotal =
    cyberSecurity.addedPrice +
    politicalViolence.addedPrice +
    accidentalDamage.addedPrice +
    itemsYouCarry.addedPrice +
    policyholderInjury.addedPrice +
    spouseInjury.addedPrice +
    childInjury.addedPrice +
    domesticStaffInjury.addedPrice;
  return {
    basePremium,
    accidentalDamage,
    itemsYouCarry,
    cyberSecurity,
    politicalViolence,
    policyholderInjury,
    spouseInjury,
    childInjury,
    domesticStaffInjury,
    addonsTotal,
    total: basePremium + addonsTotal,
  };
}

/** Source `Yt`: rounded with thousands commas. */
export function formatHomeAmount(value: number): string {
  return String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
function costNumber(value: string): number {
  return Number(value.replace(/\D/g, "") || 0);
}

/* ------------------------------------------------------------------ */
/* Texts                                                               */
/* ------------------------------------------------------------------ */

const AR_CURRENCY = "ر.ق\u200E";

const TEXT = {
  ar: {
    currency: AR_CURRENCY,
    coverageBadge: (sum: string) => `التغطية: ${sum} ر.ق`,
    priceFrom: (price: number) => `بدءاً من ${price} ر.ق`,
    priceAdd: (price: number) => `+ ${price} ر.ق`,
    select: "اختيار",
    edit: "تعديل",
    remove: "إزالة",
    oneChild: "طفل واحد",
    children: (n: number) => `${n} أطفال`,
    oneWorker: "عامل واحد",
    workers: (n: number) => `${n} عمال`,
    oneItem: "تمت إضافة 1 غرض",
    items: (n: number) => `تم إضافة ${n} أغراض`,
    toastAdded: "تم تحديد الإضافة",
    toastUpdated: "تم تحديث الإضافات",
    selectAmount: "اختر مبلغ التغطية",
    save: "حفظ",
    removeAddon: "إزالة الإضافة",
    included: "مشمول",
    numberOfChildren: "عدد الأطفال",
    back: "عودة",
    next: "متابعة",
    policyholderTitle: "إصابة حامل الوثيقة",
    policyholderDesc: "دفعة لمرة واحدة في حالة الإصابة أو فقدان الحياة",
    spouseTitle: "إصابات الزوج/الزوجة",
    spouseDesc:
      "دفعة لمرة واحدة لدعمك في حالة إصابة الزوج/الزوجة أو فقدان الحياة",
    childTitle: "إصابات طفل",
    childDesc: "دفعة لمرة واحدة لدعمك في حالة إصابة طفل أو فقدان الحياة",
    accidentalTitle: "الأضرار العرضية",
    accidentalDesc:
      "يحمي ممتلكاتك الثمينة من الحوادث اليومية، لكن من الأحداث الخارجية",
    itemsTitle: "أغراض السفر",
    itemsDesc: "يغطي الأغراض التي تحملها معك في قطر وخارجها",
    ownerCardTitle: "معلومات عن العقار",
    ownerCardDesc: "كم تقدر قيمة المبنى فقط؟ بدون حساب محتويات المنزل",
    buildingBadge: (label: string) => `قيمة المبنى: ${label}`,
    buildingLabels: [
      "1 – 75,000 ر.ق",
      "75,001 – 150,000 ر.ق",
      "150,001 – 250,000 ر.ق",
      "250,001 – 350,000 ر.ق",
      "350,001 – 500,000 ر.ق",
      "أكثر من 500,000 ر.ق",
    ],
    domesticTitle: "إصابة عاملي المنازل",
    domesticDesc:
      "دفعة لمرة واحدة في حالة تعرض العامل لإصابة خطيرة أو فقدان حياته. التغطية لكل شخص هي",
    domesticAmount: (amount: string) => `${amount} ر.ق`,
    domesticEmpty: "يمكنك تأمين ما يصل إلى 30 شخصاً",
    addWorker: "اضافة عامل",
    maxWorkers: "الحد الأقصى لعدد العمال هو 30",
    removeWorker: (name: string) => `إزالة ${name}؟`,
    cancel: "إلغاء",
    perPerson: (price: number) => `+${price} ر.ق لكل شخص`,
    addWorkerTitle: "اضافة عامل",
    editWorkerTitle: "تعديل معلومات العامل",
    firstName: "الاسم الأول",
    familyName: "اسم العائلة",
    dob: "تاريخ الميلاد",
    qid: "رقم البطاقة القطرية",
    contractExpiry: "تاريخ انتهاء العقد",
    add: "إضافة",
    fill: "املأ الخانة",
    qid11: "يجب أن يتكون من 11 رقم",
    qid23: "يجب أن يبدأ بالرقم 2 أو 3",
    itemsInfo: (limit: string) =>
      `يمكنك تأمين أغراضك بمبلغ يصل إلى ${limit} ر.ق`,
    addItem: "إضافة غرض",
    // Source string uses {amount} while the view passes {limit}: renders empty.
    maxValue: (_limit: string) => "الحد الأقصى هو  ر.ق",
    itemSubtitle: (category: string, amount: string) =>
      `${category} • ${amount} ر.ق`,
    remainValue: (limit: string) =>
      `يمكنك إضافة أغراض تصل قيمتها إلى ${limit} ر.ق أكثر`,
    addItemTitle: "إضافة عنصر",
    editItemTitle: "تعديل العنصر",
    type: "النوع",
    description: "الرقم المسلسل أو الوصف",
    value: "القيمة، ر.ق",
    descriptionTooltip:
      "إذا لم يكن للعنصر رقم مسلسل، أضف وصفاً (مثل: ساعة رولكس)",
    limitTitle: "لقد وصلت إلى الحد الأقصى",
    limitDesc: (limit: string) =>
      `لا يمكن أن تتجاوز القيمة الإجمالية للعناصر المحددة ${limit} ر.ق. يرجى تقليل القيمة أو اختيار عدد أقل من العناصر`,
    removeItemConfirm: "هل ترغب في حذف هذا العنصر؟",
    deleteItem: "حذف",
    itemTypes: ["ممتلكات فاخرة", "أجهزة المطبخ", "أثاث", "إلكترونيات", "أخرى"],
    cyberTooltip:
      "الزيادة 100 دولار أمريكي. لا تتم تغطية المطالبات التي تقل قيمتها عن 100 دولار أمريكي. بالنسبة للمطالبات الأكبر، يتم خصم 100 دولار أمريكي من إجمالي المبلغ",
    continueNotice:
      "معاينة محلية: في الأصل تنتقل «متابعة» إلى خطوة «عرض السعر» لإصدار الوثيقة. هنا لم يُرسل أي شيء ولم تُحفظ أي بيانات.",
  },
  en: {
    currency: "QAR",
    coverageBadge: (sum: string) => `Coverage: QAR ${sum}`,
    priceFrom: (price: number) => `From QAR ${price}`,
    priceAdd: (price: number) => `+ QAR ${price}`,
    select: "Select",
    edit: "Edit",
    remove: "Remove",
    oneChild: "1 child",
    children: (n: number) => `${n} children`,
    oneWorker: "1 worker",
    workers: (n: number) => `${n} workers`,
    oneItem: "1 item added",
    items: (n: number) => `${n} items added`,
    toastAdded: "Add-on selected",
    toastUpdated: "Add-on updated",
    selectAmount: "Select coverage amount",
    save: "Save",
    removeAddon: "Remove add-on",
    included: "Included",
    numberOfChildren: "Number of children",
    back: "Back",
    next: "Continue",
    policyholderTitle: "Policyholder injury",
    policyholderDesc: "A one-time payment in case of an injury or loss of life",
    spouseTitle: "Spouse injury",
    spouseDesc:
      "A one-time payment to support you in case of a spouse’s injury or loss of life",
    childTitle: "Child injury",
    childDesc:
      "A one-time payment to support you in case of a child’s injury or loss of life",
    accidentalTitle: "Accidental damage",
    accidentalDesc:
      "Protects your valuable belongings from everyday accidents, not external events",
    itemsTitle: "Items you carry",
    itemsDesc: "Covers items you take with you in Qatar and abroad",
    ownerCardTitle: "About property",
    ownerCardDesc: "What's your building's value in QAR? Without home contents",
    buildingBadge: (label: string) => `Building value: ${label}`,
    buildingLabels: [
      "QAR 1–75,000",
      "QAR 75,001–150,000",
      "QAR 150,001–250,000",
      "QAR 250,001–350,000",
      "QAR 350,001–500,000",
      "above QAR 500,000",
    ],
    domesticTitle: "Domestic staff injury",
    domesticDesc:
      "A one-time payment in case of a worker’s injury or loss of life. Coverage per person is ",
    domesticAmount: (amount: string) => `QAR ${amount}`,
    domesticEmpty: "You can insure up to 30\u00A0people",
    addWorker: "Add worker",
    maxWorkers: "The maximum number of workers is 30",
    removeWorker: (name: string) => `Remove ${name}?`,
    cancel: "Cancel",
    perPerson: (price: number) => `+ QAR ${price} per person`,
    addWorkerTitle: "Add worker",
    editWorkerTitle: "Edit worker’s details",
    firstName: "First name",
    familyName: "Family name",
    dob: "Date of birth",
    qid: "QID number",
    contractExpiry: "Contract expiry date",
    add: "Add",
    fill: "Fill in the field",
    qid11: "It has to consist of 11 digits",
    qid23: "It has to start with 2 or 3",
    itemsInfo: (limit: string) =>
      `You can insure your items for up to QAR ${limit}`,
    addItem: "Add item",
    maxValue: (limit: string) => `The maximum value is QAR\u00A0${limit}`,
    itemSubtitle: (category: string, amount: string) =>
      `${category} • QAR ${amount}`,
    remainValue: (limit: string) =>
      `You can add items up to QAR\u00A0${limit}\u00A0more`,
    addItemTitle: "Add item",
    editItemTitle: "Edit item",
    type: "Type",
    description: "Serial number or description",
    value: "Value, QAR",
    descriptionTooltip:
      "If an item doesn’t have a serial number, \u2028add a description (e.g., Rolex watch)",
    limitTitle: "You've reached the limit",
    limitDesc: (limit: string) =>
      `The total value of selected items can’t exceed QAR ${limit}. Try lowering their value or picking fewer items`,
    removeItemConfirm: "Remove the item?",
    deleteItem: "Remove",
    itemTypes: [
      "Fancy items",
      "Kitchen appliances",
      "Furniture",
      "Electronics",
      "Others",
    ],
    cyberTooltip:
      "Excess: USD 100. Claims under USD 100 aren't covered. For larger claims, USD 100 comes off the total",
    continueNotice:
      "Local preview: on the source, Continue opens the “Your quote” step to issue the policy. Nothing was sent and no data was stored.",
  },
};
type Texts = (typeof TEXT)["ar"];
function texts(locale: Locale): Texts {
  return TEXT[locale] as Texts;
}
export const HOME_ITEM_TYPE_CODES = ["4001", "4002", "4003", "4004", "4005"];

/* ------------------------------------------------------------------ */
/* Markup builders (exported for tests)                                */
/* ------------------------------------------------------------------ */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function homeCoverageIcon(
  name: string,
  size: number,
  color: string,
  options: { scope?: string; cls?: string } = {}
): string {
  const paths = (HOME_COVERAGE_ICON_PATHS[name] ?? "").split("{C}").join(color);
  const scope = options.scope ? ` ${options.scope}=""` : "";
  const cls = options.cls ? ` class="${options.cls}"` : "";
  return `<svg${scope} aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"${cls} style="display: inline-block; min-width: ${size}px; min-height: ${size}px;" viewBox="0 0 24 24" fill="none">\n    ${paths}\n  </svg>`;
}

const S = {
  modal: "data-v-1c6a711f",
  addonModal: "data-v-4188f660",
  injury: "data-v-27b73ed0",
  option: "data-v-e960df34",
  badge: "data-v-56f2170a",
  button: "data-v-3b2692f3",
  domestic: "data-v-96511f9a",
  back: "data-v-33634df2",
  worker: "data-v-370a721a",
  belongings: "data-v-966ad97a",
  form: "data-v-ecf38369",
  input: "data-v-567f602b",
  errors: "data-v-46e12a33",
  calendar: "data-v-811abe13",
  tooltipCmp: "data-v-e8107d45",
  tooltip: "data-v-55dcefd8",
  card: "data-v-187d4006",
  coverage: "data-v-fe80968d",
  coverageCard: "data-v-f3569be1",
  carousel: "data-v-99ef7e5d",
} as const;

function ot(
  scope: string,
  cls: string,
  options: { column?: boolean; gap?: string },
  inner: string
): string {
  const style =
    (options.column ? "flex-direction: column; " : "") +
    (options.gap ? `gap: ${options.gap}; ` : "") +
    "display: flex;";
  return `<div ${scope}="" class="ds-wrapper${cls ? ` ${cls}` : ""}" style="${style}">${inner}</div>`;
}

type ButtonOptions = {
  parent: string;
  text: string;
  size?: "large" | "medium" | "small";
  variant?: "primary" | "secondary" | "ghost" | "outline";
  cls?: string;
  type?: string;
  dataTest?: string;
  wide?: boolean;
  disabled?: boolean;
  iconBefore?: string;
  icon?: string;
};
function button(o: ButtonOptions): string {
  const size = o.size ?? "large";
  const variant = o.variant ?? "primary";
  const font = size === "small" ? "text-small-medium" : "text-medium";
  return (
    `<button ${S.button}="" ${o.parent}="" class="ds-base-button ds-base-button--${size} ds-base-button--${variant} ${font}${o.cls ? ` ${o.cls}` : ""}"` +
    (o.type ? ` type="${o.type}"` : "") +
    (o.dataTest ? ` data-test="${o.dataTest}"` : "") +
    (o.wide ? ' style="width: 100%;"' : "") +
    (o.disabled ? ' disabled=""' : "") +
    `><!----><div ${S.button}="" class="ds-base-button__content">${o.iconBefore ?? "<!---->"}${o.icon ?? "<!---->"}<span ${S.button}="" class="ds-base-button__content-inner">${o.text}</span><!----></div></button>`
  );
}

function badge(parent: string, cls: string, text: string): string {
  return `<div ${S.badge}="" ${parent}="" class="ds-base-badge ${cls}"><!----><!----><span ${S.badge}="" class="text-small-medium ds-base-badge__text">${text}</span><!----></div>`;
}

function closeIcon(): string {
  return homeCoverageIcon("close", 24, "#858899", { scope: S.modal });
}

type ModalShell = {
  locale: Locale;
  cls: string;
  title: string;
  beforeTitle?: string;
  afterTitle?: string;
  content: string;
  footer?: string;
};
function modalShell(o: ModalShell): string {
  const rtl = o.locale === "ar" ? " ds-modal--rtl rtl" : "";
  return (
    `<div ${S.modal}="" class="ds-modal ds-modal--center${rtl} ${o.cls}"><div ${S.modal}="" class="ds-modal__backdrop"></div><div ${S.modal}="" class="ds-modal__inner"><div ${S.modal}="" class="ds-modal__root"><!---->` +
    `<div ${S.modal}="" class="ds-modal__header">${o.beforeTitle ?? ""}<div ${S.modal}="" class="ds-modal__header-title heading-4">${o.title}</div>${o.afterTitle ?? ""}<!----></div>` +
    `<div ${S.modal}="" class="ds-modal__content">${o.content}</div>` +
    (o.footer
      ? `<div ${S.modal}="" class="ds-modal__footer">${o.footer}</div>`
      : "<!---->") +
    `</div><button ${S.modal}="" class="ds-modal__close-btn">${closeIcon()}</button></div></div>`
  );
}

function addonModal(o: {
  locale: Locale;
  title: string;
  description?: string;
  withBack?: boolean;
  content: string;
  footer?: string;
}): string {
  const back = o.withBack
    ? `<button ${S.addonModal}="" type="button" class="addon-modal__back-btn">${homeCoverageIcon(
        o.locale === "ar" ? "arrow-right" : "arrow-left",
        24,
        "var(--colorIcnSrfPrimary)",
        { scope: S.addonModal }
      )}</button>`
    : "";
  return modalShell({
    locale: o.locale,
    cls: `addon-modal${o.withBack ? " addon-modal--with-back-button" : ""}`,
    title: o.title,
    beforeTitle: back,
    afterTitle: o.description
      ? `<p ${S.addonModal}="" class="addon-modal__description">${o.description}</p>`
      : "",
    content:
      o.content +
      (o.footer
        ? `<div ${S.addonModal}="" class="addon-modal__footer">${o.footer}</div>`
        : "<!---->"),
  });
}

function optionCard(o: {
  locale: Locale;
  parent: string;
  limit: number;
  selected: boolean;
  dataTest: string;
  priceText: string | null;
}): string {
  const t = texts(o.locale);
  const tail =
    o.priceText === null
      ? `<span ${S.option}="" class="option-card__included text-small-regular">${t.included}</span>`
      : badge(
          S.option,
          `ds-base-badge--${o.selected ? "brand" : "neutral"} ds-base-badge--medium ds-base-badge--filled ds-base-badge--rounded option-card__price`,
          o.priceText
        );
  return (
    `<button ${S.option}="" ${o.parent}="" type="button" class="option-card${o.selected ? " option-card--selected" : ""}" aria-pressed="${o.selected}" data-test="${o.dataTest}">` +
    ot(
      S.option,
      "option-card__amount",
      { column: true },
      `<span ${S.option}="" class="option-card__currency">${t.currency}</span><span ${S.option}="" class="option-card__value">${formatHomeAmount(o.limit)}</span>`
    ) +
    `${tail}</button>`
  );
}

export type HomeInjuryKind = "policyholder" | "spouse" | "child";

export function homeInjuryPopupHtml(
  locale: Locale,
  kind: HomeInjuryKind,
  options: { limit: number; count?: number; removable: boolean }
): string {
  const t = texts(locale);
  const levels =
    kind === "policyholder"
      ? HOME_POLICYHOLDER_LEVELS
      : kind === "spouse"
        ? HOME_SPOUSE_LEVELS
        : HOME_CHILD_LEVELS;
  const title =
    kind === "policyholder"
      ? t.policyholderTitle
      : kind === "spouse"
        ? t.spouseTitle
        : t.childTitle;
  const description =
    kind === "policyholder"
      ? t.policyholderDesc
      : kind === "spouse"
        ? t.spouseDesc
        : t.childDesc;
  const cards = levels
    .map(level =>
      optionCard({
        locale,
        parent: S.injury,
        limit: level.coverageLimit,
        selected: level.coverageLimit === options.limit,
        dataTest: `injury-popup-option-${level.coverageLimit}`,
        priceText: level.premium ? t.priceAdd(level.premium) : null,
      })
    )
    .join("");
  const count = options.count ?? 1;
  const counter =
    kind === "child"
      ? ot(
          S.injury,
          "popup-counter",
          { gap: "var(--spacing-8)" },
          `<span ${S.injury}="" class="text-medium">${t.numberOfChildren}</span><div ${S.injury}="" class="ds-base-counter">` +
            `<button class="ds-base-counter__btn"${count <= 1 ? ' disabled=""' : ""} data-test="injury-popup-counter-decrease">${homeCoverageIcon("minus", 24, "#1C1C1C")}</button>` +
            `<div class="ds-base-counter__amount heading-6">${count}</div>` +
            `<button class="ds-base-counter__btn"${count >= MAX_CHILDREN ? ' disabled=""' : ""} data-test="injury-popup-counter-increase">${homeCoverageIcon("add", 24, "#1C1C1C")}</button></div>`
        )
      : "<!---->";
  const content = ot(
    S.injury,
    "popup-content",
    { column: true },
    ot(
      S.injury,
      "",
      { column: true, gap: "var(--spacing-4)" },
      `<span ${S.injury}="" class="popup-label text-medium">${t.selectAmount}</span>` +
        ot(S.injury, "popup-options", { gap: "var(--spacing-4)" }, cards)
    ) + counter
  );
  const footer =
    `<div ${S.injury}="" class="popup-footer${options.removable ? " popup-footer--removable" : ""}">` +
    (options.removable
      ? button({
          parent: S.injury,
          size: "medium",
          variant: "ghost",
          cls: "popup-footer__remove",
          dataTest: "injury-popup-remove",
          icon: homeCoverageIcon("delete-bin", 24, "#6568F4", {
            scope: S.button,
          }),
          text: t.removeAddon,
        })
      : "<!---->") +
    button({
      parent: S.injury,
      cls: "popup-footer__save",
      dataTest: "injury-popup-save",
      text: t.save,
    }) +
    "</div>";
  return addonModal({ locale, title, description, content, footer });
}

/* Domestic staff popup ------------------------------------------------ */

export type HomeDomesticView = "list" | "amount" | "add" | "edit";

function domesticBackButton(locale: Locale): string {
  const t = texts(locale);
  return `<div ${S.back}="" ${S.domestic}="" class="back-btn">${homeCoverageIcon(
    locale === "ar" ? "arrow-right" : "arrow-left",
    24,
    "#5E597A",
    { scope: S.back }
  )}<span ${S.back}="" class="text-small-medium">${t.back}</span></div>`;
}

function workerItemHtml(
  locale: Locale,
  worker: HomeWorker,
  confirming: boolean
): string {
  const t = texts(locale);
  const name = escapeHtml(`${worker.firstName} ${worker.familyName}`);
  const inner = confirming
    ? `<div ${S.worker}="" class="worker-item__confirm" data-test="worker-item-remove-confirm"><p ${S.worker}="" class="worker-item__confirm-text">${t.removeWorker(name)}</p>` +
      ot(
        S.worker,
        "worker-item__confirm-actions",
        {},
        button({
          parent: S.worker,
          size: "small",
          dataTest: "worker-item-remove-cancel",
          text: t.cancel,
        }) +
          button({
            parent: S.worker,
            size: "small",
            variant: "outline",
            dataTest: "worker-item-remove-confirm-btn",
            text: t.remove,
          })
      ) +
      "</div>"
    : `<div ${S.worker}="" class="worker-item__info"><span ${S.worker}="" class="worker-item__title">${name}</span><span ${S.worker}="" class="worker-item__qatar-id">${escapeHtml(worker.qid)}</span></div>` +
      ot(
        S.worker,
        "worker-item__actions",
        {},
        `<button ${S.worker}="" type="button" class="worker-item__action" data-test="worker-item-edit">${homeCoverageIcon("edit", 24, "var(--colorIcnSrfTertiary)", { scope: S.worker })}</button>` +
          `<button ${S.worker}="" type="button" class="worker-item__action" data-test="worker-item-remove">${homeCoverageIcon("delete-bin", 24, "var(--colorIcnSrfTertiary)", { scope: S.worker })}</button>`
      );
  return `<div ${S.worker}="" ${S.domestic}="" class="worker-item">${inner}</div>`;
}

export function homeDomesticListHtml(
  locale: Locale,
  options: { limit: number; workers: HomeWorker[]; confirmIndex?: number }
): string {
  const t = texts(locale);
  const workers = options.workers;
  const after = `<p ${S.domestic}="" class="domestic-staff__description">${t.domesticDesc} <button ${S.domestic}="" type="button" class="domestic-staff__amount" data-test="domestic-staff-amount">${t.domesticAmount(formatHomeAmount(options.limit))} ${homeCoverageIcon("edit", 14, "var(--colorTxtBtnLinkDefault)", { scope: S.domestic })}</button></p>`;
  const addIcon = (color: string) =>
    homeCoverageIcon("add-circle", 24, color, { scope: S.domestic });
  const body = workers.length
    ? `<ul ${S.domestic}="" class="domestic-staff__workers" data-test="domestic-staff-workers">` +
      workers
        .map(
          (worker, index) =>
            `<li ${S.domestic}="" class="domestic-staff__worker" data-test="domestic-staff-worker-${escapeHtml(worker.qid)}">${workerItemHtml(locale, worker, options.confirmIndex === index)}</li>`
        )
        .join("") +
      "</ul>"
    : ot(
        S.domestic,
        "domestic-staff__list domestic-staff__list--empty",
        { column: true },
        ot(
          S.domestic,
          "domestic-staff__empty",
          { column: true, gap: "var(--spacing-5)" },
          `<p ${S.domestic}="" class="domestic-staff__empty-text">${t.domesticEmpty}</p>` +
            button({
              parent: S.domestic,
              size: "medium",
              dataTest: "domestic-staff-add-worker",
              iconBefore: addIcon("#FFFFFF"),
              text: ` ${t.addWorker}`,
            })
        )
      );
  const full = workers.length >= MAX_WORKERS;
  const footer = workers.length
    ? `<div ${S.domestic}="" class="domestic-staff__add-worker-row">` +
      button({
        parent: S.domestic,
        size: "small",
        variant: "secondary",
        cls: "domestic-staff__add-worker",
        dataTest: "domestic-staff-list-add-worker",
        disabled: full,
        iconBefore: homeCoverageIcon(
          "add-circle",
          24,
          full
            ? "var(--colorIcnBtnSecondaryDisabled)"
            : "var(--colorIcnBtnSecondaryDefault)",
          { scope: S.domestic }
        ),
        text: ` ${t.addWorker}`,
      }) +
      (full
        ? `<span ${S.domestic}="" class="domestic-staff__add-worker-max text-small-regular" data-test="domestic-staff-max-text">${t.maxWorkers}</span>`
        : "<!---->") +
      "</div>" +
      ot(
        S.domestic,
        "domestic-staff__footer",
        {},
        button({
          parent: S.domestic,
          size: "medium",
          variant: "ghost",
          cls: "domestic-staff__footer-remove",
          dataTest: "domestic-staff-remove-addon",
          icon: homeCoverageIcon("delete-bin", 24, "#6568F4", {
            scope: S.button,
          }),
          text: t.removeAddon,
        }) +
          button({
            parent: S.domestic,
            cls: "domestic-staff__footer-save",
            dataTest: "domestic-staff-save",
            text: t.save,
          })
      )
    : undefined;
  return modalShell({
    locale,
    cls: "domestic-staff-modal",
    title: t.domesticTitle,
    afterTitle: after,
    content: `<div ${S.domestic}="" class="domestic-staff">${body}</div>`,
    footer,
  });
}

export function homeDomesticAmountHtml(locale: Locale, limit: number): string {
  const t = texts(locale);
  const cards = HOME_DOMESTIC_LEVELS.map(level =>
    optionCard({
      locale,
      parent: S.domestic,
      limit: level.coverageLimit,
      selected: level.coverageLimit === limit,
      dataTest: `domestic-staff-amount-${level.coverageLimit}`,
      priceText: t.perPerson(level.premium),
    })
  ).join("");
  return modalShell({
    locale,
    cls: "domestic-staff-modal",
    title: t.selectAmount,
    beforeTitle: domesticBackButton(locale),
    content:
      `<div ${S.domestic}="" class="domestic-staff"><div ${S.domestic}="" class="domestic-staff__options">${cards}</div>` +
      button({
        parent: S.domestic,
        cls: "domestic-staff__save",
        dataTest: "domestic-staff-amount-save",
        text: t.save,
      }) +
      "</div>",
  });
}

/** Source `lt.icn.input.default` / `.hover` (BaseInput mouseover state). */
const INPUT_ICON_DEFAULT = "#636570";
const INPUT_ICON_HOVER = "#303036";

type InputState = {
  value?: string;
  error?: string | null;
  focus?: boolean;
};
function errorsList(message: string): string {
  return `<ul ${S.errors}="" ${S.input}="" class="ds-errors-list text-small-regular"><li ${S.errors}="" class="ds-errors-list__item" data-test="ErrorsListItem">${message}</li></ul>`;
}
function wrapperClass(st: InputState, filled = false): string {
  return (
    "ds-base-input__wrapper ds-base-input__wrapper--loading-overlay" +
    (filled ? " ds-base-input__wrapper--filled" : "") +
    (st.focus ? " ds-base-input__wrapper--focus" : "") +
    (st.error ? " ds-base-input__wrapper--error" : "")
  );
}
function labelHtml(label: string, error: boolean): string {
  return `<label ${S.input}="" class="ds-base-input__label text-medium${error ? " ds-base-input__label--error" : ""}">${label}<!----></label>`;
}
function textInputHtml(o: {
  parent: string | null;
  label: string;
  dataTest: string;
  inputmode: "text" | "numeric";
  maxlength?: number;
  after?: string;
  st: InputState;
}): string {
  const parent = o.parent ? ` ${o.parent}=""` : "";
  return (
    `<div ${S.input}=""${parent} class="ds-base-input" style="--v0a5c99de: auto;"><div ${S.input}="" class="${wrapperClass(o.st)}"><!----><!----><div ${S.input}="" class="ds-base-input__inner">${labelHtml(o.label, !!o.st.error)}` +
    `<div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner"><div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll">` +
    `<input ${S.input}="" class="ds-base-input__field ds-base-input__field--default text-medium${o.st.focus ? " ds-base-input__field--focus" : ""}" type="text" inputmode="${o.inputmode}" autocomplete="off" placeholder=" " data-test="${o.dataTest}"${o.maxlength ? ` maxlength="${o.maxlength}"` : ""} data-testid="input-qc" value="${escapeHtml(o.st.value ?? "")}">` +
    `<!----></div></div></div>${o.after ?? "<!---->"}<!----></div>${o.st.error ? errorsList(o.st.error) : "<!---->"}</div>`
  );
}
function calendarFieldHtml(o: {
  locale: Locale;
  label: string;
  dataTest: string;
  full?: boolean;
  st: InputState & { open?: boolean; hover?: boolean };
}): string {
  const rtl = o.locale === "ar";
  const open = !!o.st.open;
  return (
    `<div ${S.domestic}="" class="form-el${o.full ? " domestic-staff__grid-full" : ""}"><!----><!----><!---->` +
    `<div ${S.calendar}="" class="ds-base-calendar${rtl ? " ds-base-calendar--rtl" : ""}" dir="${rtl ? "rtl" : "ltr"}" data-test="${o.dataTest}" style="--calendar-width: 448px;"><div ${S.calendar}="" class="dp__main dp__theme_light" data-datepicker-instance=""><div>` +
    `<div ${S.input}="" class="ds-base-input" style="--v0a5c99de: auto;"><div ${S.input}="" class="${wrapperClass({ ...o.st, focus: open })}"><!----><!----><div ${S.input}="" class="ds-base-input__inner">${labelHtml(o.label, !!o.st.error)}` +
    `<div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner"><div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll">` +
    `<input ${S.input}="" class="ds-base-input__field ds-base-input__field--default text-medium${open ? " ds-base-input__field--placeholder" : ""} ds-base-input__field--is-ltr${open ? " ds-base-input__field--focus" : ""}" type="text" inputmode="numeric" autocomplete="off" placeholder="${open ? "dd/mm/yyyy" : " "}" template-props="[object Object]" slot-name="input-content-before" data-testid="input-qc" value="${escapeHtml(o.st.value ?? "")}">` +
    `<!----></div></div></div><div ${S.input}="" class="ds-base-input__content-after"><!----><!---->${homeCoverageIcon("calendar", 24, o.st.hover ? INPUT_ICON_HOVER : INPUT_ICON_DEFAULT)}</div><!----></div>` +
    `${o.st.error ? errorsList(o.st.error) : "<!---->"}</div><!----></div></div></div></div>`
  );
}

export type HomeWorkerField = "first" | "family" | "dob" | "qid" | "expiry";
export type HomeWorkerFormState = {
  first: string;
  family: string;
  dob: Date | null;
  qid: string;
  expiry: Date | null;
};

export function homeWorkerFormErrors(
  locale: Locale,
  form: HomeWorkerFormState
): Partial<Record<HomeWorkerField, string>> {
  const t = texts(locale);
  const errors: Partial<Record<HomeWorkerField, string>> = {};
  if (!form.first.trim()) errors.first = t.fill;
  if (!form.family.trim()) errors.family = t.fill;
  if (!form.dob) errors.dob = t.fill;
  if (!form.qid) errors.qid = t.fill;
  else if (form.qid.length < 11) errors.qid = t.qid11;
  else if (!/^[23]/.test(form.qid)) errors.qid = t.qid23;
  if (!form.expiry) errors.expiry = t.fill;
  return errors;
}

export function homeDomesticFormHtml(
  locale: Locale,
  options: {
    edit: boolean;
    form: HomeWorkerFormState;
    errors?: Partial<Record<HomeWorkerField, string>>;
    open?: "dob" | "expiry" | null;
    hover?: "dob" | "expiry" | null;
  }
): string {
  const t = texts(locale);
  const errors = options.errors ?? {};
  const f = options.form;
  const field = (inner: string) =>
    `<div ${S.domestic}="" class="form-el">${inner}</div>`;
  const grid =
    field(
      textInputHtml({
        parent: S.domestic,
        label: t.firstName,
        dataTest: "worker-first-name-input",
        inputmode: "text",
        st: { value: f.first, error: errors.first },
      })
    ) +
    field(
      textInputHtml({
        parent: S.domestic,
        label: t.familyName,
        dataTest: "worker-family-name-input",
        inputmode: "text",
        st: { value: f.family, error: errors.family },
      })
    ) +
    calendarFieldHtml({
      locale,
      label: t.dob,
      dataTest: "worker-date-of-birth-input",
      st: {
        value: f.dob ? formatHomePolicyDate(f.dob, locale) : "",
        error: errors.dob,
        open: options.open === "dob",
        hover: options.hover === "dob",
      },
    }) +
    field(
      textInputHtml({
        parent: S.domestic,
        label: t.qid,
        dataTest: "worker-qid-number-input",
        inputmode: "text",
        maxlength: 11,
        st: { value: f.qid, error: errors.qid },
      })
    ) +
    calendarFieldHtml({
      locale,
      label: t.contractExpiry,
      dataTest: "worker-contract-expiry-date-input",
      full: true,
      st: {
        value: f.expiry ? formatHomePolicyDate(f.expiry, locale) : "",
        error: errors.expiry,
        open: options.open === "expiry",
        hover: options.hover === "expiry",
      },
    });
  return modalShell({
    locale,
    cls: "domestic-staff-modal",
    title: options.edit ? t.editWorkerTitle : t.addWorkerTitle,
    beforeTitle: domesticBackButton(locale),
    content:
      `<form ${S.domestic}="" class="domestic-staff"><div ${S.domestic}="" class="domestic-staff__grid">${grid}</div>` +
      button({
        parent: S.domestic,
        cls: "domestic-staff__save domestic-staff__save--worker",
        type: "submit",
        dataTest: "domestic-staff-worker-save",
        wide: true,
        text: options.edit ? t.save : t.add,
      }) +
      "</form>",
  });
}

/* Belongings popup --------------------------------------------------- */

export function homeBelongingsLimit(
  cost: number,
  code: HomeBelongingCode
): number {
  return cost * (code === HOME_ACCIDENTAL_CODE ? ACCIDENTAL_RATE : ITEMS_RATE);
}

export function homeBelongingsListHtml(
  locale: Locale,
  options: {
    code: HomeBelongingCode;
    limit: number;
    items: HomeBelongingItem[];
    enabled: boolean;
    confirmId?: number | null;
  }
): string {
  const t = texts(locale);
  const accidental = options.code === HOME_ACCIDENTAL_CODE;
  const items = options.items;
  const used = items.reduce((sum, item) => sum + item.value, 0);
  const remaining = options.limit - used;
  const limitText = formatHomeAmount(Math.round(options.limit));
  let inner: string;
  if (items.length) {
    const rows = items
      .map(item => {
        const category =
          t.itemTypes[HOME_ITEM_TYPE_CODES.indexOf(item.type)] ?? item.type;
        const row =
          options.confirmId === item.id
            ? ot(
                S.belongings,
                "remove-window",
                {},
                `<p ${S.belongings}="">${t.removeItemConfirm}</p>` +
                  ot(
                    S.belongings,
                    "remove-window__actions",
                    {},
                    button({
                      parent: S.belongings,
                      size: "small",
                      text: t.cancel,
                    }) +
                      button({
                        parent: S.belongings,
                        size: "small",
                        variant: "outline",
                        text: t.deleteItem,
                      })
                  )
              )
            : ot(
                S.belongings,
                "belongings-items__main",
                { column: true, gap: "var(--spacing-2)" },
                `<span ${S.belongings}="" class="text-medium belongings-items__name">${escapeHtml(item.description)}</span><span ${S.belongings}="" class="text-small-medium belongings-items__sub">${t.itemSubtitle(category, formatHomeAmount(item.value))}</span>`
              ) +
              ot(
                S.belongings,
                "",
                { gap: "var(--spacing-7)" },
                `<button ${S.belongings}="" type="button" class="belongings-items__action" data-test="belongings-item-${item.id}-edit">${homeCoverageIcon("edit", 20, "var(--colorIcnSrfTertiary)", { scope: S.belongings })}</button>` +
                  `<button ${S.belongings}="" type="button" class="belongings-items__action" data-test="belongings-item-${item.id}-delete">${homeCoverageIcon("delete-bin", 20, "var(--colorIcnSrfTertiary)", { scope: S.belongings })}</button>`
              );
        return `<li ${S.belongings}="" class="belongings-items__row" data-test="belongings-item-${item.id}">${row}</li>`;
      })
      .join("");
    const full = remaining <= 0;
    inner =
      `<ul ${S.belongings}="" class="belongings-items" data-test="belongings-items">${rows}</ul>` +
      ot(
        S.belongings,
        "belongings-add-row",
        {},
        button({
          parent: S.belongings,
          size: "medium",
          variant: "secondary",
          cls: "belongings-list-add-item",
          dataTest: "belongings-list-add-item",
          disabled: full,
          text: ` ${t.addItem}`,
        }) +
          `<span ${S.belongings}="" class="belongings-add-row__text">${full ? t.maxValue(limitText) : t.remainValue(formatHomeAmount(Math.round(remaining)))}</span>`
      );
  } else {
    inner = ot(
      S.belongings,
      "belongings-empty",
      { column: true, gap: "var(--spacing-6)" },
      `<p ${S.belongings}="" class="belongings-empty__text">${t.itemsInfo(limitText)}</p>` +
        button({
          parent: S.belongings,
          dataTest: "belongings-empty-add-item",
          text: ` ${t.addItem}`,
        })
    );
  }
  const content = ot(
    S.belongings,
    `belongings-list${items.length ? "" : " belongings-list--empty"}`,
    { column: true },
    inner
  );
  const footer = items.length
    ? ot(
        S.belongings,
        `belongings-footer${options.enabled ? "" : " belongings-footer--save-only"}`,
        {},
        (options.enabled
          ? button({
              parent: S.belongings,
              size: "medium",
              variant: "ghost",
              cls: "belongings-footer__remove",
              dataTest: "belongings-popup-remove",
              icon: homeCoverageIcon("delete-bin", 24, "#6568F4", {
                scope: S.button,
              }),
              text: t.removeAddon,
            })
          : "<!---->") +
          button({
            parent: S.belongings,
            cls: "belongings-footer__save",
            dataTest: "belongings-popup-save",
            text: t.save,
          })
      )
    : undefined;
  return addonModal({
    locale,
    title: accidental ? t.accidentalTitle : t.itemsTitle,
    description: accidental ? t.accidentalDesc : t.itemsDesc,
    content,
    footer,
  });
}

export type HomeItemFormState = {
  type: string;
  description: string;
  value: string;
};
export type HomeItemField = "type" | "description" | "value";

export function homeItemFormErrors(
  locale: Locale,
  form: HomeItemFormState
): Partial<Record<HomeItemField, string>> {
  const t = texts(locale);
  const errors: Partial<Record<HomeItemField, string>> = {};
  if (!form.type) errors.type = t.fill;
  if (!form.description.trim()) errors.description = t.fill;
  if (!costNumber(form.value)) errors.value = t.fill;
  return errors;
}

function selectFieldHtml(
  locale: Locale,
  form: HomeItemFormState,
  error: string | undefined,
  open: boolean
): string {
  const t = texts(locale);
  const label = form.type
    ? t.itemTypes[HOME_ITEM_TYPE_CODES.indexOf(form.type)]
    : "";
  const filled = !!form.type;
  return (
    `<div class="ds-base-select ds-base-select--desktop"><div ${S.input}="" data-test="belongings-item-type-select" class="ds-base-input" style="--v0a5c99de: auto;">` +
    `<div ${S.input}="" class="${wrapperClass({ focus: open, error }, filled)}"><!----><!----><div ${S.input}="" class="ds-base-input__inner">${labelHtml(t.type, !!error)}` +
    `<div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner"><div ${S.input}="" class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll">` +
    `<input ${S.input}="" class="ds-base-input__field text-medium ds-base-input__field--default text-medium${filled ? " ds-base-input__field--filled" : ""}${open ? " ds-base-input__field--focus" : ""} ds-base-select__input" type="text" inputmode="text" name="" autocomplete="off" placeholder=" " readonly="" data-testid="input-qc"${filled ? ` value="${label}"` : ""}>` +
    `<!----></div></div></div><div ${S.input}="" class="ds-base-input__content-after"><!----><!----><button class="ds-base-select--icon-button" tabindex="-1">${homeCoverageIcon("chevron-down", 24, "#636570", { cls: `ds-base-select__arrow${open ? " ds-base-select__arrow--active" : ""}` })}</button><!----></div><!----></div>` +
    `${error && !open ? errorsList(error) : "<!---->"}</div></div>`
  );
}

export function homeItemLimitAlertHtml(locale: Locale, limit: number): string {
  const t = texts(locale);
  return `<div ${S.form}="" class="ds-alert ds-alert--horizontal ds-alert--error">${homeCoverageIcon("info", 24, "#C11414", { cls: "ds-alert__icon" })}<div class="ds-alert__content"><div class="ds-alert__text"><span class="ds-alert__text-title heading-5">${t.limitTitle}</span><span class="ds-alert__text-subtitle text-small-medium">${t.limitDesc(formatHomeAmount(Math.round(limit)))}</span></div><!----></div><!----></div>`;
}

export function homeItemFormHtml(
  locale: Locale,
  options: {
    edit: boolean;
    form: HomeItemFormState;
    errors?: Partial<Record<HomeItemField, string>>;
    limitExceeded?: boolean;
    limit: number;
    open?: boolean;
  }
): string {
  const t = texts(locale);
  const errors = options.errors ?? {};
  const tooltip = `<div ${S.input}="" class="ds-base-input__content-after"><!----><!----><div ${S.tooltipCmp}="" ${S.form}="" class="ds-tooltip"><div ${S.tooltipCmp}="">${homeCoverageIcon("info", 24, "#636570", { scope: S.form })}</div></div></div>`;
  const inputs =
    "<!---->" +
    selectFieldHtml(locale, options.form, errors.type, !!options.open) +
    textInputHtml({
      parent: S.form,
      label: t.description,
      dataTest: "belongings-item-description-input",
      inputmode: "text",
      maxlength: 240,
      after: tooltip,
      st: { value: options.form.description, error: errors.description },
    }) +
    textInputHtml({
      parent: S.form,
      label: t.value,
      dataTest: "belongings-item-value-input",
      inputmode: "numeric",
      st: { value: options.form.value, error: errors.value },
    }) +
    (options.limitExceeded
      ? homeItemLimitAlertHtml(locale, options.limit)
      : "<!---->");
  const content =
    `<div ${S.form}="" ${S.belongings}="" class="belongings-form">` +
    ot(
      S.form,
      "belongings-form__inputs",
      { column: true, gap: "var(--spacing-6)" },
      inputs
    ) +
    button({
      parent: S.form,
      dataTest: "belongings-item-submit",
      wide: true,
      disabled: !!options.limitExceeded,
      text: options.edit ? t.save : t.add,
    }) +
    "</div>";
  return addonModal({
    locale,
    title: options.edit ? t.editItemTitle : t.addItemTitle,
    withBack: true,
    content,
  });
}

export function homeItemDropdownHtml(
  locale: Locale,
  options: { selected: string; width: number; top: number; left: number }
): string {
  const t = texts(locale);
  const rows = t.itemTypes
    .map((label, index) => {
      const selected = HOME_ITEM_TYPE_CODES[index] === options.selected;
      const after = selected
        ? homeCoverageIcon("check", 24, "#6568F4")
        : '<div class="ds-dropdown-option__icon-placeholder"></div>';
      return `<div class="ds-dropdown-option text-small-medium ds-base-dropdown__option${selected ? " ds-dropdown-option--selected" : ""}" data-test="DropdownOptionQC-${index}"><span class="ds-dropdown-option__inner"><!---->${label}<!----><div class="ds-dropdown-option__after-text">${after}</div></span></div>`;
    })
    .join("");
  return `<div class="ds-base-dropdown${locale === "ar" ? " ds-base-dropdown--rtl" : ""} ds-base-select__dropdown" style="--v1a073fd7: 245px; position: absolute; z-index: 10000; width: ${options.width}px; top: ${options.top}px; inset-inline-start: ${options.left}px;"><div class="ds-base-dropdown__inner">${rows}</div></div>`;
}

/* Calendar menu ------------------------------------------------------ */

const AR_MONTHS = [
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
];
const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS: Record<Locale, string[]> = {
  ar: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}
function sameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
function pad(value: number): string {
  return String(value).padStart(2, "0");
}
function isoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function monthIndex(date: Date): number {
  return date.getFullYear() * 12 + date.getMonth();
}

export function homeWorkerDateBounds(
  field: "dob" | "expiry",
  today = new Date()
): { min: Date; max: Date | null; start: Date } {
  const day = startOfDay(today);
  if (field === "expiry") return { min: day, max: null, start: day };
  const min = new Date(day.getFullYear() - 100, day.getMonth(), day.getDate());
  const max = new Date(day.getFullYear() - 18, day.getMonth(), day.getDate());
  return { min, max, start: new Date(1991, 0, 1) };
}

export function homeCoverageCalendarHtml(o: {
  locale: Locale;
  cursor: Date;
  selected: Date | null;
  min: Date | null;
  max: Date | null;
  today: Date;
  top: number;
  left: number;
  arrowLeft: string;
}): string {
  const today = startOfDay(o.today);
  const month = (o.locale === "ar" ? AR_MONTHS : EN_MONTHS)[
    o.cursor.getMonth()
  ];
  const year = o.cursor.getFullYear();
  const prevDisabled = !!o.min && monthIndex(o.cursor) <= monthIndex(o.min);
  const nextDisabled = !!o.max && monthIndex(o.cursor) >= monthIndex(o.max);
  const first = new Date(o.cursor.getFullYear(), o.cursor.getMonth(), 1);
  const start = addDays(first, -first.getDay());
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = addDays(start, index);
    const id = `dp-${isoDate(date)}`;
    if (date.getMonth() !== o.cursor.getMonth())
      return `<div id="${id}" role="gridcell" class="dp__calendar_item" data-test-id="${id}"><div class="dp__cell_inner"><!----><!----><!----><!----></div></div>`;
    const timing =
      date < today ? " dp--past" : date > today ? " dp--future" : "";
    const disabled = (!!o.min && date < o.min) || (!!o.max && date > o.max);
    let attrs = "";
    let inner = "dp__cell_inner";
    if (disabled) {
      attrs = ' aria-disabled="true"';
      inner += ` dp__cell_disabled${timing}`;
    } else if (o.selected && sameDay(date, o.selected)) {
      attrs = ' aria-pressed="true"';
      inner += ` dp__pointer${timing} dp__active_date`;
    } else {
      inner += ` dp__pointer${timing} dp__date_hover`;
    }
    return `<div id="${id}" role="gridcell" class="dp__calendar_item"${attrs} tabindex="0" data-test-id="${id}"><div class="${inner}"><span ${S.calendar}="" class="ds-base-calendar-menu-day text-regular">${date.getDate()}</span><!----><!----><!----></div></div>`;
  });
  const rows = Array.from(
    { length: 6 },
    (_, row) =>
      `<div class="dp__calendar_row" role="row"><!---->${cells.slice(row * 7, row * 7 + 7).join("")}</div>`
  ).join("");
  const header = WEEKDAYS[o.locale]
    .map(
      day =>
        `<div class="dp__calendar_header_item" role="gridcell" data-test-id="calendar-header"><!---->${day}</div>`
    )
    .join("");
  const nav = (kind: "prev" | "next", disabled: boolean) =>
    `<button type="button" data-dp-element="action-${kind}" class="dp__btn dp--arrow-btn-nav" tabindex="0" aria-label="${kind === "prev" ? "Previous month" : "Next month"}"${disabled ? ' aria-disabled="true"' : ""}><span class="dp__inner_nav${disabled ? " dp__inner_nav_disabled" : ""}">${homeCoverageIcon(kind === "prev" ? "chevron-left" : "chevron-right", 24, "#1C1C1C", { scope: S.calendar })}<!----></span></button>`;
  const rtl = o.locale === "ar";
  return (
    `<div class="dp__outer_menu_wrap dp--menu-wrapper" style="--calendar-width: 448px; width: 100%; max-width: 448px; top: ${o.top}px; inset-inline-start: ${o.left}px;">` +
    `<div tabindex="0" role="dialog" class="dp__menu dp__menu_index ds-base-calendar-menu  ${rtl ? "ds-base-calendar--rtl " : ""}dp__theme_light dp--menu-wrapper" style="--dp-arrow-left: ${o.arrowLeft}; inset-inline-start: 50%; transform: translateX(${rtl ? "50%" : "-50%"});">` +
    `<!----><!----><div class="dp__arrow_top"></div><div class="" style="--dp-menu-width: 398px;"><!----><!----><div class="dp__instance_calendar" role="document"><div class="dp__menu_inner"><div class="">` +
    `<div class="dp--header-wrap"><!----><div class="dp__month_year_wrap">${nav("prev", prevDisabled)}<div class="dp__month_year_wrap">` +
    `<button type="button" data-dp-element="overlay-month" class="dp__btn dp__month_year_select" aria-label="${month}-Open months overlay" data-test-id="month-toggle-overlay-0"><!---->${month}</button><!---->` +
    `<button type="button" data-dp-element="overlay-year" class="dp__btn dp__month_year_select" aria-label="${year}-Open years overlay" data-test-id="year-toggle-overlay-0"><!---->${year}</button><!---->` +
    `</div><!---->${nav("next", nextDisabled)}</div></div>` +
    `<div class="dp__calendar"><div class="" role="grid"><div class="dp__calendar_header" role="row"><!---->${header}</div><div class="dp__calendar_header_separator"></div><div class="dp__calendar" role="rowgroup">${rows}</div></div></div>` +
    `</div></div><!----></div><!----><!----></div><!----></div></div>`
  );
}

/* Page pieces -------------------------------------------------------- */

export function homeCoverageToastHtml(
  locale: Locale,
  kind: "added" | "updated"
): string {
  const t = texts(locale);
  return `<div ${S.coverage}="" class="ds-alert ds-alert--horizontal ds-alert--dark coverage-toast"><!----><div class="ds-alert__content"><div class="ds-alert__text"><span class="ds-alert__text-title heading-5">${kind === "updated" ? t.toastUpdated : t.toastAdded}</span><!----></div><!----></div><div class="ds-alert__close"><button>${homeCoverageIcon("close", 24, "#FFFFFF")}</button></div></div>`;
}

export function homeCoverageTooltipHtml(o: {
  text: string;
  maxWidth: number;
  position: "top" | "left" | "right";
  top: number;
  left: number;
}): string {
  return `<div class="ds-tooltip-directive-container" role="tooltip" style="opacity: 1; transition: opacity 0.2s; position: fixed; z-index: 10000; top: ${o.top}px; inset-inline-start: ${o.left}px;"><div><div ${S.tooltip}="" class="ds-tooltip__container ds-tooltip__container--${o.position}" style="--v436b296a: var(--colorBgSrfPrimary); --f9d549e8: ${o.maxWidth}px; --v39bd70d9: var(--colorTxtSrfPrimary); --v07406fad: var(--colorTxtSrfSecondary);"><div ${S.tooltip}="" class="ds-tooltip__inner"><div ${S.tooltip}="" class="ds-tooltip__header text-small-medium">${o.text}</div><div ${S.tooltip}="" class="ds-tooltip__content caption-medium"></div></div><div ${S.tooltip}="" class="ds-tooltip__arrow"></div></div></div></div>`;
}

export function homeCarouselControlsHtml(locale: Locale): string {
  const t = texts(locale);
  const prev = locale === "ar" ? "chevron-right" : "chevron-left";
  const next = locale === "ar" ? "chevron-left" : "chevron-right";
  const icon = (name: string) =>
    homeCoverageIcon(name, 20, "var(--colorIcnSrfPrimary)", {
      scope: S.carousel,
    });
  return `<div ${S.carousel}="" class="addon-carousel__controls"><button ${S.carousel}="" type="button" class="addon-carousel__btn" aria-label="${t.back}">${icon(prev)}</button><button ${S.carousel}="" type="button" class="addon-carousel__btn" aria-label="${t.next}">${icon(next)}</button></div>`;
}

export type HomeAddonId =
  | "spouse_injury"
  | "child_injury"
  | "domestic_staff_injury"
  | "accidental_damage"
  | "items_you_carry"
  | "political_violence"
  | "cyber_security";
const REMOVABLE: HomeAddonId[] = ["political_violence", "cyber_security"];

function addonPricing(
  pricing: HomeCoveragePricing,
  id: HomeAddonId
): HomeAddonPricing {
  switch (id) {
    case "spouse_injury":
      return pricing.spouseInjury;
    case "child_injury":
      return pricing.childInjury;
    case "domestic_staff_injury":
      return pricing.domesticStaffInjury;
    case "accidental_damage":
      return pricing.accidentalDamage;
    case "items_you_carry":
      return pricing.itemsYouCarry;
    case "political_violence":
      return pricing.politicalViolence;
    default:
      return pricing.cyberSecurity;
  }
}
function addonSelected(s: HomeCoverageState, id: HomeAddonId): boolean {
  switch (id) {
    case "spouse_injury":
      return s.withSpouse;
    case "child_injury":
      return s.withChildren;
    case "domestic_staff_injury":
      return s.withDomestic;
    case "accidental_damage":
      return s.withAccidental;
    case "items_you_carry":
      return s.withItems;
    case "political_violence":
      return s.withPoliticalViolence;
    default:
      return s.withCyber;
  }
}
function addonCountBadge(
  locale: Locale,
  s: HomeCoverageState,
  id: HomeAddonId
): string {
  const t = texts(locale);
  if (id === "child_injury") {
    const n = s.countChildren;
    return n ? (n > 1 ? t.children(n) : t.oneChild) : "";
  }
  if (id === "domestic_staff_injury") {
    const n = s.countWorkers;
    return n ? (n > 1 ? t.workers(n) : t.oneWorker) : "";
  }
  if (id === "accidental_damage" || id === "items_you_carry") {
    const code =
      id === "accidental_damage" ? HOME_ACCIDENTAL_CODE : HOME_ITEMS_CODE;
    const n = s.items.filter(item => item.code === code).length;
    return n ? (n > 1 ? t.items(n) : t.oneItem) : "";
  }
  return "";
}

export function homeAddonFooterHtml(
  locale: Locale,
  id: HomeAddonId,
  s: HomeCoverageState,
  pricing: HomeCoveragePricing
): string {
  const t = texts(locale);
  const selected = addonSelected(s, id);
  const count = addonCountBadge(locale, s, id);
  const coverage = selected
    ? t.coverageBadge(formatHomeAmount(addonPricing(pricing, id).coverageSum))
    : "";
  const badgeCls =
    "ds-base-badge--neutral ds-base-badge--medium ds-base-badge--rounded";
  const badges =
    selected && (coverage || count)
      ? ot(
          S.card,
          "addon-card__coverage-badge",
          { column: true, gap: "var(--spacing-3)" },
          (coverage ? badge(S.card, badgeCls, coverage) : "<!---->") +
            (count ? badge(S.card, badgeCls, count) : "<!---->")
        )
      : "<!---->";
  const action = !selected
    ? {
        kind: "select",
        icon: homeCoverageIcon("add-circle", 20, "#FFFFFF", { scope: S.card }),
        text: t.select,
      }
    : REMOVABLE.includes(id)
      ? {
          kind: "remove",
          icon: homeCoverageIcon("delete-bin", 20, "#FFFFFF", {
            scope: S.card,
          }),
          text: t.remove,
        }
      : {
          kind: "edit",
          icon: homeCoverageIcon("edit", 16, "#FFFFFF", { scope: S.card }),
          text: t.edit,
        };
  return (
    `<div ${S.card}="" class="ds-wrapper addon-card__footer${count ? " addon-card__footer--with-count-badge" : ""}" style="gap: var(--spacing-3); display: flex;">` +
    badges +
    `<button ${S.card}="" href="" class="addon-card__action ds-base-link ds-base-link--light ds-base-link--button addon-card__action" data-test="${id}-${action.kind}"><span class="ds-base-link__content">${action.icon} ${action.text}</span><!----></button></div>`
  );
}

export function homeAddonCornerText(
  locale: Locale,
  id: HomeAddonId,
  s: HomeCoverageState,
  pricing: HomeCoveragePricing
): string {
  const t = texts(locale);
  const p = addonPricing(pricing, id);
  return addonSelected(s, id)
    ? t.priceAdd(p.addedPrice)
    : t.priceFrom(p.fromPrice);
}

/* ------------------------------------------------------------------ */
/* DOM helpers                                                         */
/* ------------------------------------------------------------------ */

function parseFragment(doc: Document, html: string): HTMLElement {
  const template = doc.createElement("template");
  template.innerHTML = html;
  const element = template.content.firstElementChild as HTMLElement;
  // Detach so `parentNode`/`isConnected` checks reflect the live page only.
  element?.remove();
  return element;
}

function setInputError(input: HTMLInputElement, message: string | null): void {
  const container = input.closest<HTMLElement>(".ds-base-input");
  const wrapper = container?.querySelector<HTMLElement>(
    ".ds-base-input__wrapper"
  );
  if (!container || !wrapper) return;
  const label = wrapper.querySelector(".ds-base-input__label");
  wrapper.classList.toggle("ds-base-input__wrapper--error", !!message);
  label?.classList.toggle("ds-base-input__label--error", !!message);
  const existing = Array.from(container.children).find(child =>
    child.classList.contains("ds-errors-list")
  );
  if (!message) {
    if (existing)
      existing.replaceWith(container.ownerDocument.createComment(""));
    return;
  }
  if (existing) {
    const item = existing.querySelector("li");
    if (item && item.textContent !== message) item.textContent = message;
    return;
  }
  const list = parseFragment(container.ownerDocument, errorsList(message));
  const next = wrapper.nextSibling;
  if (next && next.nodeType === 8) next.replaceWith(list);
  else wrapper.after(list);
}

/** Source name mask (`/[\u0600-\u06FFa-zA-Z\s&\-.,']/`). */
export function sanitizeHomeWorkerName(value: string): string {
  return Array.from(value)
    .filter(char => /[\u0600-\u06FFa-zA-Z\s&\-.,']/.test(char))
    .join("");
}
function formatValueInput(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 11)
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
/** Manual date entry `dd/mm/yyyy`. */
export function parseHomeTypedDate(value: string): Date | null {
  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value.trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  const date = new Date(year, month, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month ||
    date.getDate() !== day
  )
    return null;
  return date;
}

/* ------------------------------------------------------------------ */
/* Install                                                             */
/* ------------------------------------------------------------------ */

type ModalState =
  | {
      kind: "injury";
      injury: HomeInjuryKind;
      limit: number;
      count: number;
      el: HTMLElement;
      slot: number;
    }
  | {
      kind: "domestic";
      view: HomeDomesticView;
      limit: number;
      amountDraft: number;
      confirmIndex: number;
      editIndex: number;
      form: HomeWorkerFormState;
      submitted: boolean;
      open: "dob" | "expiry" | null;
      cursor: Date;
      el: HTMLElement;
      slot: number;
    }
  | {
      kind: "belongings";
      code: HomeBelongingCode;
      view: "list" | "add" | "edit";
      editId: number | null;
      confirmId: number | null;
      form: HomeItemFormState;
      submitted: boolean;
      dropdown: boolean;
      el: HTMLElement;
      slot: number;
    };

const ADDON_IDS: HomeAddonId[] = [
  "spouse_injury",
  "child_injury",
  "domestic_staff_injury",
  "accidental_damage",
  "items_you_carry",
  "political_violence",
  "cyber_security",
];

export function installHomeCoverage(
  main: HTMLElement,
  context: ProductControlContext
): Cleanup {
  const locale: Locale = context.locale === "en" ? "en" : "ar";
  const t = texts(locale);
  const doc = main.ownerDocument;
  const win = doc.defaultView ?? window;
  const snapshot = homePropertyStoreSnapshot();
  const costText = snapshot.cost || CAPTURED_COST;
  // Owner (user-requested route): priced like the tenant table, capped at
  // the table maximum because the source has no owner quote.
  const isOwner = snapshot.role === "owner";
  const cost = isOwner
    ? Math.min(costNumber(costText), TENANT_OVERLIMIT)
    : costNumber(costText);
  const backRoute = isOwner
    ? HOME_OWNER_PROPERTY_ROUTE
    : HOME_ABOUT_PROPERTY_ROUTE;
  const startDate = snapshot.policyDate ?? startOfDay(new Date());
  const cleanups: Cleanup[] = [];
  const timers = new Set<number>();
  const listen = <K extends keyof HTMLElementEventMap>(
    target: EventTarget,
    type: K | string,
    handler: (event: never) => void,
    options?: AddEventListenerOptions | boolean
  ) => {
    target.addEventListener(type, handler as EventListener, options);
    cleanups.push(() =>
      target.removeEventListener(type, handler as EventListener, options)
    );
  };

  const details = main.querySelector<HTMLElement>(".insurance-details");
  if (!details) return () => {};
  const slots: Comment[] = [];
  for (
    let node = details.nextSibling;
    node && slots.length < 7;
    node = node.nextSibling
  )
    if (node.nodeType === 8) slots.push(node as Comment);

  /* ---------------- static references ---------------- */
  const moneyEl = details.querySelector<HTMLElement>(
    ".insurance-details__discount-price"
  );
  const moneyPrefix = (moneyEl?.textContent ?? "").replace(/[\d,]+\s*$/, "");
  const money = (value: number) => `${moneyPrefix}${formatHomeAmount(value)}`;
  const cells = Array.from(
    details.querySelectorAll<HTMLElement>(
      ".insurance-details__price .ds-cell__value"
    )
  );
  const addonsCell = cells[2];
  const addonsCta = addonsCell?.innerHTML ?? "";
  const coverageCards = Array.from(
    main.querySelectorAll<HTMLElement>(".coverage-card")
  );
  const cardByIcon = (name: string) =>
    coverageCards.find(card =>
      card
        .querySelector<HTMLImageElement>(".coverage-card__icon")
        ?.getAttribute("src")
        ?.endsWith(`/${name}.svg`)
    );
  const policyholderCard = cardByIcon("policyholder-injury");
  const policyholderEdit = policyholderCard?.querySelector<HTMLElement>(
    '[data-test="tenant_policyholder-edit"]'
  );
  /* Owner (user-requested): the rented-items card becomes "About property". */
  const ownerCard = isOwner ? cardByIcon("reted-home") : undefined;
  if (ownerCard) {
    const title = ownerCard.querySelector(".coverage-card__title");
    const desc = ownerCard.querySelector(".coverage-card__desc");
    const amount = ownerCard.querySelector<HTMLElement>(
      ".coverage-card__amount"
    );
    const originalTitle = title?.textContent ?? "";
    const originalDesc = desc?.textContent ?? "";
    if (title) title.textContent = t.ownerCardTitle;
    if (desc) desc.textContent = t.ownerCardDesc;
    if (amount) {
      const bucket = Number(snapshot.building) || 0;
      const label = t.buildingLabels[bucket - 1] ?? "";
      const footer = parseFragment(
        doc,
        `<div ${S.coverageCard}="" class="ds-wrapper coverage-card__footer" style="gap: var(--spacing-3); display: flex;"><div data-v-56f2170a="" ${S.coverageCard}="" class="ds-base-badge ds-base-badge--neutral ds-base-badge--medium ds-base-badge--rounded"><!----><!----><span data-v-56f2170a="" class="text-small-medium ds-base-badge__text"></span><!----></div></div>`
      ) as HTMLElement;
      const badgeText = footer.querySelector(".ds-base-badge__text");
      if (badgeText) badgeText.textContent = t.buildingBadge(label);
      if (!label) footer.firstElementChild?.remove();
      if (policyholderEdit) {
        const edit = policyholderEdit.cloneNode(true) as HTMLElement;
        edit.setAttribute("data-test", "owner_property-edit");
        footer.append(edit);
        listen(edit, "click", (event: MouseEvent) => {
          event.preventDefault();
          event.stopImmediatePropagation();
          context.navigate(`/${locale}/${HOME_OWNER_PROPERTY_ROUTE}`);
        });
      }
      amount.replaceWith(footer);
      cleanups.push(() => footer.replaceWith(amount));
    }
    cleanups.push(() => {
      if (title) title.textContent = originalTitle;
      if (desc) desc.textContent = originalDesc;
    });
  }
  const policyholderEditSlot = doc.createComment("");
  const policyholderCornerSlot = policyholderCard?.firstChild ?? null;
  const policyholderCorner = parseFragment(
    doc,
    `<div ${S.coverageCard}="" class="coverage-card__corner-badge text-medium"></div>`
  );
  const tabs = Array.from(
    main.querySelectorAll<HTMLElement>('[data-test^="coverage-tabs-"]')
  );

  const cardFor = (id: HomeAddonId) =>
    main
      .querySelector<HTMLElement>(`[data-test^="${id}-"]`)
      ?.closest<HTMLElement>(".addon-card") ?? null;
  const accidentalCard = cardFor("accidental_damage");
  let itemsCard: HTMLElement | null = null;
  if (accidentalCard) {
    itemsCard = accidentalCard.cloneNode(true) as HTMLElement;
    itemsCard
      .querySelector(".addon-card__icon")
      ?.setAttribute(
        "src",
        "https://webcdn.static.qic.online/qatar/home/images/item.svg"
      );
    const title = itemsCard.querySelector(".addon-card__title");
    if (title) title.textContent = t.itemsTitle;
    const desc = itemsCard.querySelector(".addon-card__desc");
    if (desc?.firstChild) desc.firstChild.textContent = `${t.itemsDesc} `;
    itemsCard
      .querySelector('[data-test^="accidental_damage-"]')
      ?.setAttribute("data-test", "items_you_carry-select");
  }

  /* ---------------- toast ---------------- */
  let toastEl: HTMLElement | null = null;
  let toastTimer = 0;
  const hideToast = () => {
    if (toastTimer) win.clearTimeout(toastTimer);
    toastTimer = 0;
    if (toastEl && slots[6]) toastEl.replaceWith(slots[6]);
    toastEl = null;
  };
  const showToast = (kind: "added" | "updated") => {
    const next = parseFragment(doc, homeCoverageToastHtml(locale, kind));
    if (toastEl) toastEl.replaceWith(next);
    else if (slots[6]?.parentNode) slots[6].replaceWith(next);
    else details.after(next);
    toastEl = next;
    if (toastTimer) win.clearTimeout(toastTimer);
    toastTimer = win.setTimeout(hideToast, 3000);
  };
  let before: { selected: boolean; price: number } | null = null;
  const notifySaved = (selected: boolean, price: number) => {
    const previous = before;
    before = null;
    if (!selected) return;
    if (!previous?.selected) {
      showToast("added");
      return;
    }
    if (previous.price !== price) showToast("updated");
  };

  /* ---------------- render page ---------------- */
  const pricingNow = () => homeCoveragePricing(cost, state);
  const renderPage = () => {
    const pricing = pricingNow();
    tabs.forEach((tab, index) =>
      tab.classList.toggle(
        "ds-tab--active",
        HOME_COVERAGE_TYPES[index] === state.coverageType
      )
    );
    const setBadge = (card: HTMLElement | undefined, value: string) => {
      const span = card?.querySelector(
        ".coverage-card__footer .ds-base-badge__text"
      );
      if (span && span.textContent !== value) span.textContent = value;
    };
    setBadge(cardByIcon("vase"), t.coverageBadge(formatHomeAmount(cost)));
    setBadge(
      cardByIcon("temporary-stay"),
      t.coverageBadge(formatHomeAmount(Math.round(cost * 0.2)))
    );
    setBadge(
      cardByIcon("guest-belongings"),
      t.coverageBadge(formatHomeAmount(GUESTS_LIMIT[state.coverageType]))
    );
    setBadge(
      policyholderCard,
      t.coverageBadge(formatHomeAmount(resolvedPabSelfLimit(state)))
    );
    if (policyholderCard) {
      const added = pricing.policyholderInjury.addedPrice;
      if (added > 0) {
        policyholderCorner.textContent = t.priceAdd(added);
        if (policyholderCornerSlot?.parentNode)
          policyholderCornerSlot.replaceWith(policyholderCorner);
      } else if (policyholderCorner.parentNode && policyholderCornerSlot) {
        policyholderCorner.replaceWith(policyholderCornerSlot);
      }
      if (policyholderEdit) {
        if (pricing.policyholderInjury.visible) {
          if (policyholderEditSlot.parentNode)
            policyholderEditSlot.replaceWith(policyholderEdit);
        } else if (policyholderEdit.parentNode) {
          policyholderEdit.replaceWith(policyholderEditSlot);
        }
      }
    }
    if (itemsCard && accidentalCard) {
      if (pricing.itemsYouCarry.visible) {
        if (!itemsCard.parentNode) accidentalCard.after(itemsCard);
      } else itemsCard.remove();
    }
    ADDON_IDS.forEach(id => {
      const card = id === "items_you_carry" ? itemsCard : cardFor(id);
      if (!card) return;
      const selected = addonSelected(state, id);
      card.className = `addon-card${selected ? " addon-card--selected" : ""}`;
      const corner = card.querySelector(".addon-card__corner-badge");
      const cornerText = homeAddonCornerText(locale, id, state, pricing);
      if (corner && corner.textContent !== cornerText)
        corner.textContent = cornerText;
      const footer = card.querySelector(".addon-card__footer");
      const html = homeAddonFooterHtml(locale, id, state, pricing);
      if (footer && footer.outerHTML !== html)
        footer.replaceWith(parseFragment(doc, html));
    });
    if (moneyEl) moneyEl.textContent = money(pricing.total);
    if (cells[0])
      cells[0].textContent = `${formatHomePolicyDate(startDate, locale)} – ${formatHomePolicyDate(homeValidUntil(startDate), locale)}`;
    const covered = cells[1]?.querySelector("span");
    if (covered) covered.textContent = money(pricing.basePremium);
    if (addonsCell) {
      const html =
        pricing.addonsTotal > 0
          ? `<span data-v-ae9f68b7="" class="ltr" style="display: inline-block;">${money(pricing.addonsTotal)}</span>`
          : addonsCta;
      if (addonsCell.innerHTML !== html) addonsCell.innerHTML = html;
    }
    carousels.forEach(carousel => carousel.update());
  };

  /* ---------------- carousels ---------------- */
  type Carousel = {
    update: () => void;
    move: (delta: number) => void;
    root: HTMLElement;
  };
  const carousels: Carousel[] = [];
  const ResizeObserverCtor = (
    win as unknown as { ResizeObserver?: typeof ResizeObserver }
  ).ResizeObserver;
  main.querySelectorAll<HTMLElement>(".addon-carousel").forEach(root => {
    const header = root.querySelector<HTMLElement>(".addon-carousel__header");
    const viewport = root.querySelector<HTMLElement>(".ds-carousel__viewport");
    const container = root.querySelector<HTMLElement>(
      ".ds-carousel__container"
    );
    if (!header || !viewport || !container) return;
    const controlsSlot = doc.createComment("");
    let controls = header.querySelector<HTMLElement>(
      ".addon-carousel__controls"
    );
    if (!controls) {
      controls = parseFragment(doc, homeCarouselControlsHtml(locale));
      const comment = Array.from(header.childNodes).find(
        node => node.nodeType === 8
      );
      if (comment) comment.replaceWith(controlsSlot);
      else header.append(controlsSlot);
    }
    const controlsEl = controls;
    let offset = 0;
    let index = 0;
    let animation = 0;
    const sign = locale === "ar" ? 1 : -1;
    const apply = (value: number) => {
      container.style.transform = `translate3d(${sign * value}px, 0px, 0px)`;
    };
    const snaps = () => {
      const slides = Array.from(container.children) as HTMLElement[];
      if (!slides.length) return [0];
      const first = slides[0].getBoundingClientRect();
      const viewportWidth = viewport.clientWidth;
      const last = slides[slides.length - 1].getBoundingClientRect();
      const total =
        locale === "ar" ? first.right - last.left : last.right - first.left;
      const max = Math.max(0, total - viewportWidth);
      const list: number[] = [];
      slides.forEach(slide => {
        const rect = slide.getBoundingClientRect();
        const pos = Math.min(
          max,
          Math.max(
            0,
            locale === "ar" ? first.right - rect.right : rect.left - first.left
          )
        );
        if (!list.some(value => Math.abs(value - pos) < 1)) list.push(pos);
      });
      return list;
    };
    const animateTo = (target: number) => {
      if (animation) win.cancelAnimationFrame(animation);
      const from = offset;
      const begin = win.performance.now();
      const step = (now: number) => {
        const progress = Math.min(1, (now - begin) / 300);
        const eased = 1 - Math.pow(1 - progress, 3);
        offset = from + (target - from) * eased;
        apply(Math.round(offset * 100) / 100);
        if (progress < 1) animation = win.requestAnimationFrame(step);
        else {
          animation = 0;
          offset = target;
          apply(target);
        }
      };
      animation = win.requestAnimationFrame(step);
    };
    const move = (delta: number) => {
      const list = snaps();
      index = Math.max(0, Math.min(list.length - 1, index + delta));
      animateTo(list[index]);
    };
    const update = () => {
      const overflow = container.scrollWidth > viewport.clientWidth + 1;
      if (overflow && !controlsEl.parentNode)
        controlsSlot.replaceWith(controlsEl);
      if (!overflow && controlsEl.parentNode)
        controlsEl.replaceWith(controlsSlot);
      const list = snaps();
      if (!overflow) {
        index = 0;
        if (offset !== 0) {
          offset = 0;
          apply(0);
        }
        return;
      }
      index = Math.min(index, list.length - 1);
      if (Math.abs(list[index] - offset) > 1 && !animation) {
        offset = list[index];
        apply(offset);
      }
    };
    // Drag (Embla-style) with snap.
    let drag: { x: number; start: number; moved: boolean; id: number } | null =
      null;
    listen(viewport, "pointerdown", (event: PointerEvent) => {
      if (event.button !== 0 || !controlsEl.parentNode) return;
      drag = {
        x: event.clientX,
        start: offset,
        moved: false,
        id: event.pointerId,
      };
    });
    listen(win, "pointermove", (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = (event.clientX - drag.x) * (locale === "ar" ? 1 : -1);
      if (Math.abs(dx) > 5) drag.moved = true;
      if (!drag.moved) return;
      const list = snaps();
      const max = list[list.length - 1] ?? 0;
      offset = Math.max(-40, Math.min(max + 40, drag.start + dx));
      apply(offset);
    });
    listen(win, "pointerup", () => {
      if (!drag) return;
      const moved = drag.moved;
      drag = null;
      if (!moved) return;
      const list = snaps();
      let best = 0;
      list.forEach((value, i) => {
        if (Math.abs(value - offset) < Math.abs(list[best] - offset)) best = i;
      });
      index = best;
      animateTo(list[best]);
      const swallow = (event: Event) => {
        event.stopPropagation();
        event.preventDefault();
      };
      viewport.addEventListener("click", swallow, {
        capture: true,
        once: true,
      });
      win.setTimeout(
        () => viewport.removeEventListener("click", swallow, true),
        0
      );
    });
    if (ResizeObserverCtor) {
      const observer = new ResizeObserverCtor(() => update());
      observer.observe(viewport);
      observer.observe(container);
      cleanups.push(() => observer.disconnect());
    }
    cleanups.push(() => {
      if (animation) win.cancelAnimationFrame(animation);
    });
    carousels.push({ update, move, root });
  });

  /* ---------------- floating layers ---------------- */
  let tooltipEl: HTMLElement | null = null;
  let tooltipOwner: Element | null = null;
  const hideTooltip = () => {
    tooltipEl?.remove();
    tooltipEl = null;
    tooltipOwner = null;
  };
  const showTooltip = (
    trigger: Element,
    text: string,
    maxWidth: number,
    position: "top" | "left" | "right"
  ) => {
    hideTooltip();
    const el = parseFragment(
      doc,
      homeCoverageTooltipHtml({ text, maxWidth, position, top: 0, left: 0 })
    );
    el.style.visibility = "hidden";
    main.append(el);
    const rect = trigger.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const width = doc.documentElement.clientWidth;
    let top: number;
    let left: number;
    if (position === "top") {
      top = rect.top - box.height - 10;
      left = rect.left + (rect.width - box.width) / 2;
    } else {
      top = rect.top + (rect.height - box.height) / 2;
      left = position === "left" ? rect.left - box.width - 10 : rect.right + 10;
    }
    left = Math.max(5, Math.min(width - box.width - 5, left));
    top = Math.max(5, top);
    const inlineStart = locale === "ar" ? width - left - box.width : left;
    el.replaceWith(
      (tooltipEl = parseFragment(
        doc,
        homeCoverageTooltipHtml({
          text,
          maxWidth,
          position,
          top: Math.round(top),
          left: Math.round(inlineStart),
        })
      ))
    );
    tooltipOwner = trigger;
  };

  let floating: HTMLElement | null = null; // calendar menu or dropdown
  const closeFloating = () => {
    floating?.remove();
    floating = null;
  };

  /* ---------------- modals ---------------- */
  let modal: ModalState | null = null;
  const slotMarkers = new Map<number, Text>();
  const bodyOverflow = doc.body.style.overflow;
  const lockBody = (lock: boolean) => {
    doc.body.classList.toggle("ds-overflow-hidden", lock);
    doc.body.style.overflow = lock ? "hidden" : bodyOverflow;
  };
  const mountModal = (html: string, slot: number): HTMLElement => {
    const el = parseFragment(doc, html);
    main.append(el);
    const comment = slots[slot];
    if (comment?.parentNode && !slotMarkers.has(slot)) {
      const marker = doc.createTextNode("");
      comment.replaceWith(marker);
      slotMarkers.set(slot, marker);
    }
    lockBody(true);
    return el;
  };
  const closeModal = () => {
    if (!modal) return;
    closeFloating();
    hideTooltip();
    modal.el.remove();
    const marker = slotMarkers.get(modal.slot);
    if (marker && slots[modal.slot]) marker.replaceWith(slots[modal.slot]);
    slotMarkers.delete(modal.slot);
    modal = null;
    hoveredInput = -1;
    lockBody(false);
  };
  const swap = (html: string) => {
    if (!modal) return;
    const el = parseFragment(doc, html);
    modal.el.replaceWith(el);
    modal.el = el;
    applyInputHover();
  };
  /* BaseInput `onMouseover`/`onMouseout` toggle the content-after icon colour. */
  let hoveredInput = -1;
  const applyInputHover = () => {
    if (!modal) return;
    modal.el
      .querySelectorAll<HTMLElement>(".ds-base-input")
      .forEach((input, index) => {
        const color =
          index === hoveredInput ? INPUT_ICON_HOVER : INPUT_ICON_DEFAULT;
        input
          .querySelectorAll<SVGPathElement>(
            ".ds-base-input__content-after svg path"
          )
          .forEach(path => {
            const fill = path.getAttribute("fill");
            if (
              (fill === INPUT_ICON_DEFAULT || fill === INPUT_ICON_HOVER) &&
              fill !== color
            )
              path.setAttribute("fill", color);
          });
      });
  };
  const setInputHover = (target: Element, hovered: boolean) => {
    if (!modal) return;
    const input = target.closest(".ds-base-input");
    if (!input || !modal.el.contains(input)) return;
    const index = Array.from(
      modal.el.querySelectorAll(".ds-base-input")
    ).indexOf(input);
    hoveredInput = hovered ? index : -1;
    applyInputHover();
  };

  const injuryHtml = (m: Extract<ModalState, { kind: "injury" }>) =>
    homeInjuryPopupHtml(locale, m.injury, {
      limit: m.limit,
      count: m.count,
      removable:
        m.injury === "spouse"
          ? state.withSpouse
          : m.injury === "child"
            ? state.withChildren
            : false,
    });
  const openInjury = (injury: HomeInjuryKind) => {
    const limit =
      injury === "policyholder"
        ? resolvedPabSelfLimit(state)
        : injury === "spouse"
          ? (state.spouseLimit ?? 5e4)
          : (state.childrenLimit ?? 5e4);
    const slot = injury === "policyholder" ? 0 : injury === "spouse" ? 1 : 2;
    const draft = {
      kind: "injury" as const,
      injury,
      limit,
      count: state.countChildren,
      slot,
    };
    modal = {
      ...draft,
      el: mountModal(injuryHtml({ ...draft, el: doc.body }), slot),
    };
  };

  const domesticHtml = (m: Extract<ModalState, { kind: "domestic" }>) => {
    if (m.view === "amount")
      return homeDomesticAmountHtml(locale, m.amountDraft);
    if (m.view === "list")
      return homeDomesticListHtml(locale, {
        limit: m.limit,
        workers: state.workers,
        confirmIndex: m.confirmIndex,
      });
    return homeDomesticFormHtml(locale, {
      edit: m.view === "edit",
      form: m.form,
      errors: m.submitted ? homeWorkerFormErrors(locale, m.form) : {},
      open: null,
    });
  };
  const emptyWorkerForm = (): HomeWorkerFormState => ({
    first: "",
    family: "",
    dob: null,
    qid: "",
    expiry: null,
  });
  const openDomestic = () => {
    const limit = state.domesticLimit || 5e4;
    const draft = {
      kind: "domestic" as const,
      view: "list" as HomeDomesticView,
      limit,
      amountDraft: limit,
      confirmIndex: -1,
      editIndex: -1,
      form: emptyWorkerForm(),
      submitted: false,
      open: null,
      cursor: new Date(),
      slot: 3,
    };
    modal = {
      ...draft,
      el: mountModal(domesticHtml({ ...draft, el: doc.body }), 3),
    };
  };
  const workerCountChanged = () => {
    const count = state.workers.length;
    if (!state.withDomestic) return;
    if (!count) {
      setPabDomesticStaff(0, 1, false);
      return;
    }
    if (state.countWorkers !== count)
      setPabDomesticStaff(state.domesticLimit || 5e4, count, true);
  };

  const belongingsHtml = (m: Extract<ModalState, { kind: "belongings" }>) => {
    const limit = homeBelongingsLimit(cost, m.code);
    const items = state.items.filter(item => item.code === m.code);
    const enabled =
      m.code === HOME_ACCIDENTAL_CODE ? state.withAccidental : state.withItems;
    if (m.view === "list")
      return homeBelongingsListHtml(locale, {
        code: m.code,
        limit,
        items,
        enabled,
        confirmId: m.confirmId,
      });
    return homeItemFormHtml(locale, {
      edit: m.view === "edit",
      form: m.form,
      errors: m.submitted ? homeItemFormErrors(locale, m.form) : {},
      limitExceeded: itemLimitExceeded(m),
      limit,
      open: m.dropdown,
    });
  };
  const itemLimitExceeded = (
    m: Extract<ModalState, { kind: "belongings" }>
  ) => {
    const limit = homeBelongingsLimit(cost, m.code);
    const others = state.items
      .filter(item => item.code === m.code && item.id !== m.editId)
      .reduce((sum, item) => sum + item.value, 0);
    return others + costNumber(m.form.value) > limit;
  };
  const openBelongings = (code: HomeBelongingCode) => {
    const draft = {
      kind: "belongings" as const,
      code,
      view: "list" as const,
      editId: null,
      confirmId: null,
      form: { type: "", description: "", value: "" },
      submitted: false,
      dropdown: false,
      slot: code === HOME_ACCIDENTAL_CODE ? 4 : 5,
    };
    modal = {
      ...draft,
      el: mountModal(belongingsHtml({ ...draft, el: doc.body }), draft.slot),
    };
  };
  const rerender = () => {
    if (!modal) return;
    if (modal.kind === "injury") swap(injuryHtml(modal));
    else if (modal.kind === "domestic") swap(domesticHtml(modal));
    else swap(belongingsHtml(modal));
  };

  const dismissModal = () => {
    if (!modal) return;
    if (modal.kind === "belongings") {
      const code = modal.code;
      if (!state.items.some(item => item.code === code)) {
        if (code === HOME_ACCIDENTAL_CODE) state.withAccidental = false;
        else state.withItems = false;
      }
    }
    closeModal();
    renderPage();
  };

  /* ---------------- addon actions ---------------- */
  const addonAction = (id: HomeAddonId, action: string) => {
    if (action === "remove") {
      if (id === "cyber_security") state.withCyber = false;
      if (id === "political_violence") state.withPoliticalViolence = false;
      renderPage();
      return;
    }
    before = {
      selected: addonSelected(state, id),
      price: addonPricing(pricingNow(), id).addedPrice,
    };
    if (id === "cyber_security" || id === "political_violence") {
      if (id === "cyber_security") state.withCyber = true;
      else state.withPoliticalViolence = true;
      before = null;
      renderPage();
      showToast("added");
      return;
    }
    if (id === "spouse_injury") openInjury("spouse");
    else if (id === "child_injury") openInjury("child");
    else if (id === "domestic_staff_injury") openDomestic();
    else if (id === "accidental_damage") openBelongings(HOME_ACCIDENTAL_CODE);
    else openBelongings(HOME_ITEMS_CODE);
  };

  /* ---------------- worker form (DOM mutation) ---------------- */
  const workerInputs = () => {
    if (!modal || modal.kind !== "domestic") return null;
    const el = modal.el;
    return {
      first: el.querySelector<HTMLInputElement>(
        '[data-test="worker-first-name-input"]'
      ),
      family: el.querySelector<HTMLInputElement>(
        '[data-test="worker-family-name-input"]'
      ),
      dob: el.querySelector<HTMLInputElement>(
        '[data-test="worker-date-of-birth-input"] input'
      ),
      qid: el.querySelector<HTMLInputElement>(
        '[data-test="worker-qid-number-input"]'
      ),
      expiry: el.querySelector<HTMLInputElement>(
        '[data-test="worker-contract-expiry-date-input"] input'
      ),
    };
  };
  const syncWorkerErrors = () => {
    if (!modal || modal.kind !== "domestic" || !modal.submitted) return;
    const errors = homeWorkerFormErrors(locale, modal.form);
    const inputs = workerInputs();
    if (!inputs) return;
    (Object.keys(inputs) as HomeWorkerField[]).forEach(key => {
      const input = inputs[key];
      if (input) setInputError(input, errors[key] ?? null);
    });
  };
  const setCalendarOpen = (field: "dob" | "expiry" | null) => {
    if (!modal || modal.kind !== "domestic") return;
    const inputs = workerInputs();
    (["dob", "expiry"] as const).forEach(key => {
      const input = inputs?.[key];
      if (!input) return;
      const open = key === field;
      const wrapper = input.closest<HTMLElement>(".ds-base-input__wrapper");
      const errorClass = wrapper?.classList.contains(
        "ds-base-input__wrapper--error"
      );
      if (wrapper)
        wrapper.className = `ds-base-input__wrapper ds-base-input__wrapper--loading-overlay${open ? " ds-base-input__wrapper--focus" : ""}${errorClass ? " ds-base-input__wrapper--error" : ""}`;
      input.className = `ds-base-input__field ds-base-input__field--default text-medium${open ? " ds-base-input__field--placeholder" : ""} ds-base-input__field--is-ltr${open ? " ds-base-input__field--focus" : ""}`;
      input.setAttribute("placeholder", open ? "dd/mm/yyyy" : " ");
    });
    modal.open = field;
    closeFloating();
    if (field) {
      const selected = modal.form[field];
      const bounds = homeWorkerDateBounds(field);
      const base = selected ?? bounds.start;
      modal.cursor = new Date(base.getFullYear(), base.getMonth(), 1);
      renderCalendar();
    }
  };
  const renderCalendar = () => {
    if (!modal || modal.kind !== "domestic" || !modal.open) return;
    const field = modal.open;
    const input = workerInputs()?.[field];
    const anchor = input?.closest<HTMLElement>(".ds-base-input__wrapper");
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = doc.documentElement.clientWidth;
    const bounds = homeWorkerDateBounds(field);
    // Source xc() "bottom": inlineStart = left + (width - menuWidth) / 2, mirrored in RTL;
    // the menu wrap is `width: 100%; max-width: 448px` so its width is min(448, viewport).
    const menuWidth = Math.min(448, width);
    const centered = rect.left + (rect.width - menuWidth) / 2;
    const html = homeCoverageCalendarHtml({
      locale,
      cursor: modal.cursor,
      selected: modal.form[field],
      min: bounds.min,
      max: bounds.max,
      today: new Date(),
      top: Math.round(rect.bottom + 4 + win.scrollY),
      left: Math.round(
        locale === "ar" ? width - centered - menuWidth : centered + win.scrollX
      ),
      arrowLeft: rect.width >= 448 ? "50%" : `${Math.round(rect.width / 2)}px`,
    });
    const el = parseFragment(doc, html);
    if (floating) floating.replaceWith(el);
    else main.append(el);
    floating = el;
  };
  const pickDate = (date: Date) => {
    if (!modal || modal.kind !== "domestic" || !modal.open) return;
    const field = modal.open;
    modal.form[field] = date;
    const input = workerInputs()?.[field];
    if (input) {
      input.value = formatHomePolicyDate(date, locale);
      input.setAttribute("value", input.value);
    }
    setCalendarOpen(null);
    syncWorkerErrors();
  };

  /* ---------------- belongings form (DOM mutation) ---------------- */
  const itemFormEls = () => {
    if (!modal || modal.kind !== "belongings") return null;
    const el = modal.el;
    return {
      select: el.querySelector<HTMLElement>(".ds-base-select"),
      description: el.querySelector<HTMLInputElement>(
        '[data-test="belongings-item-description-input"]'
      ),
      value: el.querySelector<HTMLInputElement>(
        '[data-test="belongings-item-value-input"]'
      ),
      inputs: el.querySelector<HTMLElement>(".belongings-form__inputs"),
      submit: el.querySelector<HTMLButtonElement>(
        '[data-test="belongings-item-submit"]'
      ),
    };
  };
  const syncItemForm = () => {
    if (!modal || modal.kind !== "belongings" || modal.view === "list") return;
    const els = itemFormEls();
    if (!els) return;
    const errors = modal.submitted
      ? homeItemFormErrors(locale, modal.form)
      : {};
    if (els.select) {
      const html = selectFieldHtml(
        locale,
        modal.form,
        errors.type,
        modal.dropdown
      );
      if (els.select.outerHTML !== html) {
        els.select.replaceWith(parseFragment(doc, html));
        applyInputHover();
      }
    }
    if (els.description)
      setInputError(els.description, errors.description ?? null);
    if (els.value) setInputError(els.value, errors.value ?? null);
    const exceeded = itemLimitExceeded(modal);
    const last = els.inputs?.lastChild ?? null;
    const hasAlert =
      last instanceof HTMLElement && last.classList.contains("ds-alert");
    if (exceeded && !hasAlert && last)
      last.replaceWith(
        parseFragment(
          doc,
          homeItemLimitAlertHtml(locale, homeBelongingsLimit(cost, modal.code))
        )
      );
    if (!exceeded && hasAlert && last) last.replaceWith(doc.createComment(""));
    if (els.submit) {
      if (exceeded) els.submit.setAttribute("disabled", "");
      else els.submit.removeAttribute("disabled");
    }
  };
  const toggleDropdown = (open: boolean) => {
    if (!modal || modal.kind !== "belongings") return;
    modal.dropdown = open;
    closeFloating();
    syncItemForm();
    if (!open) return;
    const select = itemFormEls()?.select;
    const anchor = select?.querySelector<HTMLElement>(
      ".ds-base-input__wrapper"
    );
    if (!select || !anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = doc.documentElement.clientWidth;
    const el = parseFragment(
      doc,
      homeItemDropdownHtml(locale, {
        selected: modal.form.type,
        width: Math.round(select.getBoundingClientRect().width),
        top: Math.round(rect.bottom + 4 + win.scrollY),
        left: Math.round(locale === "ar" ? width - rect.right : rect.left),
      })
    );
    main.append(el);
    floating = el;
  };

  /* ---------------- modal click routing ---------------- */
  const onModalClick = (target: Element, event: MouseEvent) => {
    if (!modal) return;
    const dt =
      target.closest<HTMLElement>("[data-test]")?.getAttribute("data-test") ??
      "";
    if (
      target.closest(".ds-modal__close-btn") ||
      target.closest(".ds-modal__backdrop")
    ) {
      dismissModal();
      return;
    }
    if (modal.kind === "injury") {
      const m = modal;
      const option = target.closest<HTMLElement>(".option-card");
      if (option) {
        m.limit = Number(option.getAttribute("data-test")?.split("-").pop());
        rerender();
        return;
      }
      if (dt === "injury-popup-counter-decrease" && m.count > 1) {
        m.count -= 1;
        rerender();
        return;
      }
      if (dt === "injury-popup-counter-increase" && m.count < MAX_CHILDREN) {
        m.count += 1;
        rerender();
        return;
      }
      if (dt === "injury-popup-remove") {
        if (m.injury === "spouse") setPabSpouse(0, false);
        if (m.injury === "child") setPabChildren(0, 1, false);
        closeModal();
        renderPage();
        return;
      }
      if (dt === "injury-popup-save") {
        if (m.injury === "policyholder") {
          setPabSelfCoverageLimit(m.limit);
          closeModal();
          notifySaved(
            state.withPabSelf,
            pricingNow().policyholderInjury.addedPrice
          );
        } else if (m.injury === "spouse") {
          setPabSpouse(m.limit, true);
          closeModal();
          notifySaved(state.withSpouse, pricingNow().spouseInjury.addedPrice);
        } else {
          setPabChildren(m.limit, m.count, true);
          closeModal();
          notifySaved(state.withChildren, pricingNow().childInjury.addedPrice);
        }
        renderPage();
      }
      return;
    }
    if (modal.kind === "domestic") {
      const m = modal;
      if (target.closest(".back-btn")) {
        m.view = "list";
        m.confirmIndex = -1;
        setCalendarOpen(null);
        rerender();
        return;
      }
      if (dt === "domestic-staff-amount") {
        m.view = "amount";
        m.amountDraft = m.limit;
        rerender();
        return;
      }
      if (m.view === "amount") {
        const option = target.closest<HTMLElement>(".option-card");
        if (option) {
          m.amountDraft = Number(
            option.getAttribute("data-test")?.split("-").pop()
          );
          rerender();
          return;
        }
        if (dt === "domestic-staff-amount-save") {
          m.limit = m.amountDraft;
          m.view = "list";
          rerender();
        }
        return;
      }
      if (
        dt === "domestic-staff-add-worker" ||
        dt === "domestic-staff-list-add-worker"
      ) {
        if (state.workers.length >= MAX_WORKERS) return;
        m.view = "add";
        m.form = emptyWorkerForm();
        m.submitted = false;
        m.editIndex = -1;
        rerender();
        return;
      }
      const li = target.closest<HTMLElement>(".domestic-staff__worker");
      const index = li
        ? Array.from(li.parentElement?.children ?? []).indexOf(li)
        : -1;
      if (dt === "worker-item-edit" && index >= 0) {
        const worker = state.workers[index];
        m.view = "edit";
        m.editIndex = index;
        m.submitted = false;
        m.form = {
          first: worker.firstName,
          family: worker.familyName,
          dob: worker.dob,
          qid: worker.qid,
          expiry: worker.contractExpiry,
        };
        rerender();
        return;
      }
      if (dt === "worker-item-remove" && index >= 0) {
        m.confirmIndex = index;
        rerender();
        return;
      }
      if (dt === "worker-item-remove-cancel") {
        m.confirmIndex = -1;
        rerender();
        return;
      }
      if (dt === "worker-item-remove-confirm-btn" && index >= 0) {
        state.workers.splice(index, 1);
        m.confirmIndex = -1;
        workerCountChanged();
        rerender();
        renderPage();
        return;
      }
      if (dt === "domestic-staff-remove-addon") {
        setPabDomesticStaff(0, 1, false);
        closeModal();
        renderPage();
        return;
      }
      if (dt === "domestic-staff-save") {
        setPabDomesticStaff(m.limit, state.workers.length, true);
        closeModal();
        notifySaved(
          state.withDomestic,
          pricingNow().domesticStaffInjury.addedPrice
        );
        renderPage();
        return;
      }
      const calendar = target.closest<HTMLElement>(".ds-base-calendar");
      if (calendar && (m.view === "add" || m.view === "edit")) {
        const field =
          calendar.getAttribute("data-test") === "worker-date-of-birth-input"
            ? "dob"
            : "expiry";
        if (m.open !== field) setCalendarOpen(field);
        calendar.querySelector("input")?.focus();
        return;
      }
      if (dt === "domestic-staff-worker-save") {
        event.preventDefault();
        submitWorker();
      }
      return;
    }
    // belongings
    const m = modal;
    if (target.closest(".addon-modal__back-btn")) {
      m.view = "list";
      m.dropdown = false;
      closeFloating();
      rerender();
      return;
    }
    if (
      dt === "belongings-empty-add-item" ||
      dt === "belongings-list-add-item"
    ) {
      m.view = "add";
      m.editId = null;
      m.form = { type: "", description: "", value: "" };
      m.submitted = false;
      rerender();
      return;
    }
    const row = /^belongings-item-(\d+)-(edit|delete)$/.exec(dt);
    if (row) {
      const id = Number(row[1]);
      if (row[2] === "delete") {
        m.confirmId = id;
        rerender();
        return;
      }
      const item = state.items.find(entry => entry.id === id);
      if (!item) return;
      m.view = "edit";
      m.editId = id;
      m.submitted = false;
      m.form = {
        type: item.type,
        description: item.description,
        value: formatHomeAmount(item.value),
      };
      rerender();
      return;
    }
    const actions = target.closest(".remove-window__actions");
    if (actions) {
      const buttonEl = target.closest("button");
      const position = buttonEl
        ? Array.from(actions.children).indexOf(buttonEl)
        : -1;
      if (position === 0) m.confirmId = null;
      if (position === 1 && m.confirmId !== null) {
        const id = m.confirmId;
        state.items = state.items.filter(item => item.id !== id);
        m.confirmId = null;
        renderPage();
      }
      rerender();
      return;
    }
    if (dt === "belongings-popup-remove") {
      if (m.code === HOME_ACCIDENTAL_CODE) state.withAccidental = false;
      else state.withItems = false;
      closeModal();
      renderPage();
      return;
    }
    if (dt === "belongings-popup-save") {
      if (m.code === HOME_ACCIDENTAL_CODE) state.withAccidental = true;
      else state.withItems = true;
      const id: HomeAddonId =
        m.code === HOME_ACCIDENTAL_CODE
          ? "accidental_damage"
          : "items_you_carry";
      closeModal();
      notifySaved(true, addonPricing(pricingNow(), id).addedPrice);
      renderPage();
      return;
    }
    if (target.closest(".ds-base-select")) {
      toggleDropdown(!m.dropdown);
      return;
    }
    if (dt === "belongings-item-submit") {
      m.submitted = true;
      const errors = homeItemFormErrors(locale, m.form);
      syncItemForm();
      if (Object.keys(errors).length || itemLimitExceeded(m)) return;
      const value = costNumber(m.form.value);
      if (m.view === "edit" && m.editId !== null) {
        const item = state.items.find(entry => entry.id === m.editId);
        if (item)
          Object.assign(item, {
            type: m.form.type,
            description: m.form.description,
            value,
          });
      } else {
        state.items.push({
          id: nextItemId++,
          code: m.code,
          type: m.form.type,
          description: m.form.description,
          value,
        });
      }
      m.view = "list";
      m.editId = null;
      rerender();
      renderPage();
    }
  };

  const submitWorker = () => {
    if (!modal || modal.kind !== "domestic") return;
    const m = modal;
    m.submitted = true;
    const errors = homeWorkerFormErrors(locale, m.form);
    syncWorkerErrors();
    if (Object.keys(errors).length) return;
    const worker: HomeWorker = {
      firstName: m.form.first.trim(),
      familyName: m.form.family.trim(),
      dob: m.form.dob as Date,
      qid: m.form.qid,
      contractExpiry: m.form.expiry as Date,
    };
    if (m.view === "edit" && m.editIndex >= 0)
      state.workers[m.editIndex] = worker;
    else state.workers.push(worker);
    setCalendarOpen(null);
    m.view = "list";
    m.editIndex = -1;
    workerCountChanged();
    rerender();
    renderPage();
  };

  /* ---------------- global handlers ---------------- */
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    // Floating layers first.
    if (floating && floating.contains(target)) {
      event.preventDefault();
      if (modal?.kind === "domestic") {
        const nav = target.closest<HTMLButtonElement>("[data-dp-element]");
        if (nav) {
          const kind = nav.getAttribute("data-dp-element");
          if (nav.getAttribute("aria-disabled") === "true") return;
          if (kind === "action-prev" || kind === "action-next") {
            modal.cursor = new Date(
              modal.cursor.getFullYear(),
              modal.cursor.getMonth() + (kind === "action-next" ? 1 : -1),
              1
            );
            renderCalendar();
          }
          return;
        }
        const cell = target.closest<HTMLElement>(".dp__calendar_item");
        if (cell && cell.getAttribute("aria-disabled") !== "true") {
          const iso = (cell.id || "").replace(/^dp-/, "");
          const [y, mo, d] = iso.split("-").map(Number);
          if (y && cell.querySelector(".ds-base-calendar-menu-day"))
            pickDate(new Date(y, mo - 1, d));
        }
        return;
      }
      if (modal?.kind === "belongings") {
        const option = target.closest<HTMLElement>(".ds-dropdown-option");
        if (option) {
          const index = Number(
            option.getAttribute("data-test")?.split("-").pop()
          );
          modal.form.type = HOME_ITEM_TYPE_CODES[index] ?? "";
          toggleDropdown(false);
        }
      }
      return;
    }
    if (
      tooltipEl &&
      tooltipOwner &&
      !tooltipOwner.contains(target) &&
      !tooltipEl.contains(target)
    )
      hideTooltip();
    if (modal && modal.el.contains(target)) {
      if (
        floating &&
        !target.closest(".ds-base-calendar") &&
        !target.closest(".ds-base-select")
      ) {
        if (modal.kind === "domestic") setCalendarOpen(null);
        if (modal.kind === "belongings") toggleDropdown(false);
      }
      onModalClick(target, event);
      return;
    }
    if (modal) return;
    // Page.
    const info = target.closest(".addon-card__info-icon");
    if (info) {
      if (tooltipOwner === info) hideTooltip();
      else showTooltip(info, t.cyberTooltip, 286, "top");
      return;
    }
    const tab = target.closest<HTMLElement>('[data-test^="coverage-tabs-"]');
    if (tab) {
      const index = Number(tab.getAttribute("data-test")?.split("-").pop());
      const type = HOME_COVERAGE_TYPES[index];
      if (type && type !== state.coverageType) {
        state.coverageType = type;
        renderPage();
      }
      return;
    }
    if (target.closest('[data-test="tenant_policyholder-edit"]')) {
      event.preventDefault();
      before = {
        selected: state.withPabSelf,
        price: pricingNow().policyholderInjury.addedPrice,
      };
      openInjury("policyholder");
      return;
    }
    const action = target.closest<HTMLElement>(".addon-card__action");
    if (action) {
      event.preventDefault();
      const match = /^(.+)-(select|edit|remove)$/.exec(
        action.getAttribute("data-test") ?? ""
      );
      if (match) addonAction(match[1] as HomeAddonId, match[2]);
      return;
    }
    const carouselBtn = target.closest<HTMLElement>(".addon-carousel__btn");
    if (carouselBtn) {
      const carousel = carousels.find(entry =>
        entry.root.contains(carouselBtn)
      );
      const buttons = Array.from(carouselBtn.parentElement?.children ?? []);
      carousel?.move(buttons.indexOf(carouselBtn) === 0 ? -1 : 1);
      return;
    }
    if (target.closest(".insurance-details__price-cta")) {
      event.preventDefault();
      main
        .querySelector(".addons-stack")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (target.closest(".coverage-toast .ds-alert__close button")) {
      hideToast();
      return;
    }
    if (target.closest(".base-card__header .back-btn")) {
      event.preventDefault();
      context.navigate(`/${locale}/${backRoute}`);
      return;
    }
    if (target.closest(".insurance-details__footer button")) {
      event.preventDefault();
      context.navigate(`/${locale}/${HOME_TENANT_QUOTE_ROUTE}`);
    }
  };

  const onInput = (event: Event) => {
    const input = event.target;
    if (
      !(input instanceof HTMLInputElement) ||
      !modal ||
      !modal.el.contains(input)
    )
      return;
    // The source BaseInput reflects the current value into the `value` attribute.
    const mirror = () => {
      if (input.getAttribute("value") !== input.value)
        input.setAttribute("value", input.value);
    };
    if (modal.kind === "domestic") {
      const dt = input.getAttribute("data-test");
      const calendar = input.closest<HTMLElement>(".ds-base-calendar");
      if (
        dt === "worker-first-name-input" ||
        dt === "worker-family-name-input"
      ) {
        const clean = sanitizeHomeWorkerName(input.value);
        if (clean !== input.value) input.value = clean;
        if (dt === "worker-first-name-input") modal.form.first = clean;
        else modal.form.family = clean;
      } else if (dt === "worker-qid-number-input") {
        const clean = input.value.replace(/\D/g, "").slice(0, 11);
        if (clean !== input.value) input.value = clean;
        modal.form.qid = clean;
      } else if (calendar) {
        const field =
          calendar.getAttribute("data-test") === "worker-date-of-birth-input"
            ? "dob"
            : "expiry";
        const clean = input.value.replace(/[^\d/]/g, "").slice(0, 10);
        if (clean !== input.value) input.value = clean;
        const typed = parseHomeTypedDate(clean);
        const bounds = homeWorkerDateBounds(field);
        if (
          typed &&
          typed >= bounds.min &&
          (!bounds.max || typed <= bounds.max)
        ) {
          modal.form[field] = typed;
          modal.cursor = new Date(typed.getFullYear(), typed.getMonth(), 1);
          if (modal.open === field) renderCalendar();
        } else if (!clean) {
          modal.form[field] = null;
        }
      }
      mirror();
      syncWorkerErrors();
      return;
    }
    if (modal.kind === "belongings") {
      const dt = input.getAttribute("data-test");
      if (dt === "belongings-item-description-input")
        modal.form.description = input.value.slice(0, 240);
      if (dt === "belongings-item-value-input") {
        const formatted = formatValueInput(input.value);
        if (formatted !== input.value) {
          input.value = formatted;
          input.setSelectionRange(formatted.length, formatted.length);
        }
        modal.form.value = formatted;
      }
      mirror();
      syncItemForm();
    }
  };
  const onFocusIn = (event: FocusEvent) => {
    const input = event.target;
    if (
      !(input instanceof HTMLInputElement) ||
      !modal ||
      !modal.el.contains(input)
    )
      return;
    if (input.closest(".ds-base-calendar") || input.closest(".ds-base-select"))
      return;
    input
      .closest(".ds-base-input__wrapper")
      ?.classList.add("ds-base-input__wrapper--focus");
    input.classList.add("ds-base-input__field--focus");
  };
  const onFocusOut = (event: FocusEvent) => {
    const input = event.target;
    if (
      !(input instanceof HTMLInputElement) ||
      !modal ||
      !modal.el.contains(input)
    )
      return;
    if (input.closest(".ds-base-calendar") || input.closest(".ds-base-select"))
      return;
    input
      .closest(".ds-base-input__wrapper")
      ?.classList.remove("ds-base-input__wrapper--focus");
    input.classList.remove("ds-base-input__field--focus");
  };
  const onSubmit = (event: Event) => {
    if (
      !modal ||
      !(event.target instanceof Element) ||
      !modal.el.contains(event.target)
    )
      return;
    event.preventDefault();
    if (modal.kind === "domestic") submitWorker();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      if (floating) {
        if (modal?.kind === "domestic") setCalendarOpen(null);
        else if (modal?.kind === "belongings") toggleDropdown(false);
        return;
      }
      if (modal) dismissModal();
      return;
    }
    if (event.key === "Enter" && !modal) {
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest(".base-card__header .back-btn")
      ) {
        event.preventDefault();
        context.navigate(`/${locale}/${backRoute}`);
      }
    }
  };
  const onPointerDown = (event: PointerEvent) => {
    const target = event.target;
    if (!(target instanceof Node) || !floating) return;
    if (floating.contains(target)) return;
    const element = target instanceof Element ? target : target.parentElement;
    if (
      element?.closest(".ds-base-calendar") ||
      element?.closest(".ds-base-select")
    )
      return;
    if (modal?.kind === "domestic") setCalendarOpen(null);
    if (modal?.kind === "belongings") toggleDropdown(false);
  };
  const onScroll = () => {
    if (tooltipEl) hideTooltip();
  };
  const onMouseOver = (event: MouseEvent) => {
    const target = event.target;
    if (target instanceof Element) setInputHover(target, true);
    if (!(target instanceof Element) || !modal || modal.kind !== "belongings")
      return;
    const trigger = target.closest(".ds-tooltip");
    if (trigger && trigger !== tooltipOwner)
      showTooltip(
        trigger,
        t.descriptionTooltip,
        250,
        locale === "ar" ? "left" : "right"
      );
  };
  const onMouseOut = (event: MouseEvent) => {
    const target = event.target;
    if (target instanceof Element) setInputHover(target, false);
    if (!(target instanceof Element) || !tooltipOwner) return;
    const trigger = target.closest(".ds-tooltip");
    const related = event.relatedTarget;
    if (
      trigger &&
      trigger === tooltipOwner &&
      !(related instanceof Node && trigger.contains(related))
    )
      hideTooltip();
  };

  listen(main, "click", onClick);
  listen(main, "input", onInput);
  listen(main, "focusin", onFocusIn);
  listen(main, "focusout", onFocusOut);
  listen(main, "submit", onSubmit);
  listen(main, "mouseover", onMouseOver);
  listen(main, "mouseout", onMouseOut);
  listen(doc, "keydown", onKey);
  listen(doc, "pointerdown", onPointerDown, true);
  listen(doc, "scroll", onScroll, { capture: true, passive: true });

  renderPage();
  win.requestAnimationFrame(() =>
    carousels.forEach(carousel => carousel.update())
  );

  return () => {
    cleanups.forEach(cleanup => cleanup());
    timers.forEach(timer => win.clearTimeout(timer));
    if (modal) closeModal();
    hideTooltip();
    closeFloating();
    hideToast();
  };
}

/** Install the coverage controls when `root` hosts the coverage capture. */
export function installHomeCoverageControls(
  root: HTMLElement,
  context: ProductControlContext
): Cleanup | null {
  const route = context.route.split(/[?#]/)[0].replace(/^\/+/, "");
  if (route !== HOME_COVERAGE_ROUTE) return null;
  const main = root.matches(HOME_PROPERTY_ROOT_SELECTOR)
    ? root
    : root.querySelector<HTMLElement>(HOME_PROPERTY_ROOT_SELECTOR);
  if (!main) return null;
  return installHomeCoverage(main, context);
}

/**
 * Building blocks shared with the quote step (`home-quote.ts`): the quote is
 * the next page of the same source flow and reuses the coverage RAM, source
 * input markup, error list and pricing.
 */
export const homeCoverageShared = {
  S,
  CAPTURED_COST,
  GUESTS_LIMIT,
  INPUT_ICON_DEFAULT,
  INPUT_ICON_HOVER,
  button,
  costNumber,
  errorsList,
  escapeHtml,
  parseFragment,
  resolvedPabSelfLimit,
  setInputError,
  texts,
};
