import type { TravelLocale } from "./travel";
import {
  isTravelCalendarMobile,
  makeTravelCalendarMobile,
} from "./travel-calendar-mobile";

export type TravelCalendarField = "departure" | "return";
const WEEKDAYS = {
  ar: ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
};
const FULL_EN_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = {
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
};
const PREV_PATH =
  "M15.7071 5.29289C16.0976 5.68342 16.0976 6.31658 15.7071 6.70711L10.4142 12L15.7071 17.2929C16.0976 17.6834 16.0976 18.3166 15.7071 18.7071C15.3166 19.0976 14.6834 19.0976 14.2929 18.7071L8.29289 12.7071C7.90237 12.3166 7.90237 11.6834 8.29289 11.2929L14.2929 5.29289C14.6834 4.90237 15.3166 4.90237 15.7071 5.29289Z";
const NEXT_PATH =
  "M8.2929 5.29289C8.68342 4.90237 9.31658 4.90237 9.70711 5.29289L15.7071 11.2929C16.0976 11.6834 16.0976 12.3166 15.7071 12.7071L9.70711 18.7071C9.31658 19.0976 8.68342 19.0976 8.29289 18.7071C7.90237 18.3166 7.90237 17.6834 8.29289 17.2929L13.5858 12L8.2929 6.70711C7.90237 6.31658 7.90237 5.68342 8.2929 5.29289Z";

export function currentTravelMonth(): number {
  const now = new Date();
  return now.getUTCFullYear() * 12 + now.getUTCMonth();
}
export function formatPublicTravelDate(
  locale: TravelLocale,
  iso: string
): string {
  const parts = iso.match(/^([+-]?\d+)-(\d{2})-(\d{2})$/);
  if (!parts) return "";
  const [year, month, day] = parts.slice(1).map(Number);
  return `${day} ${MONTHS[locale][month - 1]} ${year}`;
}
export function validPublicTravelIso(
  value: string | null,
  minimum = new Date().toISOString().slice(0, 10)
): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < minimum)
    return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
    ? value
    : null;
}
export function normalizeTravelCalendarMonth(
  viewMonth: number,
  singleMonth = false
): number {
  // Keep the four-digit ISO year contract; browsing past today is still allowed.
  const month = Number.isFinite(viewMonth)
    ? Math.trunc(viewMonth)
    : currentTravelMonth();
  return Math.max(12, Math.min(9999 * 12 + (singleMonth ? 11 : 10), month));
}
export function travelCalendarDays(year: number, month: number): string[][] {
  const dateAt = (month: number, day: number) => {
    const date = new Date(0);
    date.setUTCFullYear(year, month, day);
    return date;
  };
  const first = dateAt(month, 1);
  const count = dateAt(month + 1, 0).getUTCDate();
  const rows = Math.ceil((first.getUTCDay() + count) / 7);
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: 7 }, (_, column) => {
      const date = dateAt(month, 1 - first.getUTCDay() + row * 7 + column);
      return date.toISOString().split("T")[0];
    })
  );
}

