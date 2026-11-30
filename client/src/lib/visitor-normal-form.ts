import optionData from "./visitor-normal-options.json";
import {
  VISITOR_CALENDAR_ICON,
  VISITOR_SELECT_CHEVRON,
  VISITOR_B2B_ICON,
} from "./visitor-normal-icons";

export type VisitorNormalLocale = "ar" | "en";

export type VisitorNormalDuration = {
  code: string;
  title: string;
  duration: number;
};

export type VisitorNormalNationality = {
  countryCode: string;
  name: string;
  iso: string;
  searchString: string;
  popularNationality: number;
  flag: string;
};

export type VisitorNormalModel = {
  startDate: Date;
  durationCode: string;
  nationalityCountryCode: string | null;
  nationalityName: string | null;
};

/** The fourteen source-backed keys used by the OCR-enabled normal form. */
export const VISITOR_NORMAL_COPY: Record<
  VisitorNormalLocale,
  Record<string, string>
> = {
  ar: {
    "landing.visitors.heading.title": "التأمين الصحي الإلزامي للزائرين",
    "landing.visitors.main_form_new.title": "أدخل بياناتك للبدء",
    "landing.visitors.main_form.title": "اختر تواريخ التأمين للمتابعة",
    "landing.visitors.main_form.start_date.title": "بداية من",
    "landing.visitors.main_form.start_date.annotation":
      "عند التمديد، اختر تاريخ لاحق لانتهاء الوثيقة",
    "landing.visitors.main_form.duration.title": "مدة التأمين",
    "landing.visitors.main_form.policy_start_date.title": "من",
    "landing.visitors.main_form.policy_end_date.title": "حتى",
    "landing.common.button.buy": "شراء التأمين",
    "landing.visitors.main_form.b2b.link":
      "هل تحتاج إلى تأمين للشركات أو المجموعات؟",
    "landing.visitors.nationality.placeholder": "الجنسية حسب جواز السفر",
    "landing.visitors.india.button": "الهند",
    "landing.visitors.pakistan.button": "باكستان",
    "qic.error.fill_field": "املأ الحقل",
  },
  en: {
    "landing.visitors.heading.title":
      "Mandatory visitors’ health\u00a0insurance for\u00a0Qatar",
    "landing.visitors.main_form_new.title": "Fill in your details to begin",
    "landing.visitors.main_form.title":
      "Select policy dates to\u00a0get started",
    "landing.visitors.main_form.start_date.title": "Start date",
    "landing.visitors.main_form.start_date.annotation":
      "If extending, select a date after the policy expires",
    "landing.visitors.main_form.duration.title": "Policy duration",
    "landing.visitors.main_form.policy_start_date.title": "from ",
    "landing.visitors.main_form.policy_end_date.title": "till",
    "landing.common.button.buy": "Buy policy",
    "landing.visitors.main_form.b2b.link": "Need corporate or group insurance?",
    "landing.visitors.nationality.placeholder": "Nationality by passport",
    "landing.visitors.india.button": "India",
    "landing.visitors.pakistan.button": "Pakistan",
    "qic.error.fill_field": "Fill in the field",
  },
};

// Keep a camel-case export for callers that do not use source translation keys.
export const visitorNormalCopy = VISITOR_NORMAL_COPY;

type VisitorNormalOptionData = {
  durations: Record<VisitorNormalLocale, VisitorNormalDuration[]>;
  nationalities: Record<VisitorNormalLocale, VisitorNormalNationality[]>;
};

