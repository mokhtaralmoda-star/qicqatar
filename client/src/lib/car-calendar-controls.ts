import { captureForPath } from "./original-flow-pages";
import { patchCarQuoteState } from "./car-quote-state";

export type CarCalendarLocale = "ar" | "en";
export type CarCalendarOverlay = "month" | "year" | null;

export type CarCalendarControlsContext = {
  locale: CarCalendarLocale;
  onNotice?: (text: string) => void;
  navigate?: (path: string) => void;
};

type CalendarCell = {
  date: Date;
  currentMonth: boolean;
  allowed: boolean;
  past: boolean;
  future: boolean;
};

type OverlayMonth = {
  index: number;
  label: string;
  disabled: boolean;
};

const installedRoots = new WeakMap<HTMLElement, () => void>();
const DAY_MS = 86_400_000;
export const SOURCE_MAX_DAYS = 30;

const COPY = {
  en: "This public static preview keeps the policy date in local DOM memory only; no policy, quote, or service request was sent.",
  ar: "تحتفظ هذه المعاينة العامة بتاريخ الوثيقة في ذاكرة DOM المحلية فقط؛ لم يُرسل أي طلب لوثيقة أو عرض سعر أو خدمة.",
} as const;

const MONTH_OVERLAY_NAMES: Record<CarCalendarLocale, readonly string[]> = {
  en: [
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
  ],
  ar: [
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
  ],
};

const WEEKDAY_NAMES: Record<CarCalendarLocale, readonly string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ar: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
};

function startOfDay(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), value.getDate());
}

function addDays(value: Date, days: number): Date {
  return new Date(
    value.getFullYear(),
    value.getMonth(),
    value.getDate() + days
  );
}

function isoDate(value: Date): string {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseIso(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  return parsed.getFullYear() === year &&
    parsed.getMonth() === month - 1 &&
    parsed.getDate() === day
    ? parsed
    : null;
}

function formatDate(value: Date): string {
  return `${String(value.getDate()).padStart(2, "0")}/${String(value.getMonth() + 1).padStart(2, "0")}/${value.getFullYear()}`;
}

function monthStart(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

function monthEnd(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth() + 1, 0);
}

function sameDay(left: Date, right: Date): boolean {
  return isoDate(left) === isoDate(right);
}

function inBounds(value: Date, min: Date, max: Date): boolean {
  return value.getTime() >= min.getTime() && value.getTime() <= max.getTime();
}

function monthContains(value: Date, min: Date, max: Date): boolean {
  return (
    monthEnd(value).getTime() >= min.getTime() &&
    monthStart(value).getTime() <= max.getTime()
  );
}

function monthName(value: Date, locale: CarCalendarLocale): string {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-QA" : "en-US", {
    month: "long",
  }).format(value);
}

function weekdayLabel(index: number, locale: CarCalendarLocale): string {
  return WEEKDAY_NAMES[locale][index] ?? "";
}

function icon(direction: "left" | "right"): string {
  const path =
    direction === "left"
      ? "M15.7071 5.29289C16.0976 5.68342 16.0976 6.31658 15.7071 6.70711L10.4142 12L15.7071 17.2929C16.0976 17.6834 16.0976 18.3166 15.7071 18.7071C15.3166 19.0976 14.6834 19.0976 14.2929 18.7071L8.29289 12.7071C7.90237 12.3166 7.90237 11.6834 8.29289 11.2929L14.2929 5.29289C14.6834 4.90237 15.3166 4.90237 15.7071 5.29289Z"
      : "M8.2929 5.29289C8.68342 4.90237 9.31658 4.90237 9.70711 5.29289L15.7071 11.2929C16.0976 11.6834 16.0976 12.3166 15.7071 12.7071L9.70711 18.7071C9.31658 19.0976 8.68342 19.0976 8.2929 18.7071C7.90237 18.3166 7.90237 17.6834 8.2929 17.2929L13.5858 12L8.2929 6.70711C7.90237 6.31658 7.90237 5.68342 8.2929 5.29289Z";
  return `<svg aria-hidden="true" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="${path}" fill="var(--colorIcnSrfPrimary)" fill-rule="evenodd"></path></svg>`;
}

