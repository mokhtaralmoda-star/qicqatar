import {
  LIFE_CLASSIC_DEFAULT_YEAR,
  formatLifeClassicBirth,
  lifeClassicBirthBounds,
  parseLifeClassicBirth,
} from "./life-classic-date-rules";

export type LifeClassicDatepickerLocale = "ar" | "en";
export type LifeClassicDatepickerOverlay = "month" | "year" | null;

export type LifeClassicCalendarCell = {
  date: Date;
  currentMonth: boolean;
  allowed: boolean;
  past: boolean;
  future: boolean;
};

export type LifeClassicMonthOverlayItem = {
  index: number;
  label: string;
  disabled: boolean;
};

const MONTH_NAMES: Record<LifeClassicDatepickerLocale, readonly string[]> = {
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

const WEEKDAY_NAMES: Record<LifeClassicDatepickerLocale, readonly string[]> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ar: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
};

const installedRoots = new WeakMap<HTMLElement, () => void>();
const CALENDAR_WIDTH = 368;
const MENU_WIDTH = 318;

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

function monthStart(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

function monthEnd(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth() + 1, 0);
}

function isoDate(value: Date): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

function parseIso(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
    ? date
    : null;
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

export function lifeClassicYearCursor(
  cursor: Date,
  year: number,
  min: Date,
  max: Date
): Date {
  const next = new Date(year, cursor.getMonth(), 1);
  if (monthEnd(next).getTime() < min.getTime()) return monthStart(min);
  if (next.getTime() > max.getTime()) return monthStart(max);
  return next;
}

function monthName(value: Date, locale: LifeClassicDatepickerLocale): string {
  return MONTH_NAMES[locale][value.getMonth()] ?? "";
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

/** The source calendar's Sunday-first, six-row physical cell order. */
export function getLifeClassicCalendarCells(
  cursor: Date,
  min: Date,
  max: Date,
  relativeToDate = max
): LifeClassicCalendarCell[] {
  const first = monthStart(cursor);
  const firstCell = addDays(first, -first.getDay());
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(firstCell, index);
    const currentMonth =
      date.getFullYear() === cursor.getFullYear() &&
      date.getMonth() === cursor.getMonth();
    const allowed = currentMonth && inBounds(date, min, max);
    return {
      date,
      currentMonth,
      allowed,
      past: date.getTime() <= relativeToDate.getTime(),
      future: date.getTime() > relativeToDate.getTime(),
    };
  });
}

/** The source month overlay keeps January..December order and disables outside-bound months. */
export function getLifeClassicMonthOverlay(
  cursor: Date,
  min: Date,
  max: Date,
  locale: LifeClassicDatepickerLocale
): LifeClassicMonthOverlayItem[] {
  return MONTH_NAMES[locale].map((label, index) => ({
    index,
    label,
    disabled: !monthContains(
      new Date(cursor.getFullYear(), index, 1),
      min,
      max
    ),
  }));
}

/** The source year overlay is the inclusive min/max year span in ascending order. */
export function getLifeClassicYearOverlay(min: Date, max: Date): number[] {
  return Array.from(
    { length: Math.max(0, max.getFullYear() - min.getFullYear() + 1) },
    (_, index) => min.getFullYear() + index
  );
}

function mainFor(root: HTMLElement, selector: string): HTMLElement | null {
  if (root.matches(selector)) return root;
  return root.querySelector<HTMLElement>(selector);
}

function button(
  type: "button",
  className: string,
  label: string,
  text?: string
): HTMLButtonElement {
  const element = document.createElement("button");
  element.type = type;
  element.className = className;
  element.tabIndex = 0;
  element.setAttribute("aria-label", label);
  if (text) element.textContent = text;
  return element;
}

function setHidden(element: HTMLElement, hidden: boolean): void {
  element.classList.toggle("dp--hidden-el", hidden);
}

function makeOverlayBack(
  locale: LifeClassicDatepickerLocale
): HTMLButtonElement {
  const back = button(
    "button",
    "dp__btn dp__button dp__overlay_action dp__button_bottom",
    "Toggle overlay"
  );
  back.dataset.localOverlayBack = "true";
  back.innerHTML = `${overlayBackIcon()} ${locale === "ar" ? "عودة إلى التقويم" : "Back to calendar"}`;
  return back;
}

