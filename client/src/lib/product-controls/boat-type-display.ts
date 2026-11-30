import { boatDetailStep } from "./boat-details-routes";

type Locale = "ar" | "en";
type Material = "aluminium" | "fiber-glass" | "steel" | "wooden";

// Display keys only, never provider codes. Source material order differs by locale.
const materialOrder: Record<Locale, readonly Material[]> = {
  ar: ["aluminium", "fiber-glass", "wooden", "steel"],
  en: ["aluminium", "fiber-glass", "steel", "wooden"],
};
let selected: { locale: Locale; material: Material } | null = null;

/** Stateless public route labels, not the provider's material-filtered catalogue. */
export const BOAT_PUBLIC_TYPE_LABELS: Record<Locale, readonly string[]> = {
  ar: [
    "House Boat",
    "الزوارق",
    "جت سكي",
    "زورق سريع",
    "سنتر كونسول",
    "قارب ألومنيوم",
    "كادي كابين",
    "لنج - ألياف زجاجية",
    "لنج - خشبي",
    "مركب شراعي خشبي",
    "يخت",
    "يخت سريع",
    "يخت شراعي",
    "يخت صيد ترفيهي",
    "يخت عائم",
  ],
  en: [
    "Aluminium Boat",
    "Center Console",
    "Cuddy Cabin",
    "House Boat",
    "Jet Ski",
    "Jet boat",
    "Launch – Fiber Glass",
    "Launch – Wooden",
    "Pontoon Boat",
    "Power Boat",
    "Recreational Fishing",
    "Sailing Yacht",
    "Skiffs",
    "Wooden Dhow",
    "Yacht",
  ],
};

// Exact ordered visible AR screenshot. The attachment is not loaded by the app.
export const BOAT_FIBER_GLASS_REFERENCE_AR = [
  "House Boat",
  "الزوارق",
  "جت سكي",
  "زورق سريع",
  "سنتر كونسول",
  "كادي كابين",
  "لنج - ألياف زجاجية",
  "يخت",
  "يخت سريع",
  "يخت شراعي",
  "يخت صيد ترفيهي",
] as const;
// English public-label counterpart only, not a verified service-filter response.
const fiberGlassCounterpartEN = [
  "Center Console",
  "Cuddy Cabin",
  "House Boat",
  "Jet Ski",
  "Jet boat",
  "Launch – Fiber Glass",
  "Power Boat",
  "Recreational Fishing",
  "Sailing Yacht",
  "Skiffs",
  "Yacht",
] as const;

export function rememberBoatMaterialDisplay(
  locale: Locale,
  index: string
): void {
  const material = /^[0-3]$/.test(index)
    ? materialOrder[locale][Number(index)]
    : null;
  selected = material ? { locale, material } : null;
}

/** Keep the same-language native chain; exit or language clears the display key. */
export function syncBoatTypeDisplayRoute(path: string): void {
  const clean = path.split(/[?#]/, 1)[0] ?? "";
  const match = clean.match(/^\/(ar|en)\/boat-yacht-insurance\/(.+?)\/?$/);
  const inFlow =
    match &&
    (["boat-material", "boat-type", "boat-speed"].includes(match[2]!) ||
      boatDetailStep(clean));
  if (!inFlow || (selected && selected.locale !== match?.[1])) selected = null;
}

export function boatTypeDisplay(locale: Locale): {
  reference:
    | "public-default"
    | "screenshot-ar"
    | "public-label-counterpart"
    | "unavailable";
  labels: readonly string[];
} {
  if (!selected || selected.locale !== locale)
    return {
      reference: "public-default",
      labels: BOAT_PUBLIC_TYPE_LABELS[locale],
    };
  // Aluminium, steel and wooden land on the same populated type page (the
  // public label list) instead of an empty screen; fiber glass keeps the
  // exact ordered screenshot reference.
  if (selected.material !== "fiber-glass")
    return {
      reference: "public-default",
      labels: BOAT_PUBLIC_TYPE_LABELS[locale],
    };
  return locale === "ar"
    ? { reference: "screenshot-ar", labels: BOAT_FIBER_GLASS_REFERENCE_AR }
    : {
        reference: "public-label-counterpart",
        labels: fiberGlassCounterpartEN,
      };
}
