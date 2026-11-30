import type { AccidentsLocale } from "./accidents";
import {
  ACCIDENTS_DOB_MONTHS,
  ACCIDENTS_DOB_WEEKDAYS,
  accidentsDobCells,
  accidentsDobKeyboardPage,
  accidentsDobMenuCursor,
  accidentsDobMenuDate,
  accidentsDobPageAllowed,
  type AccidentsDobBounds,
  type AccidentsDobCell,
  type AccidentsDobCursor,
} from "./accidents-dob";

export type AccidentsIdDateBounds = AccidentsDobBounds;
export type AccidentsIdDateCell = AccidentsDobCell;
export type AccidentsIdDateCursor = AccidentsDobCursor;

const ENGLISH_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

const FIELD_ATTRIBUTES = [
  "autocomplete",
  "data-private",
  "data-hj-suppress",
  "aria-haspopup",
  "aria-expanded",
  "aria-controls",
  "aria-activedescendant",
] as const;

type AttributeSnapshot = {
  present: boolean;
  value: string | null;
};

type FieldSnapshot = {
  disabled: boolean;
  readOnly: boolean;
  value: string;
  className: string;
  attributes: Map<string, AttributeSnapshot>;
};

function snapshotAttributes(
  element: HTMLElement,
  names: readonly string[]
): Map<string, AttributeSnapshot> {
  return new Map(
    names.map(name => [
      name,
      {
        present: element.hasAttribute(name),
        value: element.getAttribute(name),
      },
    ])
  );
}

function restoreAttributes(
  element: HTMLElement,
  attributes: Map<string, AttributeSnapshot>
): void {
  attributes.forEach((snapshot, name) => {
    if (snapshot.present) element.setAttribute(name, snapshot.value ?? "");
    else element.removeAttribute(name);
  });
}

function localDate(year: number, month: number, day: number): Date {
  return new Date(year, month, day);
}

function cloneDate(date: Date | null): Date | null {
  return date ? new Date(date.getTime()) : null;
}

function iso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function parseIso(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = localDate(year, month - 1, day);
  return iso(date) === value ? date : null;
}

