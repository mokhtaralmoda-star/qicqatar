export type BoatPolicyDateLocale = "ar" | "en";

export interface BoatPolicyDateOptions {
  locale: BoatPolicyDateLocale;
  initialDate?: string;
  onValid: (dateISO: string) => void;
}

export interface BoatPolicyDateBounds {
  minDate: string;
  maxDate: string;
}

export interface BoatPolicyCalendarOptions {
  minDate?: string;
  maxDate?: string;
  selectedDate?: string;
  today?: string;
}

export interface BoatPolicyCalendarDay {
  iso: string;
  day: number;
  weekday: number;
  inCurrentMonth: boolean;
  selectable: boolean;
  disabled: boolean;
  selected: boolean;
  currentday: boolean;
}

export interface BoatPolicyDateNativeFragment {
  locale: BoatPolicyDateLocale;
  dir: "rtl" | "ltr";
  header: {
    className: "boxForm_header";
    headingClassName: "boxForm_heading";
    text: string;
  };
  calendar: {
    className: "annual_calendar start_date";
    containerClassName: "calendar-container";
    containerStyle: "position: relative";
    mode: "date";
    isRequired: true;
    trimWeeks: true;
    firstDayOfWeek: 1;
    step: 1;
    columns: 1;
    rows: 1;
    isExpanded: false;
    masks: {
      input: "D MMM YYYY";
      weekdays: "WWW";
    };
    dependencyClasses: readonly string[];
    navigation: {
      previousClassName: "prevMonth";
      nextClassName: "nextMonth";
      svgWidth: 24;
      svgHeight: 24;
      viewBox: "0 0 24 24";
    };
  };
  proceed: {
    className: "btn";
    type: "submit";
    text: string;
  };
}

const TITLES: Readonly<Record<BoatPolicyDateLocale, string>> = Object.freeze({
  ar: "حدد تاريخ بدء التأمين",
  en: "Select Policy Start Date",
});

const PROCEED_LABELS: Readonly<Record<BoatPolicyDateLocale, string>> =
  Object.freeze({
    ar: "متابعة",
    en: "Proceed",
  });

const SOURCE_DEPENDENCY_CLASSES = Object.freeze([
  "vc-container",
  "vc-pane-container",
  "vc-pane-layout",
  "vc-pane",
  "vc-weeks",
  "vc-day",
  "vc-day-content",
  "vc-weekday",
  "vc-title",
  "vc-focusable",
  "vc-highlights",
  "is-disabled",
]);

const LEFT_CHEVRON_PATH =
  "M15.7071 18.7071C15.3166 19.0976 14.6834 19.0976 14.2929 18.7071L8.29289 12.7071C7.90237 12.3166 7.90237 11.6834 8.29289 11.2929L14.2929 5.29289C14.6834 4.90237 15.3166 4.90237 15.7071 5.29289C16.0976 5.68342 16.0976 6.31658 15.7071 6.70711L10.4142 12L15.7071 17.2929C16.0976 17.6834 16.0976 18.3166 15.7071 18.7071Z";
const RIGHT_CHEVRON_PATH =
  "M8.29289 5.29289C8.68342 4.90237 9.31658 4.90237 9.70711 5.29289L15.7071 11.2929C16.0976 11.6834 16.0976 12.3166 15.7071 12.7071L9.70711 18.7071C9.31658 19.0976 8.68342 19.0976 8.29289 18.7071C7.90237 18.3166 7.90237 17.6834 8.29289 17.2929L13.5858 12L8.29289 6.70711C7.90237 6.31658 7.90237 5.68342 8.29289 5.29289Z";
