import type { SchoolLocale } from "./school";

/** Values accepted by the local personal-details Continue (v63). */
export type SchoolFlowDetails = {
  parentName: string;
  parentDob: string; // DD/MM/YYYY as typed/picked
  qid: string;
  qidExpiry: string; // DD/MM/YYYY
  childName: string;
  childDob: string; // DD/MM/YYYY
  instituteName: string;
  phone: string; // "+974 7055 5443"
  email: string;
  agreement: boolean;
};

type SchoolFlowSession = {
  locale: SchoolLocale;
  details: SchoolFlowDetails;
};

// Temporary, per-realm RAM only: no storage, URL/history payload, transport or
// logging. A refresh creates a new empty module instance.
let session: SchoolFlowSession | null = null;

const SCHOOL_FLOW_ROUTE =
  /^\/(ar|en)\/school-fees\/(?:personal-details|quote)\/?$/;

export function clearSchoolFlowSession(): void {
  session = null;
}

export function saveSchoolFlowDetails(
  locale: SchoolLocale,
  details: SchoolFlowDetails
): void {
  session = { locale, details: { ...details } };
}

export function getSchoolFlowDetails(
  locale: SchoolLocale
): SchoolFlowDetails | null {
  return session?.locale === locale ? { ...session.details } : null;
}

/** Keep values only while the same-language personal-details/quote pair is active. */
export function syncSchoolFlowRoute(route: string): void {
  const path = route.split(/[?#]/, 1)[0] ?? "";
  const match = path.match(SCHOOL_FLOW_ROUTE);
  if (!match || (session && session.locale !== match[1]))
    clearSchoolFlowSession();
}