function overlayBackIcon(): string {
  return `<svg aria-hidden="true" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path clip-rule="evenodd" d="M8 1C8.55229 1 9 1.44772 9 2V3L15 3V2C15 1.44772 15.4477 1 16 1C16.5523 1 17 1.44772 17 2V3.00163C17.4755 3.00489 17.891 3.01471 18.2518 3.04419C18.8139 3.09012 19.3306 3.18868 19.816 3.43597C20.5686 3.81947 21.1805 4.43139 21.564 5.18404C21.8113 5.66937 21.9099 6.18608 21.9558 6.74817C22 7.28936 22 7.95372 22 8.75868L22 17.2413C22 18.0463 22 18.7106 21.9558 19.2518C21.9099 19.8139 21.8113 20.3306 21.564 20.816C21.1805 21.5686 20.5686 22.1805 19.816 22.564C19.3306 22.8113 18.8139 22.9099 18.2518 22.9558C17.7106 23 17.0463 23 16.2413 23H7.75868C6.95372 23 6.28936 23 5.74817 22.9558C5.18608 22.9099 4.66937 22.8113 4.18404 22.564C3.43139 22.1805 2.81947 21.5686 2.43597 20.816C2.18868 20.3306 2.09012 19.8139 2.04419 19.2518C1.99998 18.7106 1.99999 18.0463 2 17.2413L2 8.7587C1.99999 7.95373 1.99998 7.28937 2.04419 6.74817C2.09012 6.18608 2.18868 5.66937 2.43597 5.18404C2.81947 4.43139 3.43139 3.81947 4.18404 3.43597C4.66937 3.18868 5.18608 3.09012 5.74818 3.04419C6.10898 3.01471 6.52454 3.00489 7 3.00163V2C7 1.44772 7.44772 1 8 1ZM7 5.00176C6.55447 5.00489 6.20463 5.01356 5.91104 5.03755C5.47262 5.07337 5.24842 5.1383 5.09202 5.21799C4.7157 5.40973 4.40973 5.71569 4.21799 6.09202C4.1383 6.24842 4.07337 6.47262 4.03755 6.91104C4.00078 7.36113 4 7.94342 4 8.8V9L20 9V8.8C20 7.94342 19.9992 7.36113 19.9624 6.91104C19.9266 6.47262 19.8617 6.24842 19.782 6.09202C19.5903 5.7157 19.2843 5.40973 18.908 5.21799C18.7516 5.1383 18.5274 5.07337 18.089 5.03755C17.7954 5.01356 17.4455 5.00489 17 5.00176V6C17 6.55228 16.5523 7 16 7C15.4477 7 15 6.55228 15 6V5L9 5V6C9 6.55228 8.55229 7 8 7C7.44772 7 7 6.55228 7 6V5.00176ZM20 11L4 11V17.2C4 18.0566 4.00078 18.6389 4.03755 19.089C4.07337 19.5274 4.1383 19.7516 4.21799 19.908C4.40973 20.2843 4.7157 20.5903 5.09202 20.782C5.24842 20.8617 5.47262 20.9266 5.91104 20.9624C6.36113 20.9992 6.94342 21 7.8 21H16.2C17.0566 21 17.6389 20.9992 18.089 20.9624C18.5274 20.9266 18.7516 20.8617 18.908 20.782C19.2843 20.5903 19.5903 20.2843 19.782 19.908C19.8617 19.7516 19.9266 19.5274 19.9624 19.089C19.9992 18.6389 20 18.0566 20 17.2L20 11Z" fill="var(--colorIcnBtnPrimaryDefault)" fill-rule="evenodd"></path></svg>`;
}

function mainFor(root: HTMLElement): HTMLElement | null {
  return root.matches(
    'main[data-original-flow-product="car"][data-product-id="car-flow-policy-date"]'
  )
    ? root
    : root.querySelector<HTMLElement>(
        'main[data-original-flow-product="car"][data-product-id="car-flow-policy-date"]'
      );
}

