import { boatDetailStep, type BoatDetailLocale } from "./boat-details-routes";

const valueKeys = [
  "marina",
  "material",
  "type",
  "speed",
  "name",
  "registration",
  "chassis",
  "port",
  "engine",
  "capacity",
  "engines",
  "startDate",
  "firstName",
  "lastName",
  "qid",
  "email",
  "promo",
  "usage",
] as const;
export type BoatDetailValueKey = (typeof valueKeys)[number];
export type BoatDetailValues = Partial<Record<BoatDetailValueKey, string>>;
let active: { locale: BoatDetailLocale; values: BoatDetailValues } | null =
  null;

/** UI-only narrow RAM. Never contains help phones, transport IDs or service results. */
export function rememberBoatDetails(
  locale: BoatDetailLocale,
  values: Readonly<Record<string, string>>
): void {
  if (!active || active.locale !== locale) active = { locale, values: {} };
  for (const key of valueKeys) {
    if (typeof values[key] === "string") active.values[key] = values[key];
  }
}

export function readBoatDetails(
  locale: BoatDetailLocale
): Readonly<BoatDetailValues> {
  return Object.freeze(active?.locale === locale ? { ...active.values } : {});
}

/** A reload creates a new module; all other exits are cleared synchronously here. */
export function syncBoatDetailsRoute(path: string): void {
  const clean = path.split(/[?#]/, 1)[0] ?? "";
  const match = clean.match(/^\/(ar|en)\/boat-yacht-insurance\/(.+?)\/?$/);
  const locale = match?.[1] as BoatDetailLocale | undefined;
  const leaf = match?.[2];
  const inFlow =
    !!locale &&
    (leaf === "boat-material" ||
      leaf === "boat-type" ||
      leaf === "boat-speed" ||
      !!boatDetailStep(clean));
  if (!inFlow || (active && active.locale !== locale)) active = null;
}

export function clearBoatDetails(): void {
  active = null;
}
