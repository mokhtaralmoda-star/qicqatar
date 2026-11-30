import type { VisitorFlowHandoff } from "./visitor-flow-context";
import type { VisitorNormalLocale } from "./visitor-normal-form";

/** Only user-entered UI values. Never a policy, a quote response, or a price. */
export type LocalVisitorDetails = {
  firstName: string;
  lastName: string;
  birthDate: string;
  gender: "male" | "female";
  passport: string;
  passportExpiryDate: string;
  countryCode: string;
  countryName: string;
  nationalityCode: string;
  nationalityName: string;
  email: string;
  phone: string;
  phoneISO: string;
  relationshipCode: string;
  relationshipName: string;
};
export type VisitorQuotePreview = {
  locale: VisitorNormalLocale;
  trip: VisitorFlowHandoff | null;
  visitors: LocalVisitorDetails[];
};

let preview: VisitorQuotePreview | null = null;

export function copyLocalVisitor(
  value: LocalVisitorDetails
): LocalVisitorDetails {
  return {
    firstName: value.firstName,
    lastName: value.lastName,
    birthDate: value.birthDate,
    gender: value.gender,
    passport: value.passport,
    passportExpiryDate: value.passportExpiryDate,
    countryCode: value.countryCode,
    countryName: value.countryName,
    nationalityCode: value.nationalityCode,
    nationalityName: value.nationalityName,
    email: value.email,
    phone: value.phone,
    phoneISO: value.phoneISO,
    relationshipCode: value.relationshipCode,
    relationshipName: value.relationshipName,
  };
}
function copyTrip(value: VisitorFlowHandoff | null): VisitorFlowHandoff | null {
  if (!value) return null;
  return {
    locale: value.locale,
    startDateISO: value.startDateISO,
    durationCode: value.durationCode,
    durationDays: value.durationDays,
    nationalityCountryCode: value.nationalityCountryCode,
    nationalityName: value.nationalityName,
  };
}

/** Copies prevent a view's cleanup or form mutation from changing another view. */
export function getVisitorQuotePreview(
  locale: VisitorNormalLocale
): VisitorQuotePreview | null {
  if (!preview || preview.locale !== locale) return null;
  return {
    locale,
    trip: copyTrip(preview.trip),
    visitors: preview.visitors.map(copyLocalVisitor),
  };
}

export function wipeLocalVisitor(value: LocalVisitorDetails): void {
  for (const key of Object.keys(value) as (keyof LocalVisitorDetails)[]) {
    if (key !== "gender") value[key] = "";
  }
  value.gender = "male";
}
export function clearVisitorQuotePreview(): void {
  preview?.visitors.forEach(wipeLocalVisitor);
  preview = null;
}

/** Whitelisted, copied and limited to the source's maximum of ten visitors. */
export function setVisitorQuotePreview(value: VisitorQuotePreview): void {
  const next: VisitorQuotePreview = {
    locale: value.locale,
    trip: value.trip?.locale === value.locale ? copyTrip(value.trip) : null,
    visitors: value.visitors.slice(0, 10).map(copyLocalVisitor),
  };
  clearVisitorQuotePreview();
  preview = next;
}

export function setVisitorQuoteHolder(
  locale: VisitorNormalLocale,
  trip: VisitorFlowHandoff | null,
  holder: LocalVisitorDetails
): void {
  const previous = getVisitorQuotePreview(locale);
  setVisitorQuotePreview({
    locale,
    trip,
    visitors: [holder, ...(previous?.visitors.slice(1) ?? [])],
  });
  previous?.visitors.forEach(wipeLocalVisitor);
}

/** The Router calls this even if stylesheet preflight has not finished. */
export function retainVisitorQuoteForPath(path: string): void {
  const match = /^\/(ar|en)\/visitors\/(?:holder-info|quote)\/?$/.exec(
    path.split(/[?#]/, 1)[0] ?? ""
  );
  if (!match || match[1] !== preview?.locale) clearVisitorQuotePreview();
}