function appendMonthOverlay(
  holder: HTMLElement,
  cursor: Date,
  min: Date,
  max: Date,
  locale: LifeClassicDatepickerLocale
): void {
  const overlay = document.createElement("div");
  overlay.className = "dp__overlay dp--overlay-absolute";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-label", "Month picker overlay");
  overlay.tabIndex = 0;
  overlay.style.height = "286px";
  overlay.dataset.localOverlay = "month";

  const container = document.createElement("div");
  container.className = "dp__overlay_container dp__container_flex";
  container.setAttribute("role", "grid");
  container.style.setProperty("--dp-overlay-height", "234px");
  const header = document.createElement("div");
  header.className = "dp__selection_grid_header";
  container.append(header);

  const choices = getLifeClassicMonthOverlay(cursor, min, max, locale);
  for (let row = 0; row < 4; row += 1) {
    const rowElement = document.createElement("div");
    rowElement.className = "dp__overlay_row dp__flex_row";
    rowElement.setAttribute("role", "row");
    for (const choice of choices.slice(row * 3, row * 3 + 3)) {
      const column = document.createElement("div");
      column.className = "dp__overlay_col";
      column.setAttribute("role", "gridcell");
      column.tabIndex = 0;
      column.dataset.localOverlayMonth = String(choice.index);
      if (choice.disabled) column.setAttribute("aria-disabled", "true");
      if (choice.index === cursor.getMonth())
        column.setAttribute("aria-selected", "true");
      const cell = document.createElement("div");
      cell.className = choice.disabled
        ? "dp__overlay_cell dp__overlay_cell_disabled dp__overlay_cell_pad"
        : choice.index === cursor.getMonth()
          ? "dp__overlay_cell_active dp__overlay_cell_pad"
          : "dp__overlay_cell dp__overlay_cell_pad";
      cell.textContent = choice.label;
      column.append(cell);
      rowElement.append(column);
    }
    container.append(rowElement);
  }
  overlay.append(container, makeOverlayBack(locale));
  holder.append(overlay);
}

function appendYearOverlay(
  holder: HTMLElement,
  cursor: Date,
  min: Date,
  max: Date,
  locale: LifeClassicDatepickerLocale
): void {
  const overlay = document.createElement("div");
  overlay.className = "dp__overlay dp--overlay-absolute";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-label", "Year picker overlay");
  overlay.tabIndex = 0;
  overlay.style.height = "286px";
  overlay.dataset.localOverlay = "year";

  const container = document.createElement("div");
  container.className = "dp__overlay_container dp__container_block";
  container.setAttribute("role", "grid");
  container.style.setProperty("--dp-overlay-height", "234px");
  const header = document.createElement("div");
  header.className = "dp__selection_grid_header";
  container.append(header);

  const years = getLifeClassicYearOverlay(min, max);
  for (let row = 0; row < Math.ceil(years.length / 3); row += 1) {
    const rowElement = document.createElement("div");
    rowElement.className = "dp__overlay_row dp__flex_row";
    rowElement.setAttribute("role", "row");
    for (const year of years.slice(row * 3, row * 3 + 3)) {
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
      rowElement.append(column);
      if (year === cursor.getFullYear()) {
        container.dataset.localCurrentYear = String(year);
        container.dataset.localCurrentYearOffset = String(row);
      }
    }
    container.append(rowElement);
  }
  overlay.append(container, makeOverlayBack(locale));
  holder.append(overlay);
  const currentRow = Number(container.dataset.localCurrentYearOffset);
  if (Number.isFinite(currentRow) && currentRow > 0)
    container.scrollTop = Math.max(0, currentRow * 32 - 88);
}