export function makeTravelCalendar(
  document: Document,
  locale: TravelLocale,
  selectedDeparture: string | null,
  activeField: TravelCalendarField,
  maximumDays: number,
  viewMonth = currentTravelMonth(),
  multiTrip = false,
  selectedReturn: string | null = null
): HTMLElement {
  const mobile = isTravelCalendarMobile(document);
  const singleMonth = multiTrip || mobile;
  viewMonth = normalizeTravelCalendarMonth(viewMonth, singleMonth);
  const menu = document.createElement("div");
  menu.className = `dp__menu dp__theme_light ds-base-calendar-menu ds-base-calendar-menu-disable-month-year-select ${mobile ? "dp__relative ds-base-calendar-menu-inline ds-base-calendar-menu-mobile" : singleMonth ? "" : "ds-base-calendar-menu-multi"} ${locale === "ar" ? "ds-base-calendar--rtl" : ""}`;
  menu.setAttribute("role", "dialog");
  menu.setAttribute(
    "aria-label",
    locale === "ar" ? "اختيار تاريخ السفر" : "Choose travel date"
  );
  menu.setAttribute("data-test", "InputDateQC-calendar");
  menu.setAttribute("data-local-travel-calendar", activeField);
  menu.setAttribute(
    "data-local-travel-calendar-count",
    singleMonth ? "1" : "2"
  );
  menu.setAttribute("data-v-f0d0aab0", "");
  menu.dir = locale === "ar" ? "rtl" : "ltr";
  const inner = document.createElement("div");
  inner.className = "dp__menu_inner";
  const wrapper = document.createElement("div");
  wrapper.className = "dp__menu_content_wrapper";
  inner.appendChild(wrapper);
  menu.appendChild(inner);
  const today = new Date().toISOString().slice(0, 10);
  const nav = (delta: number) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dp__btn dp--arrow-btn-nav";
    button.dataset.localTravelMonthStep = String(delta);
    button.dataset.dpElement = delta < 0 ? "action-prev" : "action-next";
    button.disabled =
      normalizeTravelCalendarMonth(viewMonth + delta, singleMonth) ===
      viewMonth;
    button.setAttribute(
      "aria-label",
      locale === "ar"
        ? delta < 0
          ? "الشهر السابق"
          : "الشهر التالي"
        : delta < 0
          ? "Previous month"
          : "Next month"
    );
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "24");
    svg.setAttribute("height", "24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", delta < 0 ? PREV_PATH : NEXT_PATH);
    path.setAttribute("fill", button.disabled ? "#A2A5B2" : "#1C1C1C");
    svg.appendChild(path);
    button.appendChild(svg);
    return button;
  };
  for (let index = 0; index < (singleMonth ? 1 : 2); index++) {
    const year = Math.floor((viewMonth + index) / 12);
    const month = (viewMonth + index) % 12;
    const instance = document.createElement("div");
    instance.className = "dp__instance_calendar";
    instance.dataset.localTravelMonth = String(month + 1);
    instance.dataset.localTravelYear = String(year);
    const heading = document.createElement("div");
    heading.className = "dp__month_year_wrap local-travel-calendar-heading";
    if (index === 0) heading.appendChild(nav(-1));
    const title = document.createElement("div");
    title.className = "dp__month_year_wrap";
    for (const text of [MONTHS[locale][month], String(year)]) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dp__btn dp__month_year_select";
      button.tabIndex = -1;
      button.textContent = text;
      title.appendChild(button);
    }
    heading.appendChild(title);
    if (singleMonth || index === 1) heading.appendChild(nav(1));
    instance.appendChild(heading);
    const calendar = document.createElement("div");
    calendar.className = `dp__calendar${index === 1 ? " dp__calendar_next" : ""}`;
    calendar.setAttribute("role", "grid");
    const weekdays = document.createElement("div");
    weekdays.className = "dp__calendar_header";
    weekdays.setAttribute("role", "row");
    WEEKDAYS[locale].forEach((day, dayIndex) => {
      const cell = document.createElement("div");
      cell.className = "dp__calendar_header_item";
      cell.setAttribute("role", "columnheader");
      cell.setAttribute(
        "aria-label",
        locale === "ar" ? day : FULL_EN_WEEKDAYS[dayIndex]
      );
      cell.textContent = day;
      weekdays.appendChild(cell);
    });
    calendar.appendChild(weekdays);
    const days = document.createElement("div");
    days.className = "dp__calendar local-travel-calendar-days";
    travelCalendarDays(year, month).forEach(values => {
      const row = document.createElement("div");
      row.className = "dp__calendar_row";
      row.setAttribute("role", "row");
      values.forEach(iso => {
        const item = document.createElement("div");
        item.className = "dp__calendar_item";
        item.setAttribute("role", "gridcell");
        const button = document.createElement("button");
        button.type = "button";
        button.className = "dp__cell_inner";
        button.textContent = String(Number(iso.slice(-2)));
        button.setAttribute("aria-label", formatPublicTravelDate(locale, iso));
        button.dataset.localTravelDate = iso;
        button.dataset.localTravelField = activeField;
        if (new Date(`${iso}T00:00:00Z`).getUTCMonth() !== month)
          button.classList.add("dp__cell_offset");
        if (iso === selectedDeparture) button.classList.add("dp__range_start");
        if (!multiTrip && iso === selectedReturn)
          button.classList.add("dp__range_end");
        if (
          !multiTrip &&
          selectedDeparture &&
          selectedReturn &&
          iso > selectedDeparture &&
          iso < selectedReturn
        )
          button.classList.add("dp__range_between");
        if (
          !validPublicTravelIso(iso, today) ||
          (activeField === "return" &&
            selectedDeparture &&
            (iso <= selectedDeparture ||
              Date.parse(`${iso}T00:00:00Z`) -
                Date.parse(`${selectedDeparture}T00:00:00Z`) >
                maximumDays * 86400000))
        ) {
          button.disabled = true;
          button.classList.add("dp__cell_disabled");
        }
        item.appendChild(button);
        row.appendChild(item);
      });
      days.appendChild(row);
    });
    calendar.appendChild(days);
    instance.appendChild(calendar);
    wrapper.appendChild(instance);
  }
  const hint = document.createElement("div");
  hint.className = "ds-base-calendar-menu__hint";
  hint.textContent = multiTrip
    ? locale === "ar"
      ? `رحلات غير محدودة خلال عام واحد—حتى ${maximumDays} يوم لكل رحلة`
      : `Unlimited trips within a year—up to ${maximumDays} days each`
    : locale === "ar"
      ? `يمكن أن تصل مدة الرحلة إلى ${maximumDays} يومًا`
      : `The trip can be up to ${maximumDays} days`;
  if (mobile) {
    const fields = [
      {
        field: "departure" as const,
        label: multiTrip
          ? locale === "ar"
            ? "تاريخ بداية التأمين"
            : "Policy start date"
          : locale === "ar"
            ? "الانطلاق"
            : "Departure",
        value: selectedDeparture
          ? formatPublicTravelDate(locale, selectedDeparture)
          : "",
        active: activeField === "departure",
      },
    ];
    return makeTravelCalendarMobile(
      document,
      menu,
      locale,
      [
        ...fields,
        ...(multiTrip
          ? []
          : [
              {
                field: "return" as const,
                label: locale === "ar" ? "العودة" : "Return",
                value: selectedReturn
                  ? formatPublicTravelDate(locale, selectedReturn)
                  : "",
                active: activeField === "return",
              },
            ]),
      ],
      hint
    );
  }
  inner.appendChild(hint);
  return menu;
}

