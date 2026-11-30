import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  LIFE_CLASSIC_DEFAULT_YEAR,
  lifeClassicBirthBounds,
} from "./life-classic-date-rules";
import {
  __lifeClassicDatepickerTest,
  getLifeClassicCalendarCells,
  getLifeClassicMonthOverlay,
  getLifeClassicYearOverlay,
  lifeClassicYearCursor,
} from "./life-classic-datepicker";

const today = new Date(2026, 10, 19);
const bounds = lifeClassicBirthBounds(today);
const source = readFileSync(
  new URL("./life-classic-datepicker.ts", import.meta.url),
  "utf8"
);

describe("Life Classic local DOB datepicker helpers", () => {
  it("keeps the measured beneficiary calendar above a fixed footer", () => {
    const place = __lifeClassicDatepickerTest.calendarTopWithinBoundary;
    expect(place(426, 334, 680)).toBe(338);
    expect(place(19, 334, 680)).toBe(19);
    expect(place(426, 430, 680)).toBe(242);
    expect(place(426, 334, 300)).toBe(8);
  });

  it("preserves default placement when no viewport boundary is supplied", () => {
    const place = __lifeClassicDatepickerTest.calendarTopWithinBoundary;
    expect(place(426, 334)).toBe(426);
    expect(place(426, 334, Number.NaN)).toBe(426);
    expect(place(-5, 334)).toBe(8);
    expect(source).toContain("if (options.viewportBottom)");
    expect(source).toContain(
      "const itemRect = current.getBoundingClientRect()"
    );
    expect(source).toContain("list.scrollTop +=");
  });

  it("reuses the source-backed default month and exact date bounds", () => {
    expect(LIFE_CLASSIC_DEFAULT_YEAR).toBe(1991);
    expect(bounds.min).toEqual(new Date(1956, 10, 20));
    expect(bounds.max).toEqual(new Date(2008, 10, 19));
  });

  it("keeps the year-boundary cursor on an allowed month", () => {
    expect(
      lifeClassicYearCursor(new Date(1991, 0, 1), 1956, bounds.min, bounds.max)
    ).toEqual(new Date(1956, 10, 1));
    expect(
      lifeClassicYearCursor(new Date(1991, 11, 1), 2008, bounds.min, bounds.max)
    ).toEqual(new Date(2008, 10, 1));
    expect(
      lifeClassicYearCursor(new Date(1991, 5, 1), 1992, bounds.min, bounds.max)
    ).toEqual(new Date(1992, 5, 1));
  });

  it("generates Sunday-first six-week cells with offset blanks and bounded selection", () => {
    const cells = getLifeClassicCalendarCells(
      new Date(LIFE_CLASSIC_DEFAULT_YEAR, 0, 1),
      bounds.min,
      bounds.max
    );
    expect(cells).toHaveLength(42);
    expect(cells[0].date).toEqual(new Date(1990, 11, 30));
    expect(cells[0]).toMatchObject({ currentMonth: false, allowed: false });
    expect(cells.filter(cell => cell.currentMonth)).toHaveLength(31);
    expect(
      cells.filter(cell => cell.currentMonth && cell.allowed)
    ).toHaveLength(31);
    expect(cells.every(cell => cell.currentMonth || !cell.allowed)).toBe(true);

    const boundaryCells = getLifeClassicCalendarCells(
      new Date(1956, 10, 1),
      bounds.min,
      bounds.max
    );
    expect(
      boundaryCells.find(
        cell => cell.currentMonth && cell.date.getDate() === 19
      )
    ).toMatchObject({ allowed: false });
    expect(
      boundaryCells.find(
        cell => cell.currentMonth && cell.date.getDate() === 20
      )
    ).toMatchObject({ allowed: true });
  });

  it("keeps the exact English and Arabic month overlay order", () => {
    expect(
      getLifeClassicMonthOverlay(
        new Date(1991, 0, 1),
        bounds.min,
        bounds.max,
        "en"
      ).map(item => item.label)
    ).toEqual([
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
    ]);
    expect(
      getLifeClassicMonthOverlay(
        new Date(1991, 0, 1),
        bounds.min,
        bounds.max,
        "ar"
      ).map(item => item.label)
    ).toEqual([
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
    ]);
  });

  it("disables months outside the bound year/month and lists inclusive ascending years", () => {
    const minMonth = getLifeClassicMonthOverlay(
      new Date(1956, 10, 1),
      bounds.min,
      bounds.max,
      "en"
    );
    expect(minMonth.slice(0, 10).every(item => item.disabled)).toBe(true);
    expect(minMonth.slice(10).every(item => !item.disabled)).toBe(true);
    expect(getLifeClassicYearOverlay(bounds.min, bounds.max)).toEqual(
      Array.from({ length: 53 }, (_, index) => 1956 + index)
    );
  });

  it("keeps the renderer local and source-shaped", () => {
    for (const contract of [
      "installLifeClassicDatepicker",
      "portal.className = `ds-base-calendar",
      "data-v-f0d0aab0",
      "dp__menu dp__menu_index ds-base-calendar-menu dp__theme_light",
      "dp__instance_calendar",
      "dp__calendar_header_separator",
      "dp__calendar_row",
      "dp__overlay_container dp__container_block",
      "dp__button_bottom",
      'removeEventListener("click"',
      'removeEventListener("keydown"',
      "installedRoots.delete(root)",
    ])
      expect(source).toContain(contract);
    expect(source).toContain('style.height = "286px"');
    expect(source).toContain(
      'style.setProperty("--calendar-width", `${CALENDAR_WIDTH}px`)'
    );
    expect(source).toContain(
      'style.setProperty("--dp-menu-width", `${MENU_WIDTH}px`)'
    );
    expect(source).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|navigator\.sendBeacon|form\.submit\s*\(/
    );
  });
});
