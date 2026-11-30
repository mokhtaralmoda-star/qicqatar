import { parseVisitorNormalDate } from "./visitor-normal-form";

export type VisitorHolderDateLocale = "en" | "ar";

const ENGLISH_SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** Source ql.localize.month.wide values for the Arabic InputDateQC locale. */
const ARABIC_FULL_MONTHS = [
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
] as const;

const RIGHT_TO_LEFT_MARK = "\u200f";

function normalizeDateDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));
}

function dateDigits(value: string): string {
  return normalizeDateDigits(value).replace(/\D/g, "").slice(0, 8);
}

function validLocalDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month, day);
  return date.getFullYear() === year &&
    date.getMonth() === month &&
    date.getDate() === day
    ? date
    : null;
}

/**
 * The source InputDateQC uses an eager `dd/MM/yyyy` mask. Static slashes are
 * therefore emitted as soon as the preceding two-digit segment is complete;
 * non-digit separators are normalized away so typing, pasted slashes, and
 * deletion/backspace all produce the same pure value.
 */
export function maskVisitorHolderDate(value: string): string {
  const digits = dateDigits(value);
  let masked = digits.slice(0, 2);
  if (digits.length > 2) masked += "/" + digits.slice(2, 4);
  if (digits.length > 4) masked += "/" + digits.slice(4);
  if (digits.length === 2 || digits.length === 4) masked += "/";
  return masked;
}

export type VisitorHolderDateEdit = {
  value: string;
  start: number;
  end: number;
};

/**
 * Applies the eager holder-date mask while keeping a selection/caret usable
 * after automatic slash insertion. The helper is DOM-free and can be called
 * for every incremental input or backspace result.
 */
export function formatVisitorHolderDateEdit(
  raw: string,
  selectionStart = raw.length,
  selectionEnd = selectionStart
): VisitorHolderDateEdit {
  const value = maskVisitorHolderDate(raw);
  const position = (offset: number): number => {
    const bounded = Math.min(raw.length, Math.max(0, offset));
    if (value === raw) return bounded;
    const prefix = raw.slice(0, bounded);
    const prefixDigits = dateDigits(prefix).length;
    const maskedPrefix = maskVisitorHolderDate(prefix);
    const atSegmentEnd = prefixDigits === 2 || prefixDigits === 4;
    const beforeNextDigit = /\d/.test(normalizeDateDigits(raw[bounded] ?? ""));
    return maskedPrefix.length - (atSegmentEnd && beforeNextDigit ? 1 : 0);
  };
  return {
    value,
    start: position(selectionStart),
    end: position(selectionEnd),
  };
}

/** Parse only a complete source `dd/MM/yyyy` manual mask. */
export function parseVisitorHolderManualDate(value: string): Date | null {
  const match = normalizeDateDigits(value.trim()).match(
    /^(\d{2})\/(\d{2})\/(\d{4})$/
  );
  if (!match) return null;
  return validLocalDate(
    Number(match[3]),
    Number(match[2]) - 1,
    Number(match[1])
  );
}

function parseSourceDisplayDate(
  value: string,
  locale: VisitorHolderDateLocale
): Date | null {
  const normalized = value.replaceAll(RIGHT_TO_LEFT_MARK, "").trim();
  const match = normalized.match(/^(\d{1,2})\s+(\S+)\s+(\d{4})$/);
  if (!match) return null;

  const [, dayText, monthText, yearText] = match;
  const months = locale === "ar" ? ARABIC_FULL_MONTHS : ENGLISH_SHORT_MONTHS;
  const month = months.findIndex(candidate =>
    locale === "ar"
      ? candidate === monthText
      : candidate.toLowerCase() === monthText.toLowerCase()
  );
  if (month < 0) return null;
  return validLocalDate(Number(yearText), month, Number(dayText));
}

/**
 * Parses the source blur display: `d MMM yyyy` in English or
 * `d MMMM yyyy` with an optional source RTL mark in Arabic. Omitting locale
 * accepts either source display, which keeps the legacy parser convenient.
 */
export function parseVisitorHolderDateDisplay(
  value: string,
  locale?: VisitorHolderDateLocale
): Date | null {
  if (locale) return parseSourceDisplayDate(value, locale);
  return (
    parseSourceDisplayDate(value, "en") ?? parseSourceDisplayDate(value, "ar")
  );
}

/** Format a Date exactly as InputDateQC does on blur for the given locale. */
export function formatVisitorHolderDateDisplay(
  value: Date,
  locale: VisitorHolderDateLocale
): string {
  if (Number.isNaN(value.getTime())) return "";
  const month =
    locale === "ar"
      ? ARABIC_FULL_MONTHS[value.getMonth()]
      : ENGLISH_SHORT_MONTHS[value.getMonth()];
  if (!month) return "";
  const date = `${value.getDate()} ${month} ${String(value.getFullYear()).padStart(4, "0")}`;
  return locale === "ar" ? RIGHT_TO_LEFT_MARK + date : date;
}

/** Convert a complete manual mask to the source localized blur display. */
export function formatVisitorHolderDateForBlur(
  value: string,
  locale: VisitorHolderDateLocale
): string {
  const date = parseVisitorHolderManualDate(value);
  return date ? formatVisitorHolderDateDisplay(date, locale) : "";
}

/** Readable alias for integrations that name the event rather than the result. */
export const formatVisitorHolderDateBlur = formatVisitorHolderDateForBlur;

/** Readable alias for callers that refer to the localized display as a holder date. */
export const parseVisitorHolderDisplayDate = parseVisitorHolderDateDisplay;

/**
 * Native InputDateQC manual format, without sending or persisting the date.
 *
 * The legacy helper remains permissive for existing holder validation: it
 * keeps the prior one/two-digit dotted/slashed numeric form and normal-form
 * fallback, while also understanding the source's localized blur display.
 */
export function parseVisitorHolderDate(value: string): Date | null {
  const normalized = normalizeDateDigits(value.trim());
  const numeric = normalized.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (numeric) {
    return validLocalDate(
      Number(numeric[3]),
      Number(numeric[2]) - 1,
      Number(numeric[1])
    );
  }
  return (
    parseVisitorHolderDateDisplay(normalized) ??
    parseVisitorNormalDate(normalized)
  );
}

/** Existing numeric padded API used by holder controls and calendar adapters. */
export function formatVisitorHolderDate(value: Date): string {
  return `${String(value.getDate()).padStart(2, "0")}/${String(value.getMonth() + 1).padStart(2, "0")}/${value.getFullYear()}`;
}

/** BirthDateField's published calendar-props startDate when the field is empty. */
export const visitorHolderDefaultBirthDate = () => new Date(1991, 0, 1);
