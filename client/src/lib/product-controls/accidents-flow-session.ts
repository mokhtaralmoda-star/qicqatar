import type { AccidentsLocale, AccidentsProtectionChoice } from "./accidents";
import { clearAccidentsQuoteContext } from "./accidents-quote-context";

export type AccidentsPrimary = {
  firstName: string;
  lastName: string;
  dateOfBirth: Date | null;
  qid: string;
  expiry: Date | null;
  phone: string;
  email: string;
  gender: string | null;
  nationalityCode: string | null;
};

/** Accepted additional insured persons, in the order the members page shows them. */
export type AccidentsStoredMember = {
  firstName: string;
  lastName: string;
  dateOfBirth: Date | null;
  passportNo: string;
  relationCode: string | null;
  gender: string | null;
  nationalityCode: string | null;
};

type FlowSession = {
  locale: AccidentsLocale;
  choice: AccidentsProtectionChoice | null;
  primary: AccidentsPrimary;
  members: AccidentsStoredMember[];
};

// Temporary, per-realm RAM only: no storage, URL/history payload, transport,
// logging or source data. A refresh creates a new empty module instance.
let session: FlowSession | null = null;
const emptyPrimary = (): AccidentsPrimary => ({
  firstName: "",
  lastName: "",
  dateOfBirth: null,
  qid: "",
  expiry: null,
  phone: "",
  email: "",
  gender: null,
  nationalityCode: null,
});
const cloneDate = (date: Date | null): Date | null =>
  date && Number.isFinite(date.getTime()) ? new Date(date.getTime()) : null;

function current(locale: AccidentsLocale): FlowSession {
  if (!session || session.locale !== locale)
    session = { locale, choice: null, primary: emptyPrimary(), members: [] };
  return session;
}

export function clearAccidentsFlowSession(): void {
  session = null;
}

export function beginAccidentsFlow(
  locale: AccidentsLocale,
  choice: AccidentsProtectionChoice
): void {
  clearAccidentsQuoteContext();
  session = { locale, choice, primary: emptyPrimary(), members: [] };
}

/** Keep values only while the same-language captured personal flow is active. */
export function syncAccidentsFlowRoute(route: string): void {
  const path = route.split(/[?#]/, 1)[0] ?? "";
  const match = path.match(
    /^\/(ar|en)\/personal-accident-insurance\/(?:user-name|user-dob|user-gender|user-nationality|user-id|members|user-startdate|user-contacts|payment-select-plan|quote)\/?$/
  );
  if (!match || (session && session.locale !== match[1]))
    clearAccidentsFlowSession();
}

export function getAccidentsFlowChoice(
  locale: AccidentsLocale
): AccidentsProtectionChoice | null {
  return session?.locale === locale ? session.choice : null;
}

// Called only at each existing, validated local continuation. DOM fields are
// still emptied by their page owner; no unvalidated edit enters this summary.
export function saveAccidentsName(
  locale: AccidentsLocale,
  firstName: string,
  lastName: string
): void {
  const flow = current(locale);
  clearAccidentsQuoteContext();
  flow.primary = { ...emptyPrimary(), firstName, lastName };
  flow.members = [];
}

export function saveAccidentsDob(locale: AccidentsLocale, date: Date): void {
  const primary = current(locale).primary;
  primary.dateOfBirth = cloneDate(date);
  primary.gender = null;
  primary.nationalityCode = null;
  primary.qid = "";
  primary.expiry = null;
  primary.phone = "";
  primary.email = "";
}

export function saveAccidentsQid(
  locale: AccidentsLocale,
  qid: string,
  expiry: Date
): void {
  const primary = current(locale).primary;
  primary.qid = qid;
  primary.expiry = cloneDate(expiry);
  primary.phone = "";
  primary.email = "";
}

export function saveAccidentsGender(
  locale: AccidentsLocale,
  gender: string
): void {
  current(locale).primary.gender = gender;
}
export function saveAccidentsNationality(
  locale: AccidentsLocale,
  nationalityCode: string
): void {
  current(locale).primary.nationalityCode = nationalityCode;
}
/** Called when the members page continues; replaces any earlier list. */
export function saveAccidentsMembers(
  locale: AccidentsLocale,
  members: readonly AccidentsStoredMember[]
): void {
  current(locale).members = members.map(member => ({
    firstName: member.firstName,
    lastName: member.lastName,
    dateOfBirth: cloneDate(member.dateOfBirth),
    passportNo: member.passportNo,
    relationCode: member.relationCode,
    gender: member.gender,
    nationalityCode: member.nationalityCode,
  }));
}
export function getAccidentsMembers(
  locale: AccidentsLocale
): AccidentsStoredMember[] {
  if (!session || session.locale !== locale) return [];
  return session.members.map(member => ({
    ...member,
    dateOfBirth: cloneDate(member.dateOfBirth),
  }));
}
/** Called only after the contact page's existing validation accepts both fields. */
export function saveAccidentsContacts(
  locale: AccidentsLocale,
  phone: string,
  email: string
): void {
  const primary = current(locale).primary;
  primary.phone = phone.trim();
  primary.email = email.trim();
}

/** Return a detached copy, never a mutable reference to another page's state. */
export function getAccidentsPrimary(locale: AccidentsLocale): AccidentsPrimary {
  if (!session || session.locale !== locale) return emptyPrimary();
  return {
    ...session.primary,
    dateOfBirth: cloneDate(session.primary.dateOfBirth),
    expiry: cloneDate(session.primary.expiry),
  };
}