/** The public new-policy branch is exactly today through today + 30 days. */
export function getPublicPolicyDateBounds(today = new Date()): {
  min: Date;
  max: Date;
} {
  const min = startOfDay(today);
  return { min, max: addDays(min, SOURCE_MAX_DAYS) };
}

/** CalendarQC's visible six-week physical cell order: Sunday-first, 6 rows. */
export function getCalendarCells(
  cursor: Date,
  min: Date,
  max: Date
): CalendarCell[] {
  const first = monthStart(cursor);
  const firstCell = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(firstCell, index);
    const currentMonth =
      date.getMonth() === cursor.getMonth() &&
      date.getFullYear() === cursor.getFullYear();
    return {
      date,
      currentMonth,
      allowed: currentMonth && inBounds(date, min, max),
      past: date.getTime() < min.getTime(),
      future: date.getTime() > min.getTime(),
    };
  });
}

/** Month overlay keeps the source January..December order and disables outside-bound months. */
export function getMonthOverlay(
  cursor: Date,
  min: Date,
  max: Date,
  locale: CarCalendarLocale
): OverlayMonth[] {
  return MONTH_OVERLAY_NAMES[locale].map((label, index) => ({
    index,
    label,
    disabled: !monthContains(
      new Date(cursor.getFullYear(), index, 1),
      min,
      max
    ),
  }));
}

/** The observed year overlay is the inclusive public-bound year span, not a generic year list. */
export function getYearOverlay(min: Date, max: Date): number[] {
  return Array.from(
    { length: max.getFullYear() - min.getFullYear() + 1 },
    (_, index) => min.getFullYear() + index
  );
}

function setHidden(element: HTMLElement, hidden: boolean): void {
  element.classList.toggle("dp--hidden-el", hidden);
}

function makeOverlayBack(locale: CarCalendarLocale): HTMLButtonElement {
  const back = document.createElement("button");
  back.type = "button";
  back.className = "dp__btn dp__button dp__overlay_action dp__button_bottom";
  back.tabIndex = 0;
  back.setAttribute("aria-label", "Toggle overlay");
  back.dataset.localOverlayBack = "true";
  back.innerHTML = `${overlayBackIcon()} ${locale === "ar" ? "عودة إلى التقويم" : "Back to calendar"}`;
  return back;
}

function buildMonthOverlay(
  holder: HTMLElement,
  cursor: Date,
  min: Date,
  max: Date,
  locale: CarCalendarLocale
): void {
  const overlay = document.createElement("div");
  overlay.className = "dp__overlay dp--overlay-absolute";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-label", "Month picker overlay");
  overlay.tabIndex = 0;
  overlay.style.height = "236px";
  overlay.dataset.localOverlay = "month";

  const container = document.createElement("div");
  container.className = "dp__overlay_container dp__container_flex";
  container.setAttribute("role", "grid");
  container.style.setProperty("--dp-overlay-height", "234px");
  const header = document.createElement("div");
  header.className = "dp__selection_grid_header";
  container.append(header);

  for (let row = 0; row < 4; row += 1) {
    const rowElement = document.createElement("div");
    rowElement.className = "dp__overlay_row dp__flex_row";
    rowElement.setAttribute("role", "row");
    const rowStart = row * 3;
    const rowEnd = Math.min(rowStart + 3, 12);
    for (const month of getMonthOverlay(cursor, min, max, locale).slice(
      rowStart,
      rowEnd
    )) {
      const column = document.createElement("div");
      column.className = "dp__overlay_col";
      column.setAttribute("role", "gridcell");
      column.tabIndex = 0;
      column.dataset.localOverlayMonth = String(month.index);
      if (month.disabled) {
        column.setAttribute("aria-disabled", "true");
      } else if (month.index === cursor.getMonth()) {
        column.setAttribute("aria-selected", "true");
      }
      const cell = document.createElement("div");
      cell.className = month.disabled
        ? "dp__overlay_cell dp__overlay_cell_disabled dp__overlay_cell_pad"
        : month.index === cursor.getMonth()
          ? "dp__overlay_cell_active dp__overlay_cell_pad"
          : "dp__overlay_cell dp__overlay_cell_pad";
      cell.textContent = month.label;
      column.append(cell);
      rowElement.append(column);
    }
    container.append(rowElement);
  }
  overlay.append(container, makeOverlayBack(locale));
  holder.append(overlay);
}