function validDate(value: Date | null | undefined): value is Date {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

function sameDate(left: Date | null, right: Date | null): boolean {
  return Boolean(left && right && iso(left) === iso(right));
}

/** Source UserIdForm: tomorrow through the same local calendar day 30 years later. */
export function accidentsIdDateBounds(now = new Date()): AccidentsIdDateBounds {
  const min = localDate(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const max = localDate(now.getFullYear() + 30, now.getMonth(), now.getDate());
  return { min, max };
}

export function accidentsIdDateYears(bounds: AccidentsIdDateBounds): number[] {
  return Array.from(
    { length: bounds.max.getFullYear() - bounds.min.getFullYear() + 1 },
    (_, index) => bounds.min.getFullYear() + index
  );
}

export function accidentsIdDateAllowed(
  date: Date,
  bounds: AccidentsIdDateBounds
): boolean {
  return (
    date.getTime() >= bounds.min.getTime() &&
    date.getTime() <= bounds.max.getTime()
  );
}

export function accidentsIdDateCells(
  cursor: Date,
  bounds: AccidentsIdDateBounds
): AccidentsIdDateCell[] {
  return accidentsDobCells(cursor, bounds);
}

/** The captured native selectMonth/selectYear upper-bound cursor rule. */
export function accidentsIdDateMenuCursor(
  cursor: AccidentsIdDateCursor,
  kind: "month" | "year",
  value: number,
  bounds: AccidentsIdDateBounds
): AccidentsIdDateCursor {
  return accidentsDobMenuCursor(cursor, kind, value, bounds);
}

/** The captured native boundary-day rule, including JavaScript Date rollover. */
export function accidentsIdDateMenuDate(
  cursor: AccidentsIdDateCursor,
  selected: Date,
  bounds: AccidentsIdDateBounds
): Date {
  return accidentsDobMenuDate(cursor, selected, bounds);
}

export function accidentsIdDatePageAllowed(
  date: Date,
  bounds: AccidentsIdDateBounds
): boolean {
  return accidentsDobPageAllowed(date, bounds);
}

export function accidentsIdDateKeyboardPage(
  date: Date,
  direction: -1 | 1,
  byYear = false
): Date {
  return accidentsDobKeyboardPage(date, direction, byYear);
}

/** Exact public input format: d MMMM yyyy, with a leading RLM for Arabic. */
export function accidentsIdDateFormat(
  date: Date | null,
  locale: AccidentsLocale
): string {
  if (!validDate(date)) return "";
  const prefix = locale === "ar" ? "\u200f" : "";
  return `${prefix}${date.getDate()} ${ACCIDENTS_DOB_MONTHS[locale][date.getMonth()]} ${date.getFullYear()}`;
}

export const accidentsIdFormatDate = accidentsIdDateFormat;

function dateLabel(date: Date, locale: AccidentsLocale): string {
  const weekday =
    locale === "ar"
      ? ACCIDENTS_DOB_WEEKDAYS.ar[date.getDay()]
      : ENGLISH_WEEKDAYS[date.getDay()];
  const month = ACCIDENTS_DOB_MONTHS[locale][date.getMonth()];
  return locale === "ar"
    ? `${weekday}، ${date.getDate()} ${month} ${date.getFullYear()}`
    : `${weekday}, ${month} ${date.getDate()}, ${date.getFullYear()}`;
}

function findDatePicker(
  root: HTMLElement,
  scopeSelector = ".pab-user-id",
  fieldSelector = ".datepicker"
): HTMLElement | null {
  if (root.matches(fieldSelector) && root.closest(scopeSelector)) return root;
  const scope = root.matches(scopeSelector)
    ? root
    : root.querySelector<HTMLElement>(scopeSelector);
  return scope?.querySelector<HTMLElement>(fieldSelector) ?? null;
}

function getFieldSnapshot(field: HTMLInputElement): FieldSnapshot {
  return {
    disabled: field.disabled,
    readOnly: field.readOnly,
    value: field.value,
    className: field.className,
    attributes: snapshotAttributes(field, [
      "class",
      "value",
      ...FIELD_ATTRIBUTES,
    ]),
  };
}

function restoreField(field: HTMLInputElement, snapshot: FieldSnapshot): void {
  field.disabled = snapshot.disabled;
  field.readOnly = snapshot.readOnly;
  field.value = snapshot.value;
  field.className = snapshot.className;
  restoreAttributes(field, snapshot.attributes);
}

function setPrivateDateField(field: HTMLInputElement): void {
  field.disabled = false;
  field.readOnly = true;
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");
}

function setDisplay(element: HTMLElement, visible: boolean): void {
  if (visible) element.style.removeProperty("display");
  else element.style.display = "none";
}

export type AccidentsIdDateControllerOptions = {
  locale: AccidentsLocale;
  onSelect: (date: Date | null) => boolean;
  onHelp: () => void;
  /** Optional field scoping for another source form using this native renderer. */
  scopeSelector?: string;
  fieldSelector?: string;
  /** Optional renderer bounds/anchor; omitted values preserve the QID defaults. */
  bounds?: AccidentsIdDateBounds;
  defaultDate?: Date | null;
  initialValue?: Date | null;
  /** QID uses the question/help affordance; native member DOB does not. */
  questionHelp?: boolean;
  idPrefix?: string;
};

export type AccidentsIdDateController = {
  getValue: () => Date | null;
  close: () => void;
  reset: () => void;
  dispose: () => void;
};

/**
 * Install only the captured native desktop expiry-date behavior. This adapter
 * owns no form validation, navigation, storage, network, or submit handling.
 */
export function installAccidentsIdDateControls(
  root: HTMLElement,
  options: AccidentsIdDateControllerOptions
): AccidentsIdDateController {
  const noop: AccidentsIdDateController = {
    getValue: () => null,
    close: () => undefined,
    reset: () => undefined,
    dispose: () => undefined,
  };
  const host = findDatePicker(
    root,
    options.scopeSelector,
    options.fieldSelector
  );
  if (!host) return noop;

  const expiryInput = host.querySelector<HTMLInputElement>(
    "[data-accidents-id-expiry], .datepicker-desktop__input"
  );
  const calendar = host.querySelector<HTMLElement>(
    ".dobPicker > .dobPicker_calendar, .dobPicker_calendar"
  );
  const popup = host.querySelector<HTMLElement>(".dobPicker");
  const weeks = calendar?.querySelector<HTMLElement>(".vc-weeks");
  const monthInput = calendar?.querySelector<HTMLInputElement>(
    'input[name="month"]'
  );
  const yearInput =
    calendar?.querySelector<HTMLInputElement>('input[name="year"]');
  const monthMenu =
    monthInput?.parentElement?.querySelector<HTMLElement>(".selectDob");
  const yearMenu =
    yearInput?.parentElement?.querySelector<HTMLElement>(".selectDob");
  const monthList = monthMenu?.querySelector<HTMLElement>(".overflowww");
  const yearList = yearMenu?.querySelector<HTMLElement>(".overflowww");
  if (
    !expiryInput ||
    !calendar ||
    !popup ||
    !weeks ||
    !monthInput ||
    !yearInput ||
    !monthMenu ||
    !yearMenu ||
    !monthList ||
    !yearList
  )
    return noop;

  const ownerDocument = root.ownerDocument;
  const initialCalendarMarkup = calendar.innerHTML;
  const expirySnapshot = getFieldSnapshot(expiryInput);
  const headerSnapshots = new Map([
    [monthInput, getFieldSnapshot(monthInput)],
    [yearInput, getFieldSnapshot(yearInput)],
  ]);
  const helpButton =
    options.questionHelp === false
      ? null
      : host.querySelector<HTMLButtonElement>(".datepicker-desktop__help-icon");
  const helpSnapshot = helpButton
    ? {
        className: helpButton.className,
        hidden: helpButton.hidden,
        ariaHidden: helpButton.getAttribute("aria-hidden"),
        ariaLabel: helpButton.getAttribute("aria-label"),
      }
    : null;
  const initialPopupStyle = popup.getAttribute("style");

  const bounds = options.bounds ?? accidentsIdDateBounds();
  const years = accidentsIdDateYears(bounds);
  // DatePickerDesktop.created() falls back to maxDate when value_ and
  // defaultDateToSet are empty; preserve that QID blank-screen default unless
  // a source adapter supplies its own blank anchor (member DOB uses today).
  const defaultDate =
    validDate(options.defaultDate) &&
    accidentsIdDatePageAllowed(options.defaultDate, bounds)
      ? new Date(options.defaultDate)
      : new Date(bounds.max);
  const initialValue =
    validDate(options.initialValue) &&
    accidentsIdDateAllowed(options.initialValue, bounds)
      ? new Date(options.initialValue)
      : null;
  const initialView = new Date(
    (initialValue ?? defaultDate).getFullYear(),
    (initialValue ?? defaultDate).getMonth(),
    1
  );
  const blankView = new Date(
    defaultDate.getFullYear(),
    defaultDate.getMonth(),
    1
  );
  let selected: Date | null = initialValue;
  let view = new Date(initialView);
  let cursor: AccidentsIdDateCursor = {
    year: (initialValue ?? defaultDate).getFullYear(),
    month: (initialValue ?? defaultDate).getMonth(),
  };
  let activeDate = new Date(initialValue ?? defaultDate);
  let openMenu: "month" | "year" | null = null;
  let activeIndex = 0;
  let inputFocused = false;
  let calendarOpen = false;
  let disposed = false;
  let rendering = false;

  const highlightSource =
    calendar.querySelector<HTMLElement>(".vc-highlights") ??
    calendar.querySelector<HTMLElement>(".vc-highlight");

  const inputs = { month: monthInput, year: yearInput } as const;
  const menus = { month: monthMenu, year: yearMenu } as const;
  const lists = { month: monthList, year: yearList } as const;

  const closeMenus = () => {
    (Object.keys(menus) as Array<"month" | "year">).forEach(kind => {
      setDisplay(menus[kind], false);
      inputs[kind].setAttribute("aria-expanded", "false");
      inputs[kind].removeAttribute("aria-activedescendant");
    });
    openMenu = null;
  };

  const updateIcon = () => {
    if (!helpButton || options.questionHelp === false) return;
    const showingClear = inputFocused && Boolean(selected);
    helpButton.hidden = !showingClear && inputFocused;
    helpButton.classList.toggle("is-clear", showingClear);
    if (showingClear) {
      helpButton.setAttribute("aria-label", "Clear");
      helpButton.removeAttribute("aria-hidden");
    } else if (inputFocused) {
      helpButton.setAttribute("aria-hidden", "true");
      helpButton.setAttribute("aria-label", "Help");
    } else {
      helpButton.removeAttribute("aria-hidden");
      helpButton.setAttribute("aria-label", "Help");
    }
  };

  const makeHighlight = (): HTMLElement => {
    if (highlightSource) {
      if (highlightSource.classList.contains("vc-highlights"))
        return highlightSource.cloneNode(true) as HTMLElement;
      const wrapper = ownerDocument.createElement("div");
      wrapper.className = "vc-highlights";
      wrapper.appendChild(highlightSource.cloneNode(true));
      return wrapper;
    }
    const wrapper = ownerDocument.createElement("div");
    wrapper.className = "vc-highlights";
    const highlight = ownerDocument.createElement("div");
    highlight.className = "vc-highlight";
    highlight.style.width = "100%";
    highlight.style.height = "100%";
    wrapper.appendChild(highlight);
    return wrapper;
  };

  const render = (focusDate?: Date, moveFocus = false) => {
    // Removing the previously focused day fires focusout with no relatedTarget.
    // It is an internal redraw, not a request to close the native popup.
    rendering = true;
    weeks.querySelectorAll<HTMLElement>(".vc-day").forEach(day => day.remove());
    const cells = accidentsIdDateCells(view, bounds);
    const viewStart = new Date(view.getFullYear(), view.getMonth(), 1);
    const monthDays = new Date(
      view.getFullYear(),
      view.getMonth() + 1,
      0
    ).getDate();
    const monthWeeks = Math.ceil((viewStart.getDay() + monthDays) / 7);

    cells.forEach((cell, index) => {
      const date = cell.date;
      const day = date.getDate();
      const dateMonthDays = new Date(
        date.getFullYear(),
        date.getMonth() + 1,
        0
      ).getDate();
      const week = Math.ceil(
        (new Date(date.getFullYear(), date.getMonth(), 1).getDay() + day) / 7
      );
      const cellMonthWeeks = Math.ceil(
        (new Date(date.getFullYear(), date.getMonth(), 1).getDay() +
          dateMonthDays) /
          7
      );
      const classes = [
        "vc-day",
        `id-${iso(date)}`,
        `day-${day}`,
        `day-from-end-${dateMonthDays - day + 1}`,
        `weekday-${date.getDay() + 1}`,
        `weekday-position-${date.getDay() + 1}`,
        `weekday-ordinal-${Math.ceil(day / 7)}`,
        `weekday-ordinal-from-end-${Math.ceil((dateMonthDays - day + 1) / 7)}`,
        `week-${week}`,
        `week-from-end-${cellMonthWeeks - week + 1}`,
      ];
      if (day === 1) classes.push("is-first-day");
      if (day === dateMonthDays) classes.push("is-last-day");
      classes.push(
        cell.inMonth
          ? "in-month"
          : date.getTime() < viewStart.getTime()
            ? "in-prev-month"
            : "in-next-month"
      );
      if (index < 7) classes.push("on-top");
      if (index >= cells.length - 7) classes.push("on-bottom");
      if (index % 7 === 0) classes.push("on-left");
      if (index % 7 === 6) classes.push("on-right");
      classes.push("vc-day-box-center-center");
      if (!cell.inMonth) classes.push("is-not-in-month");

      const element = ownerDocument.createElement("div");
      element.className = classes.join(" ");
      element.setAttribute("data-v-4420d078", "");
      element.setAttribute("data-v-74ad501d", "");
      const isSelected = sameDate(date, selected);
      if (isSelected) element.appendChild(makeHighlight());

      const content = ownerDocument.createElement("span");
      content.className = `vc-day-content vc-focusable${cell.allowed ? "" : " is-disabled"}`;
      content.setAttribute("data-v-4420d078", "");
      content.setAttribute("role", "button");
      content.setAttribute("aria-label", dateLabel(date, options.locale));
      content.setAttribute("aria-disabled", String(!cell.allowed));
      content.setAttribute("aria-pressed", String(isSelected));
      content.dataset.accidentsIdDate = iso(date);
      content.dataset.dobDate = iso(date);
      content.textContent = String(day);
      if (cell.inMonth) {
        content.tabIndex =
          focusDate && sameDate(date, focusDate)
            ? 0
            : !focusDate && isSelected
              ? 0
              : -1;
      } else content.tabIndex = -1;
      if (isSelected) {
        content.style.fontWeight = "var(--font-bold)";
        content.style.color = "var(--white)";
      }
      element.appendChild(content);
      weeks.appendChild(element);
    });

    const title = calendar.querySelector<HTMLElement>(".vc-title");
    if (title)
      title.textContent = `${ACCIDENTS_DOB_MONTHS[options.locale][view.getMonth()]} ${view.getFullYear()}`;
    // Opening/selecting a menu must preserve the input's native focus. Only
    // calendar keyboard navigation deliberately transfers focus to a day.
    if (calendarOpen && moveFocus && focusDate) {
      weeks
        .querySelector<HTMLElement>(
          `[data-accidents-id-date="${iso(focusDate)}"]`
        )
        ?.focus({ preventScroll: true });
    }
    rendering = false;
  };

  const updateFields = () => {
    monthInput.value = ACCIDENTS_DOB_MONTHS[options.locale][cursor.month];
    yearInput.value = String(cursor.year);
  };

  const focusMenuOption = (scroll: boolean) => {
    if (!openMenu) return;
    const options = lists[openMenu].querySelectorAll<HTMLElement>(
      "[data-accidents-id-option]"
    );
    if (!options.length) return;
    activeIndex = Math.max(0, Math.min(options.length - 1, activeIndex));
    options.forEach((option, index) =>
      option.setAttribute("aria-selected", String(index === activeIndex))
    );
    const option = options[activeIndex];
    inputs[openMenu].setAttribute("aria-activedescendant", option.id);
    if (scroll) {
      const list = option.parentElement;
      if (!list) return;
      if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
      else if (
        option.offsetTop + option.offsetHeight >
        list.scrollTop + list.clientHeight
      )
        list.scrollTop =
          option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  };

  const toggleMenu = (kind: "month" | "year", force = false) => {
    const wasOpen = openMenu === kind;
    closeMenus();
    if (wasOpen && !force) return;
    openMenu = kind;
    setDisplay(menus[kind], true);
    inputs[kind].setAttribute("aria-expanded", "true");
    activeIndex = kind === "month" ? cursor.month : years.indexOf(cursor.year);
    if (kind === "year") {
      const rowHeight = yearInput.clientHeight + 1;
      yearList.scrollTop = Math.max(0, activeIndex * rowHeight - rowHeight);
    }
    focusMenuOption(false);
  };

  const selectOption = (kind: "month" | "year", index: number) => {
    const length = kind === "month" ? 12 : years.length;
    if (!Number.isInteger(index) || index < 0 || index >= length) return;
    const value = kind === "month" ? index : years[index];
    if (!Number.isInteger(value)) return;
    const next = accidentsIdDateMenuCursor(cursor, kind, value, bounds);
    if (next.month !== cursor.month || next.year !== cursor.year) {
      const anchor = selected ?? new Date(next.year, next.month, 1);
      const menuDate = accidentsDobMenuDate(next, anchor, bounds);
      if (!accidentsIdDatePageAllowed(menuDate, bounds)) {
        closeMenus();
        return;
      }
      if (selected) {
        let accepted = false;
        try {
          accepted = options.onSelect(cloneDate(menuDate));
        } catch {
          accepted = false;
        }
        if (!accepted) {
          resetState(true);
          return;
        }
        selected = new Date(menuDate);
        expiryInput.value = accidentsIdDateFormat(selected, options.locale);
      }
      cursor = next;
      view = new Date(next.year, next.month, 1);
      activeDate = menuDate;
      updateFields();
      render(menuDate);
    }
    closeMenus();
  };

  const openCalendar = () => {
    if (disposed) return;
    inputFocused = true;
    calendarOpen = true;
    closeMenus();
    setDisplay(popup, true);
    updateIcon();
    render(activeDate);
  };

  const closeCalendar = () => {
    calendarOpen = false;
    inputFocused = false;
    closeMenus();
    setDisplay(popup, false);
    updateIcon();
  };

  const resetState = (hide: boolean) => {
    selected = null;
    expiryInput.value = "";
    view = new Date(blankView);
    cursor = {
      year: defaultDate.getFullYear(),
      month: defaultDate.getMonth(),
    };
    activeDate = new Date(defaultDate);
    updateFields();
    render(activeDate);
    if (hide) closeCalendar();
    else updateIcon();
  };

  const clearSelection = () => {
    try {
      options.onSelect(null);
    } catch {
      // Clearing is a local UI action; a parent callback must not prevent it.
    }
    resetState(true);
  };

  const chooseDate = (date: Date) => {
    if (!accidentsIdDateAllowed(date, bounds)) return;
    let accepted = false;
    try {
      accepted = options.onSelect(cloneDate(date));
    } catch {
      accepted = false;
    }
    if (!accepted) {
      resetState(true);
      return;
    }
    selected = new Date(date);
    expiryInput.value = accidentsIdDateFormat(selected, options.locale);
    activeDate = new Date(date);
    render(date);
    closeCalendar();
  };

  const onMouseDown = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const option = target.closest<HTMLElement>("[data-accidents-id-option]");
    const help = target.closest<HTMLButtonElement>(
      ".datepicker-desktop__help-icon"
    );
    if (option && calendar.contains(option)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      selectOption(
        option.dataset.accidentsIdOption as "month" | "year",
        Number(option.dataset.accidentsIdIndex)
      );
    } else if (help && host.contains(help)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const help = target.closest<HTMLButtonElement>(
      ".datepicker-desktop__help-icon"
    );
    if (help && host.contains(help) && options.questionHelp !== false) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (help.classList.contains("is-clear")) clearSelection();
      else options.onHelp();
      return;
    }
    const input = target.closest<HTMLInputElement>(
      "[data-accidents-id-expiry], .datepicker-desktop__input"
    );
    if (input === expiryInput) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (ownerDocument.activeElement !== expiryInput) expiryInput.focus();
      openCalendar();
      return;
    }
    const headerInput = target.closest<HTMLInputElement>(
      'input[name="month"], input[name="year"]'
    );
    if (headerInput && calendar.contains(headerInput)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleMenu(headerInput.name as "month" | "year");
      return;
    }
    const option = target.closest<HTMLElement>("[data-accidents-id-option]");
    if (option && calendar.contains(option)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      selectOption(
        option.dataset.accidentsIdOption as "month" | "year",
        Number(option.dataset.accidentsIdIndex)
      );
      return;
    }
    const day = target.closest<HTMLElement>(".vc-day-content");
    if (!day || !calendar.contains(day)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const date = parseIso(day.dataset.accidentsIdDate ?? day.dataset.dobDate);
    const cell = day.closest<HTMLElement>(".vc-day");
    if (!date || !cell?.classList.contains("in-month")) return;
    if (day.getAttribute("aria-disabled") === "true") return;
    chooseDate(date);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (
      target === expiryInput &&
      (event.key === "Escape" || event.key === "Tab")
    ) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
      closeCalendar();
      return;
    }
    if (!calendar.contains(target)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeCalendar();
      return;
    }
    if (event.key === "Tab") {
      closeCalendar();
      return;
    }
    const kind =
      target === monthInput ? "month" : target === yearInput ? "year" : null;
    if (kind) {
      if (
        ["Enter", " ", "ArrowDown", "ArrowUp", "Home", "End"].includes(
          event.key
        )
      ) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!openMenu) {
          toggleMenu(kind, true);
          return;
        }
        if (event.key === "Enter" || event.key === " ")
          selectOption(kind, activeIndex);
        else {
          if (event.key === "Home") activeIndex = 0;
          else if (event.key === "End")
            activeIndex = kind === "month" ? 11 : years.length - 1;
          else activeIndex += event.key === "ArrowDown" ? 1 : -1;
          focusMenuOption(true);
        }
      }
      return;
    }

    const content = target.closest<HTMLElement>(".vc-day-content");
    const current = parseIso(
      content?.dataset.accidentsIdDate ?? content?.dataset.dobDate
    );
    if (!content || !current) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (content.getAttribute("aria-disabled") !== "true") chooseDate(current);
      return;
    }
    const deltas: Record<string, number> = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -current.getDay(),
      End: 6 - current.getDay(),
    };
    let next: Date | null = null;
    if (event.key in deltas)
      next = localDate(
        current.getFullYear(),
        current.getMonth(),
        current.getDate() + deltas[event.key]
      );
    else if (event.key === "PageUp" || event.key === "PageDown")
      next = accidentsIdDateKeyboardPage(
        current,
        event.key === "PageUp" ? -1 : 1,
        event.altKey
      );
    if (!next) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!accidentsIdDatePageAllowed(next, bounds)) return;
    view = new Date(next.getFullYear(), next.getMonth(), 1);
    activeDate = next;
    closeMenus();
    render(next, true);
  };

  const onFocus = (event: FocusEvent) => {
    if (event.target === expiryInput) openCalendar();
  };

  const onFocusOut = (event: FocusEvent) => {
    if (rendering) return;
    const target = event.target;
    if (!(target instanceof Node)) return;
    if (target === monthInput || target === yearInput) closeMenus();
    const related = event.relatedTarget;
    if (related instanceof Node && calendar.contains(related)) return;
    closeCalendar();
  };

  const onDocumentMouseDown = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Node) || !host.contains(target)) closeCalendar();
  };

  const optionValues = {
    month: ACCIDENTS_DOB_MONTHS[options.locale],
    year: years,
  } as const;
  const idPrefix = options.idPrefix ?? "accidents-id-date";
  (Object.keys(inputs) as Array<"month" | "year">).forEach(kind => {
    const field = inputs[kind];
    const list = lists[kind];
    setPrivateDateField(field);
    field.setAttribute("aria-haspopup", "listbox");
    field.setAttribute("aria-expanded", "false");
    list.id = `${idPrefix}-${kind}-list`;
    list.setAttribute("role", "listbox");
    field.setAttribute("aria-controls", list.id);
    list.replaceChildren();
    optionValues[kind].forEach((value, index) => {
      const option = ownerDocument.createElement("div");
      option.textContent = ` ${value} `;
      option.dataset.accidentsIdOption = kind;
      option.dataset.accidentsIdIndex = String(index);
      option.id = `${idPrefix}-${kind}-option-${index}`;
      option.setAttribute("role", "option");
      list.appendChild(option);
    });
    setDisplay(menus[kind], false);
  });

  setPrivateDateField(expiryInput);
  expiryInput.value = selected
    ? accidentsIdDateFormat(selected, options.locale)
    : "";
  if (options.questionHelp !== false) {
    expiryInput.classList.add("hideInp");
    expiryInput.classList.remove("acceptInp");
  }
  updateFields();
  setDisplay(popup, false);
  render(activeDate);
  updateIcon();

  root.addEventListener("mousedown", onMouseDown, true);
  root.addEventListener("click", onClick, true);
  root.addEventListener("keydown", onKeyDown, true);
  root.addEventListener("focus", onFocus, true);
  root.addEventListener("focusout", onFocusOut, true);
  ownerDocument.addEventListener("mousedown", onDocumentMouseDown, true);

  const reset = () => {
    if (disposed) return;
    resetState(true);
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    root.removeEventListener("mousedown", onMouseDown, true);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("keydown", onKeyDown, true);
    root.removeEventListener("focus", onFocus, true);
    root.removeEventListener("focusout", onFocusOut, true);
    ownerDocument.removeEventListener("mousedown", onDocumentMouseDown, true);
    selected = null;
    inputFocused = false;
    calendarOpen = false;
    calendar.innerHTML = initialCalendarMarkup;
    restoreField(expiryInput, expirySnapshot);
    headerSnapshots.forEach((snapshot, field) => restoreField(field, snapshot));
    if (helpButton && helpSnapshot) {
      helpButton.className = helpSnapshot.className;
      helpButton.hidden = helpSnapshot.hidden;
      if (helpSnapshot.ariaHidden === null)
        helpButton.removeAttribute("aria-hidden");
      else helpButton.setAttribute("aria-hidden", helpSnapshot.ariaHidden);
      if (helpSnapshot.ariaLabel === null)
        helpButton.removeAttribute("aria-label");
      else helpButton.setAttribute("aria-label", helpSnapshot.ariaLabel);
    }
    if (initialPopupStyle === null) popup.removeAttribute("style");
    else popup.setAttribute("style", initialPopupStyle);
  };

  return {
    getValue: () => cloneDate(selected),
    close: closeCalendar,
    reset,
    dispose,
  };
}