export function fitTravelCalendar(
  menu: HTMLElement,
  host: HTMLElement,
  locale: TravelLocale
): void {
  const view = host.ownerDocument.defaultView;
  if (!view) return;
  const doc = host.ownerDocument.documentElement;
  const vw = Math.min(
    view.innerWidth || doc.clientWidth,
    doc.clientWidth || view.innerWidth
  );
  const vh = view.innerHeight || doc.clientHeight || 720;
  const box = host.getBoundingClientRect();
  const set = (el: HTMLElement, css: Record<string, string>) => {
    Object.keys(css).forEach(key =>
      el.style.setProperty(key, css[key], "important")
    );
  };

  // نسخة الجوال: sheet ملتصق بأسفل الشاشة بعرضها كامل
  if (menu.dataset.localTravelCalendarMobile === "true") {
    set(menu, {
      position: "fixed",
      top: "0",
      left: "0",
      right: "0",
      bottom: "0",
      inset: "0",
      transform: "none",
      margin: "0",
      width: "auto",
      "max-width": "none",
      "max-height": "none",
      padding: "0",
      overflow: "visible",
      "z-index": "2147483000",
      display: "flex",
      "align-items": "flex-end",
      "justify-content": "center",
      background: "transparent",
    });
    const inner = menu.querySelector<HTMLElement>(".ds-modal__inner");
    if (inner)
      set(inner, {
        width: "100%",
        "max-width": "100%",
        transform: "none",
        margin: "0",
      });
    const root = menu.querySelector<HTMLElement>(".ds-modal__root");
    if (root)
      set(root, {
        width: "100%",
        "max-width": "100%",
        transform: "none",
        margin: "0",
        "max-height": "90vh",
      });
    if (locale === "ar") set(menu, { direction: "rtl" });
    return;
  }

  // أي حال أخرى: صندوق مثبّت داخل حدود الشاشة
  const single = menu.dataset.localTravelCalendarCount === "1";
  const width = Math.min(Math.max(280, vw - 24), single ? 380 : 620);
  const left = Math.min(
    Math.max(12, box.left + (box.width - width) / 2),
    Math.max(12, vw - 12 - width)
  );
  const below = vh - box.bottom - 16;
  const above = box.top - 16;
  const up = below < 280 && above > below;
  const height = Math.min(560, Math.max(220, up ? above : below));
  set(menu, {
    position: "fixed",
    transform: "none",
    margin: "0",
    left: Math.round(left) + "px",
    right: "auto",
    width: Math.round(width) + "px",
    "max-width": Math.round(width) + "px",
    "max-height": Math.round(height) + "px",
    overflow: "auto",
    "z-index": "2147483000",
  });
  if (up)
    set(menu, {
      top: "auto",
      bottom: Math.round(vh - box.top + 8) + "px",
    });
  else
    set(menu, {
      bottom: "auto",
      top: Math.round(box.bottom + 8) + "px",
    });
}