function buildYearOverlay(
  holder: HTMLElement,
  cursor: Date,
  min: Date,
  max: Date,
  locale: CarCalendarLocale
): void {
  const overlay = document.createElement("div");
  overlay.className = "dp__overlay dp--overlay-absolute";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-label", "Year picker overlay");
  overlay.tabIndex = 0;
  overlay.style.height = "236px";
  overlay.dataset.localOverlay = "year";

  const container = document.createElement("div");
  container.className = "dp__overlay_container dp__container_flex";
  container.setAttribute("role", "grid");
  container.style.setProperty("--dp-overlay-height", "234px");
  const header = document.createElement("div");
  header.className = "dp__selection_grid_header";
  container.append(header);

  const row = document.createElement("div");
  row.className = "dp__overlay_row";
  row.setAttribute("role", "row");
  for (const year of getYearOverlay(min, max)) {
    const column = document.createElement("div");
    column.className = "dp__overlay_col";
    column.setAttribute("role", "gridcell");
    column.tabIndex = 0;
    column.dataset.localOverlayYear = String(year);
    if (year === cursor.getFullYear())
      column.setAttribute("aria-selected", "true");
    const cell = document.createElement("div");
    cell.className =
      year === cursor.getFullYear()
        ? "dp__overlay_cell_active dp__overlay_cell_pad"
        : "dp__overlay_cell dp__overlay_cell_pad";
    cell.textContent = String(year);
    column.append(cell);
    row.append(column);
  }
  container.append(row);
  overlay.append(container, makeOverlayBack(locale));
  holder.append(overlay);
}

