import type { AccidentsControlContext, AccidentsLocale } from "./accidents";
import { saveAccidentsDob } from "./accidents-flow-session";

// Public PAB UserDob 8274.679a0c38.js and DatePickerDesktop
// chunk-vendors-eb8469a1.8524f60a.js, observed 22 November 2026.
// This adapter runs no QIC code and submits nothing; only an accepted DOB may
// be cloned into temporary same-language flow RAM for the members summary.
export const ACCIDENTS_DOB_MONTHS: Record<AccidentsLocale, readonly string[]> =
  {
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
export const ACCIDENTS_DOB_WEEKDAYS: Record<
  AccidentsLocale,
  readonly string[]
> = {
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ar: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
};
export type AccidentsDobBounds = { min: Date; max: Date };
export type AccidentsDobCell = {
  date: Date;
  inMonth: boolean;
  allowed: boolean;
};
export type AccidentsDobCursor = { year: number; month: number };

export function accidentsDobDefault(): Date {
  return new Date(1991, 0, 1);
}
export function accidentsDobBounds(now = new Date()): AccidentsDobBounds {
  return {
    min: new Date(now.getFullYear() - 65, now.getMonth(), now.getDate()),
    max: new Date(now.getFullYear() - 18, now.getMonth(), now.getDate()),
  };
}
export function accidentsDobYears(bounds: AccidentsDobBounds): number[] {
  return Array.from(
    { length: bounds.max.getFullYear() - bounds.min.getFullYear() + 1 },
    (_, i) => bounds.min.getFullYear() + i
  );
}
export function accidentsDobAllowed(
  date: Date,
  bounds: AccidentsDobBounds
): boolean {
  return (
    date.getTime() >= bounds.min.getTime() &&
    date.getTime() <= bounds.max.getTime()
  );
}
export function accidentsDobCells(
  cursor: Date,
  bounds: AccidentsDobBounds
): AccidentsDobCell[] {
  const year = cursor.getFullYear(),
    month = cursor.getMonth();
  const first = new Date(year, month, 1);
  const days = new Date(year, month + 1, 0).getDate();
  const length = Math.ceil((first.getDay() + days) / 7) * 7;
  return Array.from({ length }, (_, i) => {
    const date = new Date(year, month, 1 - first.getDay() + i);
    return {
      date,
      inMonth: date.getMonth() === month && date.getFullYear() === year,
      allowed: accidentsDobAllowed(date, bounds),
    };
  });
}

/** Exact native selectMonth/selectYear upper-bound rule. Lists are not filtered. */
export function accidentsDobMenuCursor(
  cursor: AccidentsDobCursor,
  kind: "month" | "year",
  value: number,
  bounds: AccidentsDobBounds
): AccidentsDobCursor {
  const candidate = { ...cursor, [kind]: value };
  if (
    bounds.max.getMonth() <= candidate.month &&
    bounds.max.getFullYear() <= candidate.year
  ) {
    return { year: bounds.max.getFullYear(), month: bounds.max.getMonth() };
  }
  return candidate;
}

/** Native updateCalendar keeps JS Date rollover; do not import other product rules. */
export function accidentsDobMenuDate(
  cursor: AccidentsDobCursor,
  selected: Date,
  bounds: AccidentsDobBounds
): Date {
  let day = selected.getDate();
  if (
    bounds.max.getMonth() <= cursor.month &&
    bounds.max.getFullYear() <= cursor.year
  )
    day = bounds.max.getDate();
  else if (
    bounds.min.getMonth() >= cursor.month &&
    bounds.min.getFullYear() >= cursor.year
  )
    day = bounds.min.getDate();
  return new Date(cursor.year, cursor.month, day);
}

/** VCalendar focusDate/canMove reject pages outside the min/max month range. */
export function accidentsDobPageAllowed(
  date: Date,
  bounds: AccidentsDobBounds
): boolean {
  const page = (value: Date) => value.getFullYear() * 12 + value.getMonth();
  return page(date) >= page(bounds.min) && page(date) <= page(bounds.max);
}

/** Native date-fns addMonths/addYears clamp keyboard focus to month end. */
export function accidentsDobKeyboardPage(
  date: Date,
  direction: -1 | 1,
  byYear = false
): Date {
  const year = date.getFullYear() + (byYear ? direction : 0);
  const month = date.getMonth() + (byYear ? 0 : direction);
  const day = Math.min(date.getDate(), new Date(year, month + 1, 0).getDate());
  return new Date(year, month, day);
}

function iso(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function parseIso(value: string | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return iso(date) === value ? date : null;
}
function label(date: Date, locale: AccidentsLocale): string {
  const day = date.getDate(),
    year = date.getFullYear();
  const weekdays =
    locale === "ar"
      ? ACCIDENTS_DOB_WEEKDAYS.ar
      : [
          "Sunday",
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ];
  const month = ACCIDENTS_DOB_MONTHS[locale][date.getMonth()];
  return locale === "ar"
    ? `${weekdays[date.getDay()]}، ${day} ${month} ${year}`
    : `${weekdays[date.getDay()]}, ${month} ${day}, ${year}`;
}
const invalidDateCopy = {
  ar: "صيغة غير صالحة",
  en: "Invalid format",
};
export function accidentsDobGenderPath(locale: AccidentsLocale): string {
  return `/${locale}/personal-accident-insurance/user-gender`;
}

export function installAccidentsDobControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const calendar = root.querySelector<HTMLElement>(
    ".pab-user-dob .dobPicker_calendar"
  );
  const scope = root.querySelector<HTMLElement>(".pab-user-dob .boxForm");
  const weeks = calendar?.querySelector<HTMLElement>(".vc-weeks");
  const monthInput = calendar?.querySelector<HTMLInputElement>(
    'input[name="month"]'
  );
  const yearInput =
    calendar?.querySelector<HTMLInputElement>('input[name="year"]');
  if (!calendar || !scope || !weeks || !monthInput || !yearInput)
    return () => {};
  const initialMarkup = calendar.innerHTML;
  const gate = scope.querySelector<HTMLButtonElement>("button.mainBtn");
  const gateAction = gate?.getAttribute("data-local-action") ?? null;
  if (gate) gate.setAttribute("data-local-action", "accidents-dob-continue");
  const bounds = accidentsDobBounds();
  const years = accidentsDobYears(bounds);
  const highlightPrototype = weeks
    .querySelector<HTMLElement>(".vc-highlights")
    ?.cloneNode(true) as HTMLElement | undefined;
  const inputs = { month: monthInput, year: yearInput };
  const menus = {
    month: monthInput.parentElement!.querySelector<HTMLElement>(".selectDob")!,
    year: yearInput.parentElement!.querySelector<HTMLElement>(".selectDob")!,
  };
  const document = root.ownerDocument;
  let selected = accidentsDobDefault();
  let view = new Date(selected);
  let cursor: AccidentsDobCursor = {
    year: selected.getFullYear(),
    month: selected.getMonth(),
  };
  let openMenu: "month" | "year" | null = null;
  let activeIndex = 0;

  for (const kind of ["month", "year"] as const) {
    const field = inputs[kind];
    field.disabled = false;
    field.readOnly = true;
    field.setAttribute("aria-haspopup", "listbox");
    field.setAttribute("aria-expanded", "false");
    field.setAttribute("data-private", "true");
    field.setAttribute("data-hj-suppress", "");
    const menu = menus[kind];
    menu.style.display = "none";
    const list = menu.querySelector<HTMLElement>(".overflowww")!;
    list.id = `accidents-dob-${kind}-list`;
    list.setAttribute("role", "listbox");
    field.setAttribute("aria-controls", list.id);
    list.replaceChildren();
    const values =
      kind === "month" ? ACCIDENTS_DOB_MONTHS[context.locale] : years;
    values.forEach((value, index) => {
      const option = document.createElement("div");
      option.textContent = ` ${value} `;
      option.dataset.dobOption = kind;
      option.dataset.dobIndex = String(index);
      option.id = `accidents-dob-${kind}-option-${index}`;
      option.setAttribute("role", "option");
      list.appendChild(option);
    });
  }
  const updateFields = () => {
    monthInput.value = ACCIDENTS_DOB_MONTHS[context.locale][cursor.month];
    yearInput.value = String(cursor.year);
  };
  const closeMenus = () => {
    for (const kind of ["month", "year"] as const) {
      menus[kind].style.display = "none";
      inputs[kind].setAttribute("aria-expanded", "false");
      inputs[kind].removeAttribute("aria-activedescendant");
    }
    openMenu = null;
  };
  const focusOption = (scroll: boolean) => {
    if (!openMenu) return;
    const options =
      menus[openMenu].querySelectorAll<HTMLElement>("[data-dob-option]");
    activeIndex = Math.max(0, Math.min(options.length - 1, activeIndex));
    options.forEach((option, index) =>
      option.setAttribute("aria-selected", String(index === activeIndex))
    );
    const option = options[activeIndex];
    inputs[openMenu].setAttribute("aria-activedescendant", option.id);
    if (scroll) {
      const list = option.parentElement!;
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
    menus[kind].style.display = "block";
    inputs[kind].setAttribute("aria-expanded", "true");
    activeIndex = kind === "month" ? cursor.month : years.indexOf(cursor.year);
    if (kind === "year") {
      const rowHeight = yearInput.clientHeight + 1;
      menus.year.querySelector<HTMLElement>(".overflowww")!.scrollTop =
        Math.max(0, activeIndex * rowHeight - rowHeight);
    }
    focusOption(false);
  };

  const render = (focusDate?: Date) => {
    weeks.querySelectorAll(".vc-day").forEach(day => day.remove());
    const cells = accidentsDobCells(view, bounds);
    cells.forEach((cell, index) => {
      const date = cell.date,
        day = date.getDate(),
        monthDays = new Date(
          date.getFullYear(),
          date.getMonth() + 1,
          0
        ).getDate();
      const week = Math.ceil(
        (new Date(date.getFullYear(), date.getMonth(), 1).getDay() + day) / 7
      );
      const monthWeeks = Math.ceil(
        (new Date(date.getFullYear(), date.getMonth(), 1).getDay() +
          monthDays) /
          7
      );
      const classes = [
        "vc-day",
        `id-${iso(date)}`,
        `day-${day}`,
        `day-from-end-${monthDays - day + 1}`,
        `weekday-${date.getDay() + 1}`,
        `weekday-position-${date.getDay() + 1}`,
        `weekday-ordinal-${Math.ceil(day / 7)}`,
        `weekday-ordinal-from-end-${Math.ceil((monthDays - day + 1) / 7)}`,
        `week-${week}`,
        `week-from-end-${monthWeeks - week + 1}`,
      ];
      if (day === 1) classes.push("is-first-day");
      if (day === monthDays) classes.push("is-last-day");
      classes.push(
        cell.inMonth
          ? "in-month"
          : date < view
            ? "in-prev-month"
            : "in-next-month"
      );
      if (index < 7) classes.push("on-top");
      if (index >= cells.length - 7) classes.push("on-bottom");
      if (index % 7 === 0) classes.push("on-left");
      if (index % 7 === 6) classes.push("on-right");
      classes.push("vc-day-box-center-center");
      if (!cell.inMonth) classes.push("is-not-in-month");
      const element = document.createElement("div");
      element.className = classes.join(" ");
      element.setAttribute("data-v-4420d078", "");
      element.setAttribute("data-v-74ad501d", "");
      const isSelected = iso(date) === iso(selected);
      if (isSelected && highlightPrototype)
        element.appendChild(highlightPrototype.cloneNode(true));
      const content = document.createElement("span");
      content.className = `vc-day-content vc-focusable${cell.allowed ? "" : " is-disabled"}`;
      content.setAttribute("data-v-4420d078", "");
      content.setAttribute("role", "button");
      content.setAttribute("aria-label", label(date, context.locale));
      content.setAttribute("aria-disabled", String(!cell.allowed));
      content.setAttribute("aria-pressed", String(isSelected));
      content.dataset.dobDate = iso(date);
      content.textContent = String(day);
      if (cell.inMonth)
        content.tabIndex =
          (focusDate ? iso(date) === iso(focusDate) : isSelected) &&
          cell.allowed
            ? 0
            : -1;
      if (isSelected) {
        content.style.fontWeight = "var(--font-bold)";
        content.style.color = "var(--white)";
      }
      element.appendChild(content);
      weeks.appendChild(element);
    });
    const title = calendar.querySelector<HTMLElement>(".vc-title");
    if (title)
      title.textContent = `${ACCIDENTS_DOB_MONTHS[context.locale][view.getMonth()]} ${view.getFullYear()}`;
    if (focusDate)
      weeks
        .querySelector<HTMLElement>(`[data-dob-date="${iso(focusDate)}"]`)
        ?.focus({ preventScroll: true });
  };
  const selectOption = (kind: "month" | "year", index: number) => {
    const value = kind === "month" ? index : years[index];
    if (
      !Number.isInteger(value) ||
      index < 0 ||
      index >= (kind === "month" ? 12 : years.length)
    )
      return;
    const next = accidentsDobMenuCursor(cursor, kind, value, bounds);
    if (next.month !== cursor.month || next.year !== cursor.year) {
      const date = accidentsDobMenuDate(next, selected, bounds);
      if (!accidentsDobPageAllowed(date, bounds)) {
        closeMenus();
        return;
      }
      cursor = next;
      selected = date;
      view = new Date(selected.getFullYear(), selected.getMonth(), 1);
      updateFields();
      render();
    }
    closeMenus();
  };
  // Preserve the native captured default DOM instead of replacing it on mount.
  weeks.querySelectorAll<HTMLElement>(".vc-day").forEach(day => {
    const date = day.className.match(/\bid-(\d{4}-\d{2}-\d{2})\b/)?.[1];
    const content = day.querySelector<HTMLElement>(".vc-day-content");
    if (date && content) content.dataset.dobDate = date;
  });
  updateFields();

  const advance = () => {
    closeMenus();
    if (!accidentsDobAllowed(selected, bounds)) {
      context.onNotice(invalidDateCopy[context.locale]);
      return;
    }
    saveAccidentsDob(context.locale, selected);
    // No birth date is passed to the path, storage, history or a request.
    context.navigate(accidentsDobGenderPath(context.locale));
  };

  const onMouseDown = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const option = target.closest<HTMLElement>("[data-dob-option]");
    if (!option || !calendar.contains(option)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    selectOption(
      option.dataset.dobOption as "month" | "year",
      Number(option.dataset.dobIndex)
    );
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const input = target.closest<HTMLInputElement>(
      'input[name="month"],input[name="year"]'
    );
    const option = target.closest<HTMLElement>("[data-dob-option]");
    const day = target.closest<HTMLElement>(".vc-day-content");
    const gate = target.closest<HTMLButtonElement>("button.mainBtn");
    if (input && calendar.contains(input)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleMenu(input.name as "month" | "year");
    } else if (option && calendar.contains(option)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      selectOption(
        option.dataset.dobOption as "month" | "year",
        Number(option.dataset.dobIndex)
      );
    } else if (day && calendar.contains(day)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const date = parseIso(day.dataset.dobDate);
      if (
        !date ||
        !day.closest(".in-month") ||
        !accidentsDobAllowed(date, bounds)
      )
        return;
      selected = date;
      closeMenus();
      render(date);
    } else if (gate && scope.contains(gate)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      advance();
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !calendar.contains(target)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenus();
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
          focusOption(true);
        }
      }
      return;
    }
    const current = parseIso(target.dataset.dobDate);
    if (!current) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      event.stopImmediatePropagation();
      target.click();
      return;
    }
    // Native VCalendar uses chronological Left/Right in both locales, and its
    // empty update:to-page callback does not rewrite the custom month/year list.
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
      next = new Date(
        current.getFullYear(),
        current.getMonth(),
        current.getDate() + deltas[event.key]
      );
    else if (event.key === "PageUp" || event.key === "PageDown")
      next = accidentsDobKeyboardPage(
        current,
        event.key === "PageUp" ? -1 : 1,
        event.altKey
      );
    if (!next) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!accidentsDobPageAllowed(next, bounds)) return;
    view = new Date(next.getFullYear(), next.getMonth(), 1);
    closeMenus();
    render(next);
  };
  const onOutside = (event: MouseEvent) => {
    if (!(event.target instanceof Node) || !calendar.contains(event.target))
      closeMenus();
  };
  const onBlur = (event: FocusEvent) => {
    if (event.target === monthInput || event.target === yearInput) closeMenus();
  };
  const onSubmit = (event: SubmitEvent) => {
    if (
      !(event.target instanceof HTMLFormElement) ||
      !scope.contains(event.target)
    )
      return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  };
  root.addEventListener("mousedown", onMouseDown, true);
  root.addEventListener("click", onClick, true);
  root.addEventListener("keydown", onKeyDown, true);
  root.addEventListener("submit", onSubmit, true);
  calendar.addEventListener("focusout", onBlur);
  document.addEventListener("mousedown", onOutside);
  return () => {
    closeMenus();
    root.removeEventListener("mousedown", onMouseDown, true);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("keydown", onKeyDown, true);
    root.removeEventListener("submit", onSubmit, true);
    calendar.removeEventListener("focusout", onBlur);
    document.removeEventListener("mousedown", onOutside);
    calendar.innerHTML = initialMarkup;
    selected = accidentsDobDefault();
    if (gate) {
      if (gateAction === null) gate.removeAttribute("data-local-action");
      else gate.setAttribute("data-local-action", gateAction);
    }
  };
}