function buildCalendarBody(
  body: HTMLElement,
  cursor: Date,
  selected: Date | null,
  min: Date,
  max: Date,
  locale: LifeClassicDatepickerLocale,
  overlay: LifeClassicDatepickerOverlay,
  relativeToDate?: Date
): void {
  body.className = "dp__menu_inner";
  body.setAttribute("data-local-calendar-body", "true");
  body.setAttribute("role", "document");
  body.replaceChildren();

  const header = document.createElement("div");
  header.className = "dp--header-wrap";
  const headerInner = document.createElement("div");
  headerInner.className = "dp__month_year_wrap";

  const previous = button(
    "button",
    "dp__btn dp--arrow-btn-nav",
    "Previous month"
  );
  previous.dataset.dpElement = "action-prev";
  previous.dataset.localCalendarNav = "previous";
  previous.innerHTML = `<span class="dp__inner_nav">${icon("left")}</span>`;
  if (
    !monthContains(
      new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1),
      min,
      max
    )
  ) {
    previous.disabled = true;
    previous.setAttribute("aria-disabled", "true");
  }

  const monthYear = document.createElement("div");
  monthYear.className = "dp__month_year_wrap";
  const month = button(
    "button",
    "dp__btn dp__month_year_select",
    `${monthName(cursor, locale)}-Open months overlay`,
    monthName(cursor, locale)
  );
  month.dataset.dpElement = "overlay-month";
  month.dataset.testId = "month-toggle-overlay-0";
  month.dataset.localCalendarOverlay = "month";
  setHidden(month, overlay !== null);
  monthYear.append(month);
  if (overlay === "month")
    appendMonthOverlay(monthYear, cursor, min, max, locale);

  const year = button(
    "button",
    "dp__btn dp__month_year_select",
    `${cursor.getFullYear()}-Open years overlay`,
    String(cursor.getFullYear())
  );
  year.dataset.dpElement = "overlay-year";
  year.dataset.testId = "year-toggle-overlay-0";
  year.dataset.localCalendarOverlay = "year";
  setHidden(year, overlay !== null);
  monthYear.append(year);
  if (overlay === "year")
    appendYearOverlay(monthYear, cursor, min, max, locale);

  const next = button("button", "dp__btn dp--arrow-btn-nav", "Next month");
  next.dataset.dpElement = "action-next";
  next.dataset.localCalendarNav = "next";
  next.innerHTML = `<span class="dp__inner_nav">${icon("right")}</span>`;
  if (
    !monthContains(
      new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1),
      min,
      max
    )
  ) {
    next.disabled = true;
    next.setAttribute("aria-disabled", "true");
  }
  headerInner.append(previous, monthYear, next);
  header.append(headerInner);
  body.append(header);

  const calendar = document.createElement("div");
  calendar.className = "dp__calendar";
  const grid = document.createElement("div");
  grid.setAttribute("role", "grid");
  const weekHeader = document.createElement("div");
  weekHeader.className = "dp__calendar_header";
  weekHeader.setAttribute("role", "row");
  WEEKDAY_NAMES[locale].forEach(label => {
    const cell = document.createElement("div");
    cell.className = "dp__calendar_header_item";
    cell.setAttribute("role", "gridcell");
    cell.dataset.testId = "calendar-header";
    cell.textContent = label;
    weekHeader.append(cell);
  });
  grid.append(weekHeader);
  const separator = document.createElement("div");
  separator.className = "dp__calendar_header_separator";
  grid.append(separator);

  const rows = document.createElement("div");
  rows.className = "dp__calendar";
  rows.setAttribute("role", "rowgroup");
  for (let row = 0; row < 6; row += 1) {
    const rowElement = document.createElement("div");
    rowElement.className = "dp__calendar_row";
    rowElement.setAttribute("role", "row");
    for (const cellData of getLifeClassicCalendarCells(
      cursor,
      min,
      max,
      relativeToDate
    ).slice(row * 7, row * 7 + 7)) {
      const item = document.createElement("div");
      item.className = "dp__calendar_item";
      item.id = `dp-${isoDate(cellData.date)}`;
      item.setAttribute("role", "gridcell");
      if (cellData.currentMonth) {
        item.tabIndex = 0;
        item.dataset.localDate = isoDate(cellData.date);
        if (!cellData.allowed) item.setAttribute("aria-disabled", "true");
        if (cellData.allowed && selected && sameDay(cellData.date, selected))
          item.setAttribute("aria-selected", "true");
      }
      const inner = document.createElement("div");
      if (!cellData.currentMonth) {
        inner.className = "dp__cell_inner";
      } else if (!cellData.allowed) {
        inner.className = `dp__cell_inner dp__cell_disabled ${cellData.past ? "dp--past" : "dp--future"}`;
      } else {
        inner.className = `dp__cell_inner dp__pointer ${cellData.past ? "dp--past" : "dp--future"} dp__date_hover${selected && sameDay(cellData.date, selected) ? " dp__active_date" : ""}`;
      }
      if (cellData.currentMonth) {
        const day = document.createElement("span");
        day.className = "ds-base-calendar-menu-day text-regular";
        day.textContent = String(cellData.date.getDate());
        inner.append(day);
      }
      item.append(inner);
      rowElement.append(item);
    }
    rows.append(rowElement);
  }
  grid.append(rows);
  calendar.append(grid);
  body.append(calendar);
}