const PROCEED_ARROW_PATH =
  "M12.7071 4.79289C12.3166 4.40237 11.6834 4.40237 11.2929 4.79289C10.9024 5.18342 10.9024 5.81658 11.2929 6.20711L16.5858 11.5H5C4.44772 11.5 4 11.9477 4 12.5C4 13.0523 4.44772 13.5 5 13.5H16.5858L11.2929 18.7929C10.9024 19.1834 10.9024 19.8166 11.2929 20.2071C11.6834 20.5976 12.3166 20.5976 12.7071 20.2071L19.7071 13.2071C20.0976 12.8166 20.0976 12.1834 19.7071 11.7929L12.7071 4.79289Z";

/** JSON-safe locale fragment metadata for the parent template/RAM integrator. */
export const BOAT_POLICY_DATE_NATIVE_FRAGMENTS: Readonly<
  Record<BoatPolicyDateLocale, BoatPolicyDateNativeFragment>
> = Object.freeze({
  ar: Object.freeze({
    locale: "ar",
    dir: "rtl",
    header: Object.freeze({
      className: "boxForm_header",
      headingClassName: "boxForm_heading",
      text: TITLES.ar,
    }),
    calendar: Object.freeze({
      className: "annual_calendar start_date",
      containerClassName: "calendar-container",
      containerStyle: "position: relative",
      mode: "date",
      isRequired: true,
      trimWeeks: true,
      firstDayOfWeek: 1,
      step: 1,
      columns: 1,
      rows: 1,
      isExpanded: false,
      masks: Object.freeze({ input: "D MMM YYYY", weekdays: "WWW" }),
      dependencyClasses: SOURCE_DEPENDENCY_CLASSES,
      navigation: Object.freeze({
        previousClassName: "prevMonth",
        nextClassName: "nextMonth",
        svgWidth: 24,
        svgHeight: 24,
        viewBox: "0 0 24 24",
      }),
    }),
    proceed: Object.freeze({
      className: "btn",
      type: "submit",
      text: PROCEED_LABELS.ar,
    }),
  }),
  en: Object.freeze({
    locale: "en",
    dir: "ltr",
    header: Object.freeze({
      className: "boxForm_header",
      headingClassName: "boxForm_heading",
      text: TITLES.en,
    }),
    calendar: Object.freeze({
      className: "annual_calendar start_date",
      containerClassName: "calendar-container",
      containerStyle: "position: relative",
      mode: "date",
      isRequired: true,
      trimWeeks: true,
      firstDayOfWeek: 1,
      step: 1,
      columns: 1,
      rows: 1,
      isExpanded: false,
      masks: Object.freeze({ input: "D MMM YYYY", weekdays: "WWW" }),
      dependencyClasses: SOURCE_DEPENDENCY_CLASSES,
      navigation: Object.freeze({
        previousClassName: "prevMonth",
        nextClassName: "nextMonth",
        svgWidth: 24,
        svgHeight: 24,
        viewBox: "0 0 24 24",
      }),
    }),
    proceed: Object.freeze({
      className: "btn",
      type: "submit",
      text: PROCEED_LABELS.en,
    }),
  }),
});

