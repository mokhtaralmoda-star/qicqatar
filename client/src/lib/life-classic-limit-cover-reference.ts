import {
  lifeClassicCoverageCopy,
  type LifeClassicCoverageLocale,
} from "./life-classic-coverage-markup";
import type {
  LifeClassicReferenceLimit,
  LifeClassicReferencePlan,
} from "./life-classic-reference-flow";

export type LifeClassicLimitCoverRow = {
  name: string;
  description: string;
  amount: number;
};

export type LifeClassicLimitOption = {
  /** Total cover limit shown in the row title and More subtitle. */
  coverage: number;
  /** Row price, QAR. */
  price: number;
};

/**
 * Limits page rows per plan. Plus: original Arabic Plus limits screenshot.
 * Classic: original Arabic Classic limits screenshot (2026-11-27):
 * 150,000/345, 300,000/655 (recommended), 450,000/980, 600,000/1,325.
 * Static references only, never a live quote or calculator.
 */
export const lifeClassicLimitOptions: Readonly<
  Record<
    LifeClassicReferencePlan,
    Readonly<Record<LifeClassicReferenceLimit, LifeClassicLimitOption>>
  >
> = {
  plus: {
    basic: { coverage: 652000, price: 438 },
    plus: { coverage: 1502500, price: 763 },
    ideal: { coverage: 2503000, price: 1120 },
    full: { coverage: 4553500, price: 1844 },
  },
  classic: {
    basic: { coverage: 150000, price: 345 },
    plus: { coverage: 300000, price: 655 },
    ideal: { coverage: 450000, price: 980 },
    full: { coverage: 600000, price: 1325 },
  },
};

/**
 * Amounts and cover order read from the four original Arabic Plus More dialogs.
 * Arabic names/descriptions match the public QIC dictionary verbatim. English
 * uses its paired QIC dictionary entries, not a generated translation.
 */
const observedPlusAmounts: Readonly<Record<string, readonly number[]>> = {
  "652000": [150000, 2000, 100000, 100000, 300000],
  "1502500": [300000, 2500, 200000, 200000, 800000],
  "2503000": [400000, 3000, 300000, 300000, 1500000],
  "4553500": [750000, 3500, 400000, 400000, 3000000],
};

/**
 * Classic More dialog: two covers, accidental then natural loss of life.
 * 150,000 → 100,000 + 50,000 is read from the original Classic Basic dialog.
 * The other three keep the same observed 2:1 split of their totals; they are
 * a local reference until their original dialogs are compared.
 */
const classicAmounts: Readonly<Record<string, readonly number[]>> = {
  "150000": [35000, 500, 25000, 25000, 64500],
  "300000": [70000, 1000, 45000, 45000, 139000],
  "450000": [105000, 1500, 70000, 70000, 203500],
  "600000": [140000, 2000, 90000, 90000, 278000],
};

// The source More order is not the order of the public comparison table.
const observedPlusCopyOrder = [0, 2, 3, 1, 4] as const;
const classicCopyOrder = [0, 2, 3, 1, 4] as const;

export function lifeClassicLimitCoverRows(
  locale: LifeClassicCoverageLocale,
  maximum: string,
  plan: LifeClassicReferencePlan
): readonly LifeClassicLimitCoverRow[] | null {
  const table = plan === "plus" ? observedPlusAmounts : classicAmounts;
  const order = plan === "plus" ? observedPlusCopyOrder : classicCopyOrder;
  if (!Object.prototype.hasOwnProperty.call(table, maximum)) return null;
  const amounts = table[maximum];
  return order.map((copyIndex, index) => {
    const copy = lifeClassicCoverageCopy[locale].rows[copyIndex];
    return {
      name: copy.title ?? "",
      description: copy.description,
      amount: amounts[index],
    };
  });
}
