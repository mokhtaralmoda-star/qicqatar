/**
 * RAM-only drafts of the «Cover details» steps of the business shield flow
 * (b2b.qic.online/en/bs-inquiry/coverage/<route>). Nothing here touches
 * storage, the URL or the network; it only lets Back / Continue keep what was
 * typed during the page session.
 */
export type BusinessCoverPageState = {
  /** data-test -> value of every text input / textarea of the page. */
  fields: Record<string, string>;
  /** radio group name -> "yes" | "no". */
  radios: Record<string, string>;
  /** data-test -> checked. */
  checks: Record<string, boolean>;
  /** Money page: number of safes. */
  safes?: number;
};

export type BusinessPropertyItem = { d: string; v: string };

export type BusinessPropertyDraft = {
  address: string;
  occupancy: string;
  age: string;
  building: string;
  furniture: string;
  stock: BusinessPropertyItem[];
  other: BusinessPropertyItem[];
  hazards: "" | "yes" | "no";
  cctv: "" | "yes" | "no";
  noc: "" | "yes" | "no";
  guards: number;
  /** One flag per fire protection system (8). */
  fire: boolean[];
  /** Saved properties collapse to a list row. */
  saved: boolean;
  open: boolean;
};

export type BusinessSafeDraft = {
  brand: string;
  model: string;
  year: string;
  type: string;
  different: boolean;
  location: string;
};

let pages: Record<string, BusinessCoverPageState> = {};
let properties: BusinessPropertyDraft[] = [];
let propertyTab: 0 | 1 = 0;
let safes: BusinessSafeDraft[] = [];
let lead = false;

export const BUSINESS_FIRE_SYSTEM_COUNT = 8;

export function emptyBusinessProperty(
  occupancy: string
): BusinessPropertyDraft {
  return {
    address: "",
    occupancy,
    age: "",
    building: "",
    furniture: "",
    stock: [],
    other: [],
    hazards: "",
    cctv: "",
    noc: "",
    guards: 0,
    fire: Array.from({ length: BUSINESS_FIRE_SYSTEM_COUNT }, () => false),
    saved: false,
    open: true,
  };
}

export function emptyBusinessSafe(): BusinessSafeDraft {
  return {
    brand: "",
    model: "",
    year: "",
    type: "",
    different: false,
    location: "",
  };
}

export function businessCoverPage(
  route: string
): BusinessCoverPageState | null {
  return pages[route] ?? null;
}

export function saveBusinessCoverPage(
  route: string,
  state: BusinessCoverPageState
): void {
  pages = { ...pages, [route]: state };
}

export function businessProperties(): BusinessPropertyDraft[] {
  return properties;
}

export function setBusinessProperties(next: BusinessPropertyDraft[]): void {
  properties = next;
}

export function businessPropertyTab(): 0 | 1 {
  return propertyTab;
}

export function setBusinessPropertyTab(tab: 0 | 1): void {
  propertyTab = tab;
}

export function businessSafes(): BusinessSafeDraft[] {
  return safes;
}

export function setBusinessSafes(next: BusinessSafeDraft[]): void {
  safes = next;
}

/** Company turnover above the limit: the source skips the covers and goes to «result». */
export function businessLeadMode(): boolean {
  return lead;
}

export function setBusinessLeadMode(value: boolean): void {
  lead = value;
}

export function resetBusinessCover(): void {
  pages = {};
  properties = [];
  propertyTab = 0;
  safes = [];
  lead = false;
}