export function boatPolicyDateNativeFragment(
  locale: BoatPolicyDateLocale
): BoatPolicyDateNativeFragment {
  return BOAT_POLICY_DATE_NATIVE_FRAGMENTS[locale];
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function localDateAtNoon(year: number, month: number, day: number): Date {
  return new Date(year, month, day, 12, 0, 0, 0);
}

function isDatePartsValid(year: number, month: number, day: number): boolean {
  const date = localDateAtNoon(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function boatPolicyIsoToLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isDatePartsValid(year, month, day)) return null;
  return localDateAtNoon(year, month - 1, day);
}

export function boatPolicyLocalDateToIso(date: Date): string | null {
  if (Number.isNaN(date.getTime())) return null;
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function boatPolicyTodayIso(now = new Date()): string {
  return (
    boatPolicyLocalDateToIso(now) ??
    boatPolicyLocalDateToIso(new Date()) ??
    "1970-01-01"
  );
}

/** Add calendar days in local time; this intentionally never parses ISO as UTC. */
export function boatPolicyAddCalendarDays(
  value: string,
  days: number
): string | null {
  const date = boatPolicyIsoToLocalDate(value);
  if (!date || !Number.isFinite(days)) return null;
  date.setDate(date.getDate() + Math.trunc(days));
  return boatPolicyLocalDateToIso(date);
}

export function boatPolicyDateBounds(now = new Date()): BoatPolicyDateBounds {
  const minDate = boatPolicyTodayIso(now);
  return {
    minDate,
    maxDate: boatPolicyAddCalendarDays(minDate, 60) ?? minDate,
  };
}

export function isBoatPolicyDateWithinBounds(
  value: string,
  bounds: BoatPolicyDateBounds
): boolean {
  return (
    boatPolicyIsoToLocalDate(value) !== null &&
    value >= bounds.minDate &&
    value <= bounds.maxDate
  );
}

function calendarBounds(
  options: BoatPolicyCalendarOptions
): BoatPolicyDateBounds {
  const fallback = boatPolicyDateBounds();
  const minDate =
    options.minDate && boatPolicyIsoToLocalDate(options.minDate)
      ? options.minDate
      : fallback.minDate;
  const maxDate =
    options.maxDate && boatPolicyIsoToLocalDate(options.maxDate)
      ? options.maxDate
      : fallback.maxDate;
  return minDate <= maxDate
    ? { minDate, maxDate }
    : { minDate: maxDate, maxDate: minDate };
}

/**
 * Build the dependency's Sunday-first, trimmed month grid. `month` is the
 * JavaScript month number (0–11), matching DatePicker/VCalendar's numbering.
 */
export function boatPolicyCalendarDays(
  year: number,
  month: number,
  options: BoatPolicyCalendarOptions = {}
): readonly BoatPolicyCalendarDay[] {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    month < 0 ||
    month > 11
  )
    return [];
  const bounds = calendarBounds(options);
  const today = options.today ?? bounds.minDate;
  const selected = options.selectedDate;
  const first = localDateAtNoon(year, month, 1);
  const last = localDateAtNoon(year, month + 1, 0);
  // Source first-day-of-week=1 is VCalendar's Sunday number, not ISO Monday.
  const leading = first.getDay();
  const trailing = 6 - last.getDay();
  const start = localDateAtNoon(year, month, 1 - leading);
  const count = leading + last.getDate() + trailing;
  const days: BoatPolicyCalendarDay[] = [];

  for (let index = 0; index < count; index += 1) {
    const date = localDateAtNoon(
      start.getFullYear(),
      start.getMonth(),
      start.getDate() + index
    );
    const iso = boatPolicyLocalDateToIso(date) as string;
    const selectable = isBoatPolicyDateWithinBounds(iso, bounds);
    days.push({
      iso,
      day: date.getDate(),
      weekday: date.getDay(),
      inCurrentMonth: date.getMonth() === month && date.getFullYear() === year,
      selectable,
      disabled: !selectable,
      selected: selectable && iso === selected,
      currentday: iso === today,
    });
  }
  return days;
}

export function boatPolicyCalendarWeeks(
  year: number,
  month: number,
  options: BoatPolicyCalendarOptions = {}
): readonly (readonly BoatPolicyCalendarDay[])[] {
  const days = boatPolicyCalendarDays(year, month, options);
  const weeks: BoatPolicyCalendarDay[][] = [];
  for (let index = 0; index < days.length; index += 7)
    weeks.push(days.slice(index, index + 7) as BoatPolicyCalendarDay[]);
  return weeks;
}

/** Source labels are locale-generated and remain Sunday through Saturday. */
export function boatPolicyWeekdayLabels(
  locale: BoatPolicyDateLocale
): readonly string[] {
  const formatter = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const sunday = localDateAtNoon(2023, 0, 1);
  return Array.from({ length: 7 }, (_, index) =>
    formatter.format(
      localDateAtNoon(
        sunday.getFullYear(),
        sunday.getMonth(),
        sunday.getDate() + index
      )
    )
  );
}

export function boatPolicyMonthYearLabel(
  locale: BoatPolicyDateLocale,
  year: number,
  month: number
): string {
  return new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(localDateAtNoon(year, month, 1));
}

/** Source desktop/mobile `.start_date .vc-day-content` widths. */
export function boatPolicyCalendarWidth(viewportWidth: number): 44 | 50 {
  return Number.isFinite(viewportWidth) && viewportWidth <= 550 ? 44 : 50;
}

export const boatPolicyCalendarDayWidth = boatPolicyCalendarWidth;

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>\"']/g,
    character =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character
  );
}