const sourceOptions = optionData as VisitorNormalOptionData;
const SOURCE_EXCLUDED_COUNTRY_CODES = new Set(["990", "992"]);
const ARABIC_MONTHS = [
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
const ENGLISH_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function copy(locale: VisitorNormalLocale): Record<string, string> {
  return VISITOR_NORMAL_COPY[locale];
}

function positiveRank(value: VisitorNormalNationality): number {
  return Number.isFinite(value.popularNationality) &&
    value.popularNationality > 0
    ? value.popularNationality
    : 0;
}

function localeNameCompare(
  left: VisitorNormalNationality,
  right: VisitorNormalNationality,
  locale: VisitorNormalLocale
): number {
  return left.name.localeCompare(right.name, locale);
}

/** Return a local-midnight copy without imposing a business date policy. */
export function startOfVisitorDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

/** Return the ready, exact duration labels without trimming source whitespace. */
export function getVisitorNormalDurations(
  locale: VisitorNormalLocale
): VisitorNormalDuration[] {
  return sourceOptions.durations[locale].map(option => ({ ...option }));
}

/**
 * Reproduce the source country's base ordering: positive ranks are sorted by
 * descending numeric rank with localized-name ties and then reversed; rank-zero
 * records follow in localized-name order. The ready dataset already excludes
 * the source's 990/992 records; the defensive filter keeps that boundary clear.
 */
export function sortVisitorNormalNationalities(
  values: readonly VisitorNormalNationality[],
  locale: VisitorNormalLocale
): VisitorNormalNationality[] {
  const available = values.filter(
    value => !SOURCE_EXCLUDED_COUNTRY_CODES.has(value.countryCode)
  );
  const ranked = available
    .filter(value => positiveRank(value) > 0)
    .sort((left, right) => {
      const rankOrder = positiveRank(right) - positiveRank(left);
      return rankOrder || localeNameCompare(left, right, locale);
    })
    .reverse();
  const unranked = available
    .filter(value => positiveRank(value) === 0)
    .sort((left, right) => localeNameCompare(left, right, locale));
  return [...ranked, ...unranked].map(value => ({ ...value }));
}

/** Return the source-backed visitor nationality list in source order. */
export function getVisitorNormalNationalities(
  locale: VisitorNormalLocale
): VisitorNormalNationality[] {
  return sortVisitorNormalNationalities(
    sourceOptions.nationalities[locale],
    locale
  );
}

/**
 * Filter in the same two-pass order as DND7Fl-R.js: searchString first, then
 * localized names only when the first pass is empty. No result limit is added.
 */
export function filterVisitorNormalNationalities(
  values: readonly VisitorNormalNationality[],
  query: string,
  locale: VisitorNormalLocale
): VisitorNormalNationality[] {
  const available = values.filter(
    value => !SOURCE_EXCLUDED_COUNTRY_CODES.has(value.countryCode)
  );
  const needle = query.toLowerCase();
  if (!needle) return available.map(value => ({ ...value }));

  const searchMatches = available.filter(value =>
    value.searchString.toLowerCase().includes(needle)
  );
  const matches = searchMatches.length
    ? searchMatches
    : available.filter(value => value.name.toLowerCase().includes(needle));

  return matches
    .slice()
    .sort((left, right) => {
      const leftRank = positiveRank(left);
      const rightRank = positiveRank(right);
      if (leftRank && rightRank) {
        return leftRank - rightRank || localeNameCompare(left, right, locale);
      }
      if (leftRank) return -1;
      if (rightRank) return 1;
      return localeNameCompare(left, right, locale);
    })
    .map(value => ({ ...value }));
}

export function getVisitorNormalDefaultDuration(
  locale: VisitorNormalLocale
): VisitorNormalDuration {
  const durations = getVisitorNormalDurations(locale);
  const duration =
    durations.find(option => option.code === "V60") ?? durations[0];
  if (!duration) throw new Error("Missing source visitor duration catalog");
  return duration;
}

export function getVisitorNormalDefaults(
  today = new Date(),
  locale: VisitorNormalLocale = "en"
): VisitorNormalModel {
  return {
    startDate: startOfVisitorDay(today),
    durationCode: getVisitorNormalDefaultDuration(locale).code,
    nationalityCountryCode: null,
    nationalityName: null,
  };
}

export function calculateVisitorNormalEndDate(
  startDate: Date,
  durationDays: number
): Date {
  const end = startOfVisitorDay(startDate);
  end.setDate(end.getDate() + durationDays - 1);
  return end;
}

/** Format the source long date string: Latin digits, localized month, AR RLM. */
export function formatVisitorNormalDate(
  value: Date,
  locale: VisitorNormalLocale
): string {
  const month = new Intl.DateTimeFormat(locale === "ar" ? "ar" : "en-GB", {
    month: "long",
  }).format(value);
  return `${locale === "ar" ? "\u200f" : ""} ${value.getDate()} ${month} ${value.getFullYear()}`;
}

function validLocalDate(year: number, month: number, day: number): Date | null {
  const value = new Date(year, month, day);
  return value.getFullYear() === year &&
    value.getMonth() === month &&
    value.getDate() === day
    ? value
    : null;
}

/** Parse source long dates and the ISO dataISO form used by calendar events. */
export function parseVisitorNormalDate(value: string | undefined): Date | null {
  if (!value) return null;
  const normalized = value.replace(/\u200f/g, "").trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized);
  if (iso)
    return validLocalDate(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));

  const parts = normalized.split(/\s+/);
  if (parts.length < 3) return null;
  const day = Number(parts[0]);
  const year = Number(parts[parts.length - 1]);
  const monthName = parts.slice(1, -1).join(" ");
  if (!Number.isInteger(day) || !Number.isInteger(year)) return null;

  const months = monthName ? [...ARABIC_MONTHS, ...ENGLISH_MONTHS] : [];
  const month = months.findIndex(
    candidate => candidate.toLocaleLowerCase() === monthName.toLocaleLowerCase()
  );
  return month < 0 ? null : validLocalDate(year, month % 12, day);
}