function calendarTopWithinBoundary(
  top: number,
  height: number,
  viewportBottom?: number
): number {
  const boundedTop =
    typeof viewportBottom === "number" && Number.isFinite(viewportBottom)
      ? Math.min(top, viewportBottom - height - 8)
      : top;
  return Math.max(8, Math.round(boundedTop));
}

function anchorPortal(
  portal: HTMLElement,
  input: HTMLInputElement,
  viewportBottom?: () => number | undefined
): void {
  const rect = input.getBoundingClientRect();
  const viewportWidth =
    window.innerWidth || document.documentElement.clientWidth || CALENDAR_WIDTH;
  const viewportHeight =
    window.innerHeight || document.documentElement.clientHeight || 800;
  const width = Math.min(CALENDAR_WIDTH, Math.max(0, viewportWidth - 16));
  const estimatedHeight = 430;
  let left = Math.min(
    Math.max(8, rect.left),
    Math.max(8, viewportWidth - width - 8)
  );
  let top = rect.bottom + 8;
  if (top + estimatedHeight > viewportHeight - 8 && rect.top > estimatedHeight)
    top = rect.top - estimatedHeight - 8;
  left = Math.round(left);
  portal.style.left = `${left}px`;
  const height =
    portal.firstElementChild?.getBoundingClientRect().height || estimatedHeight;
  top = calendarTopWithinBoundary(top, height, viewportBottom?.());
  portal.style.top = `${top}px`;
}

export type LifeClassicDatepickerOptions = {
  locale: LifeClassicDatepickerLocale;
  scopeSelector?: string;
  bounds?: { min: Date; max: Date };
  defaultDate?: Date;
  parse?: (value: string) => Date | null;
  format?: (value: Date) => string;
  calendarLabel?: string;
  footerText?: () => string;
  relativeToDate?: Date;
  /** Optional visible viewport boundary, e.g. the top of a fixed mobile footer. */
  viewportBottom?: () => number | undefined;
};