function formattedDay(locale: BoatPolicyDateLocale, day: number): string {
  return new Intl.NumberFormat(locale, { useGrouping: false }).format(day);
}

function dayAriaLabel(locale: BoatPolicyDateLocale, iso: string): string {
  const date = boatPolicyIsoToLocalDate(iso);
  return date
    ? new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date)
    : iso;
}

export interface BoatPolicyDateRenderOptions extends BoatPolicyCalendarOptions {
  viewDate?: string;
}

function renderChevron(
  className: "prevMonth" | "nextMonth",
  path: string,
  disabled: boolean,
  label: string
): string {
  return `<div class="vc-arrow${disabled ? " is-disabled" : ""}"><div class="${className}" role="button" tabindex="${disabled ? "-1" : "0"}" aria-label="${escapeHtml(label)}" aria-disabled="${String(disabled)}" data-local-boat-calendar-nav="${className}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="${path}" fill="#526C82" fill-opacity="0.8"></path></svg></div></div>`;
}

/** Pure, deterministic HTML rendering of the source-shaped native fragment. */
export function renderBoatPolicyDateMarkup(
  locale: BoatPolicyDateLocale,
  options: BoatPolicyDateRenderOptions = {}
): string {
  const bounds = calendarBounds(options);
  const selectedDate = isBoatPolicyDateWithinBounds(
    options.selectedDate ?? "",
    bounds
  )
    ? options.selectedDate
    : bounds.minDate;
  const candidateView = options.viewDate ?? selectedDate ?? bounds.minDate;
  const view =
    boatPolicyIsoToLocalDate(candidateView) ??
    boatPolicyIsoToLocalDate(bounds.minDate) ??
    new Date();
  const year = view.getFullYear();
  const month = view.getMonth();
  const firstMonth = boatPolicyIsoToLocalDate(bounds.minDate) as Date;
  const lastMonth = boatPolicyIsoToLocalDate(bounds.maxDate) as Date;
  const viewKey = year * 12 + month;
  const minKey = firstMonth.getFullYear() * 12 + firstMonth.getMonth();
  const maxKey = lastMonth.getFullYear() * 12 + lastMonth.getMonth();
  const previousDisabled = viewKey <= minKey;
  const nextDisabled = viewKey >= maxKey;
  const weekdays = boatPolicyWeekdayLabels(locale)
    .map(
      label =>
        `<div class="vc-weekday" role="columnheader">${escapeHtml(label)}</div>`
    )
    .join("");
  const weeks = boatPolicyCalendarWeeks(year, month, {
    ...options,
    minDate: bounds.minDate,
    maxDate: bounds.maxDate,
    selectedDate,
    today: options.today ?? bounds.minDate,
  });
  const dayGrid = weeks
    .flat()
    .map(day => {
      const classes = ["vc-day"];
      if (!day.inCurrentMonth) classes.push("is-not-in-month");
      if (day.currentday) classes.push("currentday");
      if (day.disabled) classes.push("is-disabled");
      const contentClasses = ["vc-day-content", "vc-focusable"];
      if (day.disabled) contentClasses.push("is-disabled");
      const highlight = day.selected
        ? '<span class="vc-highlights" aria-hidden="true"></span>'
        : "";
      return `<div class="${classes.join(" ")}" role="gridcell" data-local-boat-date="${day.iso}" aria-selected="${String(day.selected)}" aria-disabled="${String(day.disabled)}">${highlight}<button class="${contentClasses.join(" ")}" type="button" data-local-boat-date="${day.iso}" aria-label="${escapeHtml(dayAriaLabel(locale, day.iso))}" aria-selected="${String(day.selected)}" aria-disabled="${String(day.disabled)}"${day.disabled ? " disabled" : ""}>${formattedDay(locale, day.day)}</button></div>`;
    })
    .join("");
  const fragment = boatPolicyDateNativeFragment(locale);
  const arrow = `<svg width="24" height="25" viewBox="0 0 24 25" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path fill-rule="evenodd" clip-rule="evenodd" d="${PROCEED_ARROW_PATH}" fill="#F1F4F6"></path></svg>`;
  return `<div class="boxForm_header"><h1 class="boxForm_heading">${escapeHtml(fragment.header.text)}</h1></div><div class="${fragment.calendar.className}" data-local-boat-calendar-content><div class="${fragment.calendar.containerClassName}" style="${fragment.calendar.containerStyle}"><div class="vc-container" data-local-boat-calendar-vc><div class="vc-pane-container"><div class="vc-pane-layout" style="grid-template-columns:repeat(1,1fr)"><div class="vc-pane"><div class="vc-title">${escapeHtml(boatPolicyMonthYearLabel(locale, year, month))}</div><div class="vc-weeks" role="grid" aria-label="${escapeHtml(boatPolicyMonthYearLabel(locale, year, month))}">${weekdays}${dayGrid}</div></div></div><div class="vc-arrows-container title-center">${renderChevron("prevMonth", LEFT_CHEVRON_PATH, previousDisabled, locale === "ar" ? "الشهر السابق" : "Previous month")}${renderChevron("nextMonth", RIGHT_CHEVRON_PATH, nextDisabled, locale === "ar" ? "الشهر التالي" : "Next month")}</div></div></div></div></div><button class="${fragment.proceed.className}" type="${fragment.proceed.type}" data-local-boat-calendar-proceed>${escapeHtml(fragment.proceed.text)} ${arrow}</button>`;
}