function buildCalendarBody(
  body: HTMLElement,
  cursor: Date,
  selected: Date,
  min: Date,
  max: Date,
  locale: CarCalendarLocale,
  overlay: CarCalendarOverlay,
  hasUserSelection: boolean
): void {
  body.className = "dp__menu_inner";
  body.setAttribute("data-local-calendar-body", "true");
  body.setAttribute("data-calendar-min", isoDate(min));
  body.setAttribute("data-calendar-max", isoDate(max));
  body.setAttribute("role", "document");
  body.replaceChildren();

  const sourceRoot = document.createElement("div");
  sourceRoot.className = "";
  const header = document.createElement("div");
  header.className = "dp--header-wrap";
  const headerInner = document.createElement("div");
  headerInner.className = "dp__month_year_wrap";

  const previous = document.createElement("button");
  previous.type = "button";
  previous.className = "dp__btn dp--arrow-btn-nav";
  previous.tabIndex = 0;
  previous.dataset.localCalendarNav = "previous";
  previous.setAttribute("aria-label", "Previous month");
  previous.innerHTML = `<span class="dp__inner_nav">${icon("left")}</span>`;

  const monthYear = document.createElement("div");
  monthYear.className = "dp__month_year_wrap";

  const month = document.createElement("button");
  month.type = "button";
  month.className = "dp__btn dp__month_year_select";
  month.dataset.localCalendarOverlay = "month";
  month.setAttribute(
    "aria-label",
    `${monthName(cursor, locale)}-Open months overlay`
  );
  month.textContent = monthName(cursor, locale);
  setHidden(month, overlay !== null);

  const year = document.createElement("button");
  year.type = "button";
  year.className = "dp__btn dp__month_year_select";
  year.dataset.localCalendarOverlay = "year";
  year.setAttribute("aria-label", `${cursor.getFullYear()}-Open years overlay`);
  year.textContent = String(cursor.getFullYear());
  setHidden(year, overlay !== null);

  monthYear.append(month);
  if (overlay === "month")
    buildMonthOverlay(monthYear, cursor, min, max, locale);
  monthYear.append(year);
  if (overlay === "year") buildYearOverlay(monthYear, cursor, min, max, locale);

  const next = document.createElement("button");
  next.type = "button";
  next.className = "dp__btn dp--arrow-btn-nav";
  next.tabIndex = 0;
  next.dataset.localCalendarNav = "next";
  next.setAttribute("aria-label", "Next month");
  next.innerHTML = `<span class="dp__inner_nav">${icon("right")}</span>`;

  headerInner.append(previous, monthYear, next);
  header.append(headerInner);
  sourceRoot.append(header);

  const calendar = document.createElement("div");
  calendar.className = "dp__calendar";
  const grid = document.createElement("div");
  grid.setAttribute("role", "grid");

  const weekHeader = document.createElement("div");
  weekHeader.className = "dp__calendar_header";
  weekHeader.setAttribute("role", "row");
  for (let index = 0; index < 7; index += 1) {
    const cell = document.createElement("div");
    cell.className = "dp__calendar_header_item";
    cell.setAttribute("role", "gridcell");
    cell.textContent = weekdayLabel(index, locale);
    weekHeader.append(cell);
  }
  grid.append(weekHeader);

  const separator = document.createElement("div");
  separator.className = "dp__calendar_header_separator";
  grid.append(separator);

  const calendarRows = document.createElement("div");
  calendarRows.className = "dp__calendar";
  calendarRows.setAttribute("role", "rowgroup");
  for (let row = 0; row < 6; row += 1) {
    const week = document.createElement("div");
    week.className = "dp__calendar_row";
    week.setAttribute("role", "row");
    for (const cellData of getCalendarCells(cursor, min, max).slice(
      row * 7,
      row * 7 + 7
    )) {
      const item = document.createElement("div");
      item.className = "dp__calendar_item";
      item.id = `dp-${isoDate(cellData.date)}`;
      item.setAttribute("role", "gridcell");
      if (cellData.currentMonth) {
        item.tabIndex = 0;
        item.dataset.localDate = isoDate(cellData.date);
        if (!cellData.allowed) {
          item.setAttribute("aria-disabled", "true");
        } else if (sameDay(cellData.date, selected)) {
          item.setAttribute(
            "aria-selected",
            hasUserSelection ? "true" : "false"
          );
        }
      }
      const inner = document.createElement("div");
      if (!cellData.currentMonth) {
        inner.className = "dp__cell_inner";
      } else if (!cellData.allowed) {
        inner.className = `dp__cell_inner dp__cell_disabled ${cellData.past ? "dp--past" : "dp--future"}`;
      } else {
        const classes = ["dp__cell_inner", "dp__pointer"];
        if (cellData.future) classes.push("dp--future", "dp__date_hover");
        if (hasUserSelection && sameDay(cellData.date, selected))
          classes.push("dp__active_date");
        inner.className = classes.join(" ");
      }
      if (cellData.currentMonth) {
        const day = document.createElement("span");
        day.className = "ds-base-calendar-menu-day text-regular";
        day.textContent = String(cellData.date.getDate());
        inner.append(day);
      }
      item.append(inner);
      week.append(item);
    }
    calendarRows.append(week);
  }
  grid.append(calendarRows);
  calendar.append(grid);
  sourceRoot.append(calendar);
  body.append(sourceRoot);
}

/**
 * Local-only CalendarQC-compatible rendering for the public new-policy default branch.
 * It computes today..today+30 days in DOM memory and never persists or submits the date.
 */