export type VisitorNormalPeriod = {
  startDate: Date;
  endDate: Date;
  startText: string;
  endText: string;
};

export function getVisitorNormalPeriod(
  startDate: Date,
  duration: VisitorNormalDuration | number,
  locale: VisitorNormalLocale
): VisitorNormalPeriod {
  const durationDays =
    typeof duration === "number" ? duration : duration.duration;
  const start = startOfVisitorDay(startDate);
  const end = calculateVisitorNormalEndDate(start, durationDays);
  return {
    startDate: start,
    endDate: end,
    startText: formatVisitorNormalDate(start, locale),
    endText: formatVisitorNormalDate(end, locale),
  };
}

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    character =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ] ?? character
  );
}

function calendarIcon(): string {
  return VISITOR_CALENDAR_ICON;
}

function renderDsInput(
  locale: VisitorNormalLocale,
  label: string,
  value: string,
  attributes: string,
  dataTest: string,
  after = ""
): string {
  return `<div class="ds-base-input" data-test="${escapeHtml(dataTest)}-input-root" data-v-aef2441b=""><div class="ds-base-input__wrapper ds-base-input__wrapper--filled" data-v-aef2441b=""><div class="ds-base-input__inner" data-v-aef2441b=""><label class="ds-base-input__label text-medium" data-test="${escapeHtml(dataTest)}-input-label" data-v-aef2441b="">${escapeHtml(label)}</label><div class="ds-base-input__inner-value ds-base-input__inner" data-v-aef2441b=""><div class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll" data-v-aef2441b=""><input class="ds-base-input__field ds-base-input__field--default text-medium ds-base-input__field--filled ds-base-input__field--is-ltr" data-test="${escapeHtml(dataTest)}" data-testid="input-qc" data-v-aef2441b="" autocomplete="off" inputmode="text" placeholder=" " type="text" value="${escapeHtml(value)}" ${attributes}></div></div></div><div class="ds-base-input__content-after" data-v-aef2441b="">${after}</div></div></div>`;
}