/**
 * Unscoped declarations copied from the vCalendar/vendor source excerpts.
 * The parent should prefix/scope this string and content-hash the resulting CSS.
 * Inline SVG slots intentionally replace the source's remote chevron backgrounds.
 */
export const unscopedSourceCSS = `
.calendar-container{position:absolute;margin:0 auto;width:100%;display:grid;justify-content:center;margin-top:4px!important}
.annual_calendar .calendar-container{position:absolute;left:0;right:0;margin:0 auto;width:100%;justify-content:normal}
.annual_calendar .vc-container{left:0;width:100%}
.annual_calendar .vc-pane-container{left:0}
.vc-pane-container{width:898px;position:absolute;margin:auto;border:1px solid #dae2e8;border-radius:24px;background:#fff;z-index:1;top:64px}
.vc-pane-layout{display:flex}
.vc-pane{max-width:448px;width:100%;padding:24px}
.vc-weeks{display:grid;grid-template-columns:repeat(7,1fr);position:relative;padding:0!important;grid-gap:4px 0}
.vc-weeks .vc-day{height:56px;padding:4px}
.vc-day-content,.vc-weeks .vc-day{align-items:center;justify-content:center;text-align:center;display:flex;border-radius:20px}
.vc-day-content{cursor:pointer;border:4px solid #fff;width:100%;height:100%;font-weight:400!important}
.vc-day{position:relative}
.vc-day:hover .vc-day-content{box-shadow:0 0 0 2px #dfdfff;border:1px solid rgba(43,39,255,.8);box-sizing:border-box;z-index:1;color:#000}
.vc-day-content,.vc-title{letter-spacing:-.02em;color:#141414}
.vc-day-content{font-size:15px}
.vc-weekday{height:32px}
.vc-title,.vc-weekday{align-items:center;justify-content:center;text-align:center;display:flex}
.vc-title{font-size:16px!important;line-height:24px;padding:11px;margin:0 0 6px 0;position:relative}
.is-disabled{color:#b3c0c8}
.vc-weekday{color:#778a99;font-size:12px!important;font-weight:400!important}
.start_date .calendar-container{position:relative;margin-bottom:40px}
.start_date .vc-pane-container{border:none;z-index:0}
.start_date .vc-day-content{width:50px!important;height:40px!important;font-size:18px!important}
.start_date .vc-day-content:hover{box-shadow:none!important;background:#fff!important;color:#5f26ff!important;border:none!important}
.start_date .vc-highlights+.vc-focusable{box-shadow:0 0 0 2px #dfdfff!important;background:#fff!important;color:#5f26ff!important;border:1px solid #5f26ff!important}
.start_date .vc-title{font-size:20px!important}
.start_date .vc-pane{padding:0}
.start_date .vc-title{padding:0 11px 11px 11px}
.start_date .nextMonth,.start_date .prevMonth{top:5px}
.annual_calendar .vc-focusable.is-disabled{color:#b3c0c8!important;border:none!important;box-shadow:none!important}
.vc-day-content.is-disabled:hover{border:none!important;background:none!important;box-shadow:none!important}
.vc-day-content.is-disabled:focus,.vc-day:hover .vc-day-content.is-disabled{color:#cbd5e0!important;background:none!important;box-shadow:none!important}
.vc-day:hover .vc-day-content.is-disabled{border:none!important}
.prevMonth,.nextMonth{cursor:pointer;width:24px;height:24px;position:absolute;z-index:3}
.nextMonth{right:24px}
.prevMonth{left:24px}
.annual_calendar .nextMonth{right:0}
.annual_calendar .prevMonth{left:0}
@media(max-width:550px){.start_date .vc-day-content{width:44px!important;height:39px!important;font-size:16px!important}.start_date .vc-pane{padding:0}.start_date .vc-title{justify-content:center;font-size:18px!important}.start_date .nextMonth,.start_date .prevMonth{display:block;position:static}.start_date .vc-arrows-container{top:-8px}}
.rtl .vc-container.vc-is-expanded{min-width:100%;direction:ltr}
`;