export function installCarCalendarControls(
  root: HTMLElement,
  context: CarCalendarControlsContext
): () => void {
  installedRoots.get(root)?.();
  const main = mainFor(root);
  if (!main) return () => {};
  const calendar = main.querySelector<HTMLElement>(
    '[data-test="calendar-datepicker"]'
  );
  const body = main.querySelector<HTMLElement>(
    "[data-local-calendar-body], .dp__menu_inner"
  );
  const input = main.querySelector<HTMLInputElement>(
    'input[name="policyStartDate"]'
  );
  const proceed = main.querySelector<HTMLButtonElement>(
    '[data-local-action="runtime-submit"]'
  );
  const description = main.querySelector<HTMLElement>(
    '[data-source-conditional="new-policy-end-date"]'
  );
  if (!calendar || !body || !input || !proceed) return () => {};

  calendar.style.setProperty(
    "--dp-direction",
    context.locale === "ar" ? "rtl" : "ltr"
  );
  const { min, max } = getPublicPolicyDateBounds();
  let selected = min;
  let cursor = monthStart(min);
  let overlay: CarCalendarOverlay = null;
  let hasUserSelection = true;

  const render = () => {
    buildCalendarBody(
      body,
      cursor,
      selected,
      min,
      max,
      context.locale,
      overlay,
      hasUserSelection
    );
    input.value = isoDate(selected);
    input.dataset.localOnly = "true";
    input.setAttribute("aria-disabled", "true");
    input.title =
      context.locale === "ar"
        ? "تاريخ محلي للمعاينة فقط"
        : "Local preview date only";
    const end = new Date(
      selected.getFullYear() + 1,
      selected.getMonth(),
      selected.getDate() - 1
    );
    if (description) {
      description.hidden = false;
      description.dataset.localComputed = "new-policy-default";
      description.textContent =
        context.locale === "ar"
          ? `ستكون وثيقة التأمين الجديدة صالحة حتى ${formatDate(end)}`
          : `The new policy will be valid until\u00a0${formatDate(end)}`;
    }
    proceed.disabled = false;
    proceed.classList.remove("ds-base-button--disabled");
    proceed.removeAttribute("aria-disabled");
    proceed.dataset.localOnly = "true";
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !main.contains(target)) return;

    const overlayToggle = target.closest<HTMLElement>(
      "[data-local-calendar-overlay]"
    );
    if (overlayToggle) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const nextOverlay = overlayToggle.dataset.localCalendarOverlay;
      overlay =
        nextOverlay === "month" || nextOverlay === "year" ? nextOverlay : null;
      render();
      return;
    }

    if (target.closest("[data-local-overlay-back]")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      overlay = null;
      render();
      return;
    }

    const monthChoice = target.closest<HTMLElement>(
      "[data-local-overlay-month]"
    );
    if (monthChoice) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const index = Number(monthChoice.dataset.localOverlayMonth);
      const candidate = new Date(cursor.getFullYear(), index, 1);
      if (!Number.isNaN(index) && monthContains(candidate, min, max)) {
        cursor = candidate;
        overlay = null;
        render();
      }
      return;
    }

    const yearChoice = target.closest<HTMLElement>("[data-local-overlay-year]");
    if (yearChoice) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const year = Number(yearChoice.dataset.localOverlayYear);
      if (getYearOverlay(min, max).includes(year)) {
        cursor = new Date(year, cursor.getMonth(), 1);
        overlay = null;
        render();
      }
      return;
    }

    const navigation = target.closest<HTMLElement>("[data-local-calendar-nav]");
    if (navigation) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const delta = navigation.dataset.localCalendarNav === "next" ? 1 : -1;
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
      render();
      return;
    }

    const day = target.closest<HTMLElement>("[data-local-date]");
    if (day && main.contains(day)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const value = parseIso(day.dataset.localDate ?? null);
      if (value && inBounds(value, min, max)) {
        selected = value;
        cursor = monthStart(value);
        hasUserSelection = true;
        render();
      }
      return;
    }

    if (target.closest('[data-local-action="runtime-submit"]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
      patchCarQuoteState({ startDate: isoDate(selected) });
      context.onNotice?.(COPY[context.locale]);
      const path = `/${context.locale}/car-insurance/flow/quote`;
      const capture = captureForPath(path);
      if (capture?.productId === "car") context.navigate?.(path);
    }
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const day = target.closest<HTMLElement>("[data-local-date]");
    if (!day || !main.contains(day)) return;
    if (!["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    day.click();
  };

  render();
  main.addEventListener("click", onClick, true);
  main.addEventListener("keydown", onKeyDown, true);
  const cleanup = () => {
    main.removeEventListener("click", onClick, true);
    main.removeEventListener("keydown", onKeyDown, true);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}

export const __carCalendarTest = {
  addDays,
  formatDate,
  inBounds,
  isoDate,
  monthContains,
  monthName,
  parseIso,
  startOfDay,
};