/** Source-shaped local calendar. DOB defaults remain unchanged; policy dates use explicit bounds. */
export function installLifeClassicDatepicker(
  root: HTMLElement,
  input: HTMLInputElement,
  options: LifeClassicDatepickerOptions
): () => void {
  installedRoots.get(root)?.();
  const main = mainFor(
    root,
    options.scopeSelector ?? 'main[data-product-id="life-health-flow-classic"]'
  );
  if (!main || !main.contains(input)) return () => {};

  const locale = options.locale;
  const { min, max } = options.bounds ?? lifeClassicBirthBounds();
  const parse = options.parse ?? parseLifeClassicBirth;
  const format = options.format ?? formatLifeClassicBirth;
  const defaultDate =
    options.defaultDate ?? new Date(LIFE_CLASSIC_DEFAULT_YEAR, 0, 1);
  const component =
    input.closest<HTMLElement>('[data-test="InputDateQC"]') ??
    input.parentElement;
  let portal: HTMLElement | null = null;
  let outer: HTMLElement | null = null;
  let selected = parse(input.value);
  if (selected && !inBounds(selected, min, max)) selected = null;
  let cursor = monthStart(selected ?? defaultDate);
  let overlay: LifeClassicDatepickerOverlay = null;
  let cleaned = false;

  const close = (restoreFocus = true) => {
    const focusedInside = Boolean(portal?.contains(document.activeElement));
    portal?.removeEventListener("click", onPortalClick);
    portal?.remove();
    portal = null;
    outer = null;
    overlay = null;
    if (restoreFocus && focusedInside && input.isConnected)
      input.focus({ preventScroll: true });
  };

  const render = () => {
    if (!portal || !outer) return;
    const innerShell = outer.querySelector<HTMLElement>(
      "[data-local-calendar-shell]"
    );
    const body = outer.querySelector<HTMLElement>(".dp__menu_inner");
    if (!innerShell || !body) return;
    buildCalendarBody(
      body,
      cursor,
      selected,
      min,
      max,
      locale,
      overlay,
      options.relativeToDate
    );
    if (options.footerText) {
      let footer = outer.querySelector<HTMLElement>(
        "[data-local-calendar-footer]"
      );
      if (!footer) {
        footer = document.createElement("div");
        footer.className =
          "dp__action_extra ds-base-calendar__action-extra text-small-regular";
        footer.dataset.localCalendarFooter = "true";
        footer.style.textAlign = "center";
        outer.append(footer);
      }
      footer.textContent = options.footerText();
    }
    if (overlay) {
      const active = outer.querySelector<HTMLElement>(
        `.dp__overlay[role="dialog"] [data-local-overlay-${overlay === "month" ? "month" : "year"}][aria-selected="true"]`
      );
      active?.focus({ preventScroll: true });
    }
    if (options.viewportBottom) {
      anchorPortal(portal, input, options.viewportBottom);
      if (overlay === "year") {
        const list = outer.querySelector<HTMLElement>(
          ".dp__overlay_container.dp__container_block"
        );
        const current = list?.querySelector<HTMLElement>(
          '[data-local-overlay-year][aria-selected="true"]'
        );
        if (list && current) {
          const itemRect = current.getBoundingClientRect();
          const listRect = list.getBoundingClientRect();
          list.scrollTop +=
            itemRect.top -
            listRect.top -
            (list.clientHeight - itemRect.height) / 2;
        }
      }
    }
  };

  const open = (focusMenu = false) => {
    if (cleaned) return;
    if (portal) {
      close();
      return;
    }
    const manualDate = parse(input.value);
    if (manualDate && inBounds(manualDate, min, max)) {
      selected = manualDate;
      cursor = monthStart(manualDate);
    } else if (!input.value.trim()) {
      selected = null;
      cursor = monthStart(defaultDate);
    }
    portal = document.createElement("div");
    portal.className = `ds-base-calendar${locale === "ar" ? " ds-base-calendar--rtl" : ""}`;
    portal.setAttribute("data-v-f0d0aab0", "");
    portal.style.position = "fixed";
    portal.style.zIndex = "99999";
    portal.style.setProperty("--calendar-width", `${CALENDAR_WIDTH}px`);
    portal.style.setProperty("--dp-menu-width", `${MENU_WIDTH}px`);
    portal.style.setProperty("--dp-direction", locale === "ar" ? "rtl" : "ltr");

    outer = document.createElement("div");
    outer.tabIndex = 0;
    outer.className = `dp__menu dp__menu_index ds-base-calendar-menu dp__theme_light${locale === "ar" ? " ds-base-calendar--rtl" : ""}`;
    outer.setAttribute("role", "dialog");
    outer.setAttribute(
      "aria-label",
      options.calendarLabel ??
        (locale === "ar" ? "اختيار تاريخ الميلاد" : "Date of birth picker")
    );
    outer.style.setProperty("--calendar-width", `${CALENDAR_WIDTH}px`);
    outer.style.setProperty("--dp-menu-width", `${MENU_WIDTH}px`);
    outer.dataset.localDatepicker = "life-classic";

    const arrow = document.createElement("div");
    arrow.className = "dp__arrow_top";
    const shell = document.createElement("div");
    shell.dataset.localCalendarShell = "true";
    const instance = document.createElement("div");
    instance.className = "dp__instance_calendar";
    instance.setAttribute("role", "document");
    const body = document.createElement("div");
    body.className = "dp__menu_inner";
    instance.append(body);
    shell.append(instance);
    outer.append(arrow, shell);
    portal.append(outer);
    main.append(portal);
    portal.addEventListener("click", onPortalClick);
    anchorPortal(portal, input, options.viewportBottom);
    render();
    if (focusMenu) outer.focus({ preventScroll: true });
    else input.focus({ preventScroll: true });
  };

  const onComponentClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !component?.contains(target)) return;
    const isInput = target === input;
    const isCalendarControl = Boolean(
      target.closest(
        "button,[role=button],svg,[data-test*=calendar i],[aria-label*=calendar i]"
      )
    );
    if (isInput) {
      if (!portal) open();
    } else if (isCalendarControl) open();
  };

  const onInputKeyDown = (event: KeyboardEvent) => {
    if (event.altKey && event.key === "ArrowDown") {
      event.preventDefault();
      open(true);
    }
  };

  const onDocumentClick = (event: MouseEvent) => {
    if (!portal) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (portal.contains(target) || component?.contains(target)) return;
    close();
  };

  const onDocumentKeyDown = (event: KeyboardEvent) => {
    if (!portal) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close();
      return;
    }
    const target = event.target;
    if (!(target instanceof HTMLElement) || !outer?.contains(target)) return;
    if (!["Enter", " "].includes(event.key)) return;
    const choice = target.closest<HTMLElement>(
      "[data-local-date], [data-local-overlay-month], [data-local-overlay-year]"
    );
    if (choice) {
      event.preventDefault();
      choice.click();
    }
  };

  const onPortalClick = (event: MouseEvent) => {
    if (!portal || !outer) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const nav = target.closest<HTMLElement>("[data-local-calendar-nav]");
    if (nav) {
      event.preventDefault();
      const delta = nav.dataset.localCalendarNav === "next" ? 1 : -1;
      const next = new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
      if (monthContains(next, min, max)) {
        cursor = next;
        overlay = null;
        render();
      }
      return;
    }
    const toggle = target.closest<HTMLElement>("[data-local-calendar-overlay]");
    if (toggle) {
      event.preventDefault();
      overlay =
        toggle.dataset.localCalendarOverlay === "year" ? "year" : "month";
      render();
      return;
    }
    if (target.closest("[data-local-overlay-back]")) {
      event.preventDefault();
      overlay = null;
      render();
      outer.focus({ preventScroll: true });
      return;
    }
    const monthChoice = target.closest<HTMLElement>(
      "[data-local-overlay-month]"
    );
    if (monthChoice) {
      event.preventDefault();
      const index = Number(monthChoice.dataset.localOverlayMonth);
      const next = new Date(cursor.getFullYear(), index, 1);
      if (
        !monthChoice.hasAttribute("aria-disabled") &&
        monthContains(next, min, max)
      ) {
        cursor = next;
        overlay = null;
        render();
        outer.focus({ preventScroll: true });
      }
      return;
    }
    const yearChoice = target.closest<HTMLElement>("[data-local-overlay-year]");
    if (yearChoice) {
      event.preventDefault();
      const year = Number(yearChoice.dataset.localOverlayYear);
      if (getLifeClassicYearOverlay(min, max).includes(year)) {
        cursor = lifeClassicYearCursor(cursor, year, min, max);
        overlay = null;
        render();
        outer.focus({ preventScroll: true });
      }
      return;
    }
    const day = target.closest<HTMLElement>("[data-local-date]");
    if (!day || day.getAttribute("aria-disabled") === "true") return;
    event.preventDefault();
    const date = parseIso(day.dataset.localDate);
    if (!date || !inBounds(date, min, max)) return;
    selected = date;
    cursor = monthStart(date);
    input.value = format(date);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    close();
  };

  component?.addEventListener("click", onComponentClick, true);
  input.addEventListener("keydown", onInputKeyDown);
  document.addEventListener("click", onDocumentClick, true);
  document.addEventListener("keydown", onDocumentKeyDown, true);

  const onViewportChange = () => {
    if (portal) anchorPortal(portal, input, options.viewportBottom);
  };
  window.addEventListener("resize", onViewportChange);
  window.addEventListener("scroll", onViewportChange, true);

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    component?.removeEventListener("click", onComponentClick, true);
    input.removeEventListener("keydown", onInputKeyDown);
    document.removeEventListener("click", onDocumentClick, true);
    document.removeEventListener("keydown", onDocumentKeyDown, true);
    window.removeEventListener("resize", onViewportChange);
    window.removeEventListener("scroll", onViewportChange, true);
    close(false);
    selected = null;
    cursor = monthStart(defaultDate);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  return cleanup;
}

export const __lifeClassicDatepickerTest = {
  calendarTopWithinBoundary,
  inBounds,
  isoDate,
  monthContains,
  monthName,
  parseIso,
  startOfDay,
};