export const BOAT_POLICY_DATE_SOURCE_CSS = unscopedSourceCSS;

const installedRoots = new WeakMap<HTMLElement, () => void>();

function calendarMount(root: HTMLElement): HTMLElement | null {
  if (root.matches("[data-local-boat-calendar]")) return root;
  return root.querySelector<HTMLElement>("[data-local-boat-calendar]");
}

function monthKey(value: string): number | null {
  const date = boatPolicyIsoToLocalDate(value);
  return date ? date.getFullYear() * 12 + date.getMonth() : null;
}

/**
 * Install only the local v55 calendar owner. No form, help control, route,
 * storage, provider request, or source runtime is used by this adapter.
 */
export function installBoatPolicyDate(
  root: HTMLElement,
  options: BoatPolicyDateOptions
): () => void {
  installedRoots.get(root)?.();
  const mount = calendarMount(root);
  if (!mount) return () => {};

  const originalMarkup = mount.innerHTML;
  const bounds = boatPolicyDateBounds();
  const initial =
    options.initialDate &&
    isBoatPolicyDateWithinBounds(options.initialDate, bounds)
      ? options.initialDate
      : bounds.minDate;
  let selectedDate = initial;
  let viewDate = initial;
  let disposed = false;
  const listeners: Array<
    [EventTarget, string, EventListener, AddEventListenerOptions | boolean]
  > = [];

  const listen = (
    target: EventTarget,
    type: string,
    listener: EventListener,
    capture = true
  ) => {
    target.addEventListener(type, listener, capture);
    listeners.push([target, type, listener, capture]);
  };

  const render = () => {
    mount.innerHTML = renderBoatPolicyDateMarkup(options.locale, {
      minDate: bounds.minDate,
      maxDate: bounds.maxDate,
      selectedDate,
      today: bounds.minDate,
      viewDate,
    });
  };

  const submit = (event?: Event) => {
    if (event) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    if (!disposed && isBoatPolicyDateWithinBounds(selectedDate, bounds))
      options.onValid(selectedDate);
  };

  const onClick: EventListener = event => {
    const target = event.target;
    if (!(target instanceof Element) || !mount.contains(target)) return;

    const proceed = target.closest<HTMLElement>(
      "[data-local-boat-calendar-proceed]"
    );
    if (proceed && mount.contains(proceed)) {
      submit(event);
      return;
    }

    const navigation = target.closest<HTMLElement>(
      "[data-local-boat-calendar-nav]"
    );
    if (navigation && mount.contains(navigation)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const direction = navigation.dataset.localBoatCalendarNav;
      const current = boatPolicyIsoToLocalDate(viewDate) ?? new Date();
      current.setDate(1); // Page navigation must not overflow from a selected 29/30/31.
      current.setMonth(
        current.getMonth() + (direction === "nextMonth" ? 1 : -1)
      );
      const candidate = boatPolicyLocalDateToIso(current);
      if (!candidate) return;
      const candidateKey = monthKey(candidate) as number;
      const minKey = monthKey(bounds.minDate) as number;
      const maxKey = monthKey(bounds.maxDate) as number;
      if (candidateKey >= minKey && candidateKey <= maxKey) {
        viewDate = candidate;
        render();
      }
      return;
    }

    const day = target.closest<HTMLButtonElement>(
      "button[data-local-boat-date]"
    );
    if (!day || !mount.contains(day)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const value = day.dataset.localBoatDate;
    if (!value || day.disabled || !isBoatPolicyDateWithinBounds(value, bounds))
      return;
    selectedDate = value;
    viewDate = value;
    render();
  };

  const onKeyDown: EventListener = event => {
    if (!(event instanceof KeyboardEvent)) return;
    const target = event.target;
    if (!(target instanceof Element) || !mount.contains(target)) return;
    const isActivation = event.key === "Enter" || event.key === " ";
    if (!isActivation) return;
    const proceed = target.closest<HTMLElement>(
      "[data-local-boat-calendar-proceed]"
    );
    if (proceed && mount.contains(proceed)) {
      submit(event);
      return;
    }
    const navigation = target.closest<HTMLElement>(
      "[data-local-boat-calendar-nav]"
    );
    if (navigation && mount.contains(navigation)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      navigation.click();
      return;
    }
    const day = target.closest<HTMLButtonElement>(
      "button[data-local-boat-date]"
    );
    if (day && mount.contains(day)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!day.disabled) day.click();
    }
  };

  const onSubmit: EventListener = event => {
    const target = event.target;
    if (!(target instanceof HTMLFormElement) || !root.contains(target)) return;
    const submitter = (event as SubmitEvent).submitter;
    if (
      !(submitter instanceof Element) ||
      !mount.contains(submitter) ||
      !submitter.matches("[data-local-boat-calendar-proceed]")
    )
      return;
    submit(event);
  };

  render();
  listen(mount, "click", onClick, true);
  listen(mount, "keydown", onKeyDown, true);
  listen(root, "submit", onSubmit, true);

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    for (const [target, type, listener, capture] of listeners)
      target.removeEventListener(type, listener, capture);
    listeners.length = 0;
    mount.innerHTML = originalMarkup;
    if (installedRoots.get(root) === cleanup) installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}