function renderDropdownOption(
  code: string,
  label: string,
  kind: "duration" | "nationality",
  flag?: string
): string {
  const before = flag
    ? `<img class="ds-dropdown-option__icon-placeholder" alt="" draggable="false" loading="lazy" src="${escapeHtml(flag)}">`
    : "";
  return `<button class="ds-base-dropdown__option ds-dropdown-option" role="option" data-local-option="${kind}" data-code="${escapeHtml(code)}" type="button"><span class="ds-dropdown-option__inner">${before}<span class="ds-dropdown-option__before-text">${escapeHtml(label)}</span></span></button>`;
}

function renderDurationControl(
  locale: VisitorNormalLocale,
  duration: VisitorNormalDuration
): string {
  const options = getVisitorNormalDurations(locale)
    .map(option => renderDropdownOption(option.code, option.title, "duration"))
    .join("");
  return `<div class="ds-base-select ds-base-select--desktop" data-test="duration-input" data-local-select-preview="duration" data-local-field="duration" data-v-aef2441b="">${renderDsInput(
    locale,
    copy(locale)["landing.visitors.main_form.duration.title"],
    duration.title,
    'data-local-field="duration" data-local-select-preview="duration" readonly aria-haspopup="listbox" aria-expanded="false"',
    "duration-input",
    `<button class="ds-base-select--icon-button" data-test="duration-input-chevron" data-local-select-preview="duration" tabindex="-1" type="button" aria-label="${escapeHtml(locale === "ar" ? "فتح مدة التأمين" : "Open policy duration")}">${VISITOR_SELECT_CHEVRON}</button>`
  )}<div class="ds-base-dropdown ${locale === "ar" ? "ds-base-dropdown--rtl" : ""}" data-local-dropdown="duration" data-local-dropdown-backdrop="true" aria-hidden="true" hidden><div class="ds-base-dropdown__inner" role="listbox">${options}</div></div></div>`;
}

function renderNationalityControl(locale: VisitorNormalLocale): string {
  const nationalities = getVisitorNormalNationalities(locale);
  const options = nationalities
    .map(country =>
      renderDropdownOption(
        country.countryCode,
        country.name,
        "nationality",
        country.flag
      )
    )
    .join("");
  const countryCopy = copy(locale);
  const chips = [
    ["356", countryCopy["landing.visitors.india.button"]],
    ["586", countryCopy["landing.visitors.pakistan.button"]],
  ]
    .map(
      ([code, label]) =>
        `<li class="nationality-select__option text-medium" data-local-nationality-chip="true" data-code="${code}" data-test="nationality-popular-option-${escapeHtml(label.toLowerCase())}">${escapeHtml(label)}</li>`
    )
    .join("");
  return `<div class="nationality-select" data-local-select-preview="nationality" data-local-field="nationality"><div class="ds-base-select ds-base-select--desktop" data-test="nationality-select" data-local-select-preview="nationality" data-local-field="nationality" data-v-aef2441b="">${renderDsInput(
    locale,
    countryCopy["landing.visitors.nationality.placeholder"],
    "",
    'data-local-field="nationality" data-local-select-preview="nationality" data-local-search="nationality" name="nationality" with-input="" is-filterable="" aria-haspopup="listbox" aria-expanded="false"',
    "nationality-select",
    `<button class="ds-base-select--icon-button" data-test="nationality-select-chevron" data-local-select-preview="nationality" tabindex="-1" type="button" aria-label="${escapeHtml(locale === "ar" ? "فتح الجنسية" : "Open nationality")}">${VISITOR_SELECT_CHEVRON}</button>`
  )}<div class="ds-base-dropdown ${locale === "ar" ? "ds-base-dropdown--rtl" : ""}" data-local-dropdown="nationality" data-local-dropdown-backdrop="true" aria-hidden="true" hidden><div class="ds-base-dropdown__inner" role="listbox">${options}</div></div></div><ul class="nationality-select__list" data-local-nationality-chips="true">${chips}</ul></div>`;
}

/**
 * Build the OCR-enabled normal VisitorsForm branch without a form submit
 * element or source runtime scripts. The local adapter owns all interactions.
 */
