import { resetBusinessCover } from "./cover-store";
/**
 * RAM-only draft shared by the business-shield landing form and the
 * «Company details» step. Nothing here touches storage, the URL or the
 * network: the source prefills the step from query-string values, the local
 * copy keeps the same values in module memory for the page session.
 */
export type BusinessDetailsDraft = {
  companyName: string;
  /** English option name as used by the source select (e.g. "Shops"). */
  businessType: string;
  poBox: string;
  officeAddress: string;
  /** ISO yyyy-mm-dd or "". */
  establishment: string;
  /** Digits only. */
  turnover: string;
  email: string;
  /** Eight local digits (without +974). */
  phone: string;
  marketing: boolean;
};

const EMPTY: BusinessDetailsDraft = {
  companyName: "",
  businessType: "",
  poBox: "",
  officeAddress: "",
  establishment: "",
  turnover: "",
  email: "",
  phone: "",
  marketing: false,
};

let draft: BusinessDetailsDraft = { ...EMPTY };

export function businessDetailsDraft(): Readonly<BusinessDetailsDraft> {
  return draft;
}

export function saveBusinessDetailsDraft(
  patch: Partial<BusinessDetailsDraft>
): void {
  draft = { ...draft, ...patch };
}

/** Landing «متابعة» seeds the step; a fresh visit starts from these values. */
export function seedBusinessDetailsDraft(
  seed: Partial<BusinessDetailsDraft>
): void {
  draft = { ...EMPTY, ...seed };
  resetBusinessCoverage();
}

export function resetBusinessDetailsDraft(): void {
  draft = { ...EMPTY };
  resetBusinessCoverage();
}

/** Coverage / add-on selection of the «Covers & add-ons» steps (RAM only). */
export const BUSINESS_REQUIRED_COVERAGE = "property-all-risk";
const DEFAULT_COVERAGE = [BUSINESS_REQUIRED_COVERAGE, "cyber"] as const;
let coverage: string[] = [...DEFAULT_COVERAGE];
let addons: string[] = [];
export function businessCoverageSelection(): readonly string[] {
  return coverage;
}
export function businessAddonSelection(): readonly string[] {
  return addons;
}
export function toggleBusinessCoverage(key: string): void {
  if (key === BUSINESS_REQUIRED_COVERAGE) return;
  coverage = coverage.includes(key)
    ? coverage.filter(item => item !== key)
    : [...coverage, key];
}
export function toggleBusinessAddon(key: string): void {
  addons = addons.includes(key)
    ? addons.filter(item => item !== key)
    : [...addons, key];
}
export function resetBusinessCoverage(): void {
  coverage = [...DEFAULT_COVERAGE];
  addons = [];
  resetBusinessCover();
}
