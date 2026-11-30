export type PersonalDetailsLocale = "ar" | "en";

/** Independent supplied screenshot total. Never a rate or selected-limit calculation. */
export const PERSONAL_DETAILS_REFERENCE_TOTAL = 655;

export function qatarCalendarToday(now = new Date()): Date {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Qatar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(item => item.type === type)?.value);
  return new Date(part("year"), part("month") - 1, part("day"));
}

export function personalPolicyDateLabel(
  value: Date,
  locale: PersonalDetailsLocale
): string {
  return new Intl.DateTimeFormat(
    locale === "ar" ? "ar-QA-u-nu-latn" : "en-GB",
    {
      day: "numeric",
      month: locale === "ar" ? "long" : "short",
      year: "numeric",
    }
  ).format(value);
}

/** PersonalDetails source computes policy end as start + 364 calendar days. */
export function personalPolicyEndDate(start: Date): Date {
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + 364);
}

export function personalPolicyValidityLabel(
  start: Date,
  locale: PersonalDetailsLocale
): string {
  const date = new Intl.DateTimeFormat(
    locale === "ar" ? "ar-QA-u-nu-latn" : "en-GB",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }
  ).format(personalPolicyEndDate(start));
  return locale === "ar"
    ? `سيكون التأمين صالح حتى ${date}`
    : `Your policy will be valid until ${date}`;
}

export function personalPolicyPeriodLabel(
  start: Date,
  locale: PersonalDetailsLocale
): string {
  const format = new Intl.DateTimeFormat(
    locale === "ar" ? "ar-QA-u-nu-latn" : "en-GB",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  );
  return `${format.format(start)} – ${format.format(personalPolicyEndDate(start))}`;
}

export function parsePersonalPolicyDate(
  value: string,
  locale: PersonalDetailsLocale,
  min: Date,
  max: Date
): Date | null {
  // Localized source label or complete source-shaped manual DD.MM.YYYY input.
  for (
    let date = new Date(min);
    date <= max;
    date.setDate(date.getDate() + 1)
  ) {
    if (personalPolicyDateLabel(date, locale) === value) return new Date(date);
  }
  const numeric = value.trim().match(/^(\d{2})[/.](\d{2})[/.](\d{4})$/);
  if (numeric) {
    const [, day, month, year] = numeric;
    const parsed = new Date(Number(year), Number(month) - 1, Number(day));
    if (
      parsed.getDate() === Number(day) &&
      parsed.getMonth() === Number(month) - 1 &&
      parsed.getFullYear() === Number(year) &&
      parsed >= min &&
      parsed <= max
    )
      return parsed;
  }
  return null;
}