export function buildVisitorNormalForm(
  locale: VisitorNormalLocale,
  today = new Date()
): string {
  const countryCopy = copy(locale);
  const defaults = getVisitorNormalDefaults(today, locale);
  const duration = getVisitorNormalDefaultDuration(locale);
  const period = getVisitorNormalPeriod(defaults.startDate, duration, locale);
  const startDate = formatVisitorNormalDate(defaults.startDate, locale);
  const dateInput = `<div class="ds-base-calendar ${locale === "ar" ? "ds-base-calendar--rtl" : ""}" data-test="InputDateQC" data-local-date-picker="true" data-v-f0d0aab0="" dir="${locale === "ar" ? "rtl" : "ltr"}"><div class="dp__main dp__theme_light" data-datepicker-instance="" data-test="InputDateQC-datepicker" data-v-f0d0aab0=""><div class="ds-base-input" data-test="start-date-input-input-root" data-v-aef2441b=""><div class="ds-base-input__wrapper ds-base-input__wrapper--filled" data-v-aef2441b=""><div class="ds-base-input__inner" data-v-aef2441b=""><label class="ds-base-input__label text-medium" data-test="start-date-input-input-label" data-v-aef2441b="">${escapeHtml(countryCopy["landing.visitors.main_form.start_date.title"])}</label><div class="ds-base-input__inner-value ds-base-input__inner" data-v-aef2441b=""><div class="ds-base-input__inner-value ds-base-input__inner ds-base-input__inner-scroll" data-v-aef2441b=""><input class="ds-base-input__field ds-base-input__field--default text-medium ds-base-input__field--filled ds-base-input__field--is-ltr" data-test="start-date-input" data-local-field="start-date" data-local-date-input="true" data-testid="input-qc" data-v-aef2441b="" autocomplete="off" inputmode="numeric" name="startDate" placeholder=" " readonly type="text" value="${escapeHtml(startDate)}" data-iso="${defaults.startDate.getFullYear()}-${String(defaults.startDate.getMonth() + 1).padStart(2, "0")}-${String(defaults.startDate.getDate()).padStart(2, "0")}"></div></div></div><div class="ds-base-input__content-after" data-v-aef2441b="">${calendarIcon()}</div></div></div></div></div><div class="text-small-regular date-annotation" data-local-date-annotation="true">${escapeHtml(countryCopy["landing.visitors.main_form.start_date.annotation"])}</div>`;
  const periodMarkup = `<p class="form-wrapper__duration" data-local-period="true">${escapeHtml(countryCopy["landing.visitors.main_form.policy_start_date.title"])} <span data-local-period-start="true">${escapeHtml(period.startText)}</span> ${escapeHtml(countryCopy["landing.visitors.main_form.policy_end_date.title"])} <span data-local-period-end="true">${escapeHtml(period.endText)}</span></p>`;
  return `<div class="form-wrapper grid-group-small" data-v-506c09f4="" data-local-visitor-normal-form="true" data-locale="${locale}" dir="${locale === "ar" ? "rtl" : "ltr"}"><h4>${escapeHtml(countryCopy["landing.visitors.main_form_new.title"])}</h4><div class="form-wrapper__inputs grid-group-small"><div class="grid-list-xs">${dateInput}${renderDurationControl(locale, duration)}${renderNationalityControl(locale)}</div><div class="grid-group-small">${periodMarkup}<button class="ds-base-button ds-base-button--large ds-base-button--primary form-wrapper__btn" data-test="buy-policy-button" data-local-field="buy-policy" data-local-action="preview-only" type="button">${escapeHtml(countryCopy["landing.common.button.buy"])}</button><a class="visitors-b2b-link" data-test="b2b-link" data-local-field="b2b" data-local-action="preview-only" href="/${locale}/visitors">${escapeHtml(countryCopy["landing.visitors.main_form.b2b.link"])} ${VISITOR_B2B_ICON}</a></div></div></div>`;
}

export const __visitorNormalTest = {
  positiveRank,
  validLocalDate,
};
