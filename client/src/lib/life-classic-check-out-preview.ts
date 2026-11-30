export type LifeClassicCheckOutLocale = "ar" | "en";

/** The current local beneficiary only; no policyholder, KYC, files, or payment data. */
export interface LifeClassicCheckOutBeneficiaryPreview {
  gender: "1" | "2";
  fullName: string;
  dob: string;
  qid: string;
  relation: string;
  countryOfResidence: string;
  nationality: string;
  phone: string;
  email: string;
}

type PendingPreview = {
  locale: LifeClassicCheckOutLocale;
  expiresAt: number;
  value: LifeClassicCheckOutBeneficiaryPreview;
};

let pending: PendingPreview | null = null;
let expiry: ReturnType<typeof setTimeout> | null = null;
const lifetimeMs = 30_000;

export function clearLifeClassicCheckOutPreview(): void {
  if (expiry) clearTimeout(expiry);
  expiry = null;
  pending = null;
}

/** One local route handoff; the browser URL and persistent storage remain untouched. */
export function stageLifeClassicCheckOutPreview(
  locale: LifeClassicCheckOutLocale,
  value: LifeClassicCheckOutBeneficiaryPreview
): void {
  clearLifeClassicCheckOutPreview();
  pending = { locale, expiresAt: Date.now() + lifetimeMs, value: { ...value } };
  expiry = setTimeout(clearLifeClassicCheckOutPreview, lifetimeMs);
}

/** Read once on the matching locale's checkout; stale or cross-locale handoffs are discarded. */
export function consumeLifeClassicCheckOutPreview(
  locale: LifeClassicCheckOutLocale
): LifeClassicCheckOutBeneficiaryPreview | null {
  const current = pending;
  clearLifeClassicCheckOutPreview();
  return current && current.locale === locale && current.expiresAt > Date.now()
    ? current.value
    : null;
}
