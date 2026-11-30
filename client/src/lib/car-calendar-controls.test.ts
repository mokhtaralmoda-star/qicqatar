import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  getCalendarCells,
  getMonthOverlay,
  getPublicPolicyDateBounds,
  getYearOverlay,
  SOURCE_MAX_DAYS,
} from "./car-calendar-controls";

const fixtureToday = new Date(2026, 10, 19);
const fixtureBounds = getPublicPolicyDateBounds(fixtureToday);

const loadObserved = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `./original-flows/car/observed-${locale}-policy-date.html`,
      import.meta.url
    ),
    "utf8"
  );

const loadController = () =>
  readFileSync(new URL("./car-calendar-controls.ts", import.meta.url), "utf8");

describe("observed car policy-date calendar", () => {
  it("keeps the public new-policy branch at local today through today + 30 days", () => {
    expect(SOURCE_MAX_DAYS).toBe(30);
    expect(fixtureBounds.min).toEqual(new Date(2026, 10, 19));
    expect(fixtureBounds.max).toEqual(new Date(2026, 11, 19));
    const yearBoundary = getPublicPolicyDateBounds(new Date(2026, 11, 20));
    expect(yearBoundary.max).toEqual(new Date(2027, 0, 19));
  });

  it("generates the observed Sunday-first six physical rows and seven cells", () => {
    const cells = getCalendarCells(
      new Date(2026, 10, 1),
      fixtureBounds.min,
      fixtureBounds.max
    );
    expect(cells).toHaveLength(42);
    expect(cells[0]).toMatchObject({
      currentMonth: true,
      allowed: false,
      past: true,
    });
    expect(
      cells.find(cell => cell.date.getDate() === 19 && cell.currentMonth)
    ).toMatchObject({
      allowed: true,
      past: false,
    });
    expect(
      cells.filter(cell => cell.currentMonth && cell.allowed)
    ).toHaveLength(12);
    expect(cells.every(cell => cell.currentMonth || !cell.allowed)).toBe(true);
  });

  it("keeps the exact 12-month overlay order and public-bound disabling", () => {
    const en = getMonthOverlay(
      new Date(2026, 10, 1),
      fixtureBounds.min,
      fixtureBounds.max,
      "en"
    );
    const ar = getMonthOverlay(
      new Date(2026, 10, 1),
      fixtureBounds.min,
      fixtureBounds.max,
      "ar"
    );
    expect(en.map(item => item.label)).toEqual([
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
    expect(ar.map(item => item.label)).toEqual([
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
    expect(en.slice(0, 10).every(item => item.disabled)).toBe(true);
    expect(en.slice(10).every(item => !item.disabled)).toBe(true);
  });

  it("uses only the inclusive public-bound year span", () => {
    expect(getYearOverlay(fixtureBounds.min, fixtureBounds.max)).toEqual([
      2026,
    ]);
    expect(
      getYearOverlay(new Date(2026, 11, 20), new Date(2027, 0, 19))
    ).toEqual([2026, 2027]);
  });

  for (const locale of ["ar", "en"] as const) {
    it(`keeps ${locale} observed wrapper order, local state hooks, and no captured date`, () => {
      const html = loadObserved(locale);
      expect(html).toContain('data-source-provenance="observed"');
      expect(html).toContain('data-test="calendar-datepicker"');
      expect(html).toContain('data-test="calendar-datepicker-datepicker"');
      expect(html).toContain('class="dp__outer_menu_wrap"');
      expect(html).toContain('class="dp__instance_calendar" role="document"');
      expect(html).toContain('data-local-calendar-body="true"');
      expect(html).toContain('name="policyStartDate"');
      expect(html).toMatch(/<input\b[^>]*disabled[^>]*name="policyStartDate"/);
      expect(html).toContain('data-local-action="runtime-submit"');
      expect(html).toContain('type="button"');
      expect(html).not.toContain('class="recovered-car-language"');
      expect(html).toContain('class="flow-card__controls flow-card-section"');
      expect(html).toContain('style="width: 100%;"');
      expect(html).toContain(
        `data-original-flow-back="/${locale}/car-insurance/flow/insured-info"`
      );
      expect(html).not.toMatch(/<form\b|<script\b|<iframe\b|\son\w+=/i);
      expect(html).not.toMatch(/<input\b[^>]*\bvalue="[^"]+"/i);
      expect(html).not.toMatch(/href="https?:\/\/qic\.online/i);
    });
  }

  it("keeps the generated controller source-shaped and local-only", () => {
    const source = loadController();
    for (const className of [
      "dp--header-wrap",
      "dp__month_year_wrap",
      "dp--arrow-btn-nav",
      "dp__month_year_select",
      "dp__calendar_header",
      "dp__calendar_header_item",
      "dp__calendar_row",
      "dp__calendar_item",
      "dp__cell_inner",
      "dp__overlay_container",
      "dp__overlay_row",
      "dp__overlay_col",
      "dp__overlay_cell_disabled",
      "dp__button_bottom",
    ]) {
      expect(source).toContain(className);
    }
    expect(source).toContain('removeEventListener("click"');
    expect(source).toContain('removeEventListener("keydown"');
    expect(source).toContain("installedRoots.delete(root)");
    expect(source).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|navigator\.sendBeacon/
    );
  });
});
