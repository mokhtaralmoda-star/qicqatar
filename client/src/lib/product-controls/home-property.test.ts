import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import captures from "../original-flow-pages.json";
import {
  formatHomeCost,
  formatHomePolicyDate,
  homeCalendarCells,
  homeCalendarMenuHtml,
  homeContentsBucket,
  homePolicyBounds,
  homeValidUntil,
  homeValidUntilText,
  sanitizeHomeAddress,
} from "./home-property";

const here = dirname(fileURLToPath(import.meta.url));
const read = (path: string) => readFileSync(resolve(here, path), "utf8");

describe("home property source masks", () => {
  it("keeps only the source address characters and the 190 limit", () => {
    expect(sanitizeHomeAddress("لوسيل <b>#1</b>")).toBe("لوسيل b1b");
    expect(sanitizeHomeAddress("Apt 1, Bldg 2 - St. 3 & O'Neil")).toBe(
      "Apt 1, Bldg 2 - St. 3 & O'Neil"
    );
    expect(sanitizeHomeAddress("a".repeat(250), 190)).toHaveLength(190);
  });
  it("formats contents value as digits with thousands commas", () => {
    expect(formatHomeCost("250000")).toBe("250,000");
    expect(formatHomeCost("1a2b3c4567")).toBe("1,234,567");
    expect(formatHomeCost("")).toBe("");
  });
  it("buckets owner contents like the source thresholds", () => {
    expect(homeContentsBucket(1)).toBe(1);
    expect(homeContentsBucket(75000)).toBe(1);
    expect(homeContentsBucket(75001)).toBe(2);
    expect(homeContentsBucket(250000)).toBe(3);
    expect(homeContentsBucket(500000)).toBe(5);
    expect(homeContentsBucket(500001)).toBe(6);
  });
});

describe("home property policy date", () => {
  const today = new Date(2026, 10, 24);
  it("formats dates like the source in both locales", () => {
    expect(formatHomePolicyDate(today, "ar")).toBe("\u200F24 نوفمبر 2026");
    expect(formatHomePolicyDate(today, "en")).toBe("24 Nov 2026");
    expect(homeValidUntil(today)).toEqual(new Date(2027, 10, 23));
    expect(homeValidUntilText(today, "ar")).toBe(
      "صالح حتى \u200F23 نوفمبر 2027"
    );
    expect(homeValidUntilText(today, "en")).toBe("Valid until 23 Nov 2027");
  });
  it("limits the start date to today .. today+29", () => {
    const { min, max } = homePolicyBounds(today);
    expect(min).toEqual(today);
    expect(max).toEqual(new Date(2026, 11, 23));
  });
  it("renders source calendar cell states", () => {
    const cells = homeCalendarCells(new Date(2026, 10, 1), today, today);
    expect(cells).toHaveLength(42);
    expect(cells[0].date).toEqual(new Date(2026, 10, 1));
    const byDay = (d: number) =>
      cells.find(
        cell => cell.date.getMonth() === 10 && cell.date.getDate() === d
      )?.state;
    expect(byDay(23)).toBe("past");
    expect(byDay(24)).toBe("selected");
    expect(byDay(25)).toBe("allowed");
    expect(cells[41].state).toBe("offset");
    const december = homeCalendarCells(new Date(2026, 11, 1), today, today);
    const dec = (d: number) =>
      december.find(
        cell => cell.date.getMonth() === 11 && cell.date.getDate() === d
      )?.state;
    expect(dec(23)).toBe("allowed");
    expect(dec(24)).toBe("beyond");
  });
  it("renders the source-shaped menu markup", () => {
    const ar = homeCalendarMenuHtml({
      locale: "ar",
      cursor: new Date(2026, 10, 1),
      selected: today,
      today,
      top: 66,
      left: -114,
    });
    expect(ar).toContain(
      'class="dp__outer_menu_wrap dp--menu-wrapper" style="top: 66px; left: -114px; --calendar-width: 448px;"'
    );
    expect(ar).toContain(
      "ds-base-calendar-menu  ds-base-calendar-menu-disable-month-year-select ds-base-calendar--rtl dp__theme_light"
    );
    expect(ar).toContain('aria-label="نوفمبر-Open months overlay"');
    expect(ar).toContain('aria-label="Previous month" aria-disabled="true"');
    expect(ar).toContain("<!---->الأحد</div>");
    expect(ar).toContain(
      'aria-pressed="true" tabindex="0" data-test-id="dp-2026-11-24"'
    );
    expect(ar).toContain('class="dp__cell_inner dp__cell_disabled dp--past"');
    expect(ar).toContain(
      'class="dp__cell_inner dp__pointer dp--future dp__date_hover"'
    );
    expect(ar).toContain(
      'class="info-block__date-footer">صالح حتى \u200F23 نوفمبر 2027</div>'
    );
    const en = homeCalendarMenuHtml({
      locale: "en",
      cursor: new Date(2026, 11, 1),
      selected: today,
      today,
      top: 66,
      left: -114,
    });
    expect(en).not.toContain("ds-base-calendar--rtl");
    expect(en).toContain('aria-label="December-Open months overlay"');
    expect(en).toContain('aria-label="Next month" aria-disabled="true"');
    expect(en).toContain('class="dp__cell_inner dp__cell_disabled dp--future"');
    expect(en).toContain("Valid until 23 Nov 2027");
  });
});

describe("home property captures", () => {
  const home = captures.captures.filter(c => c.productId === "home");
  it("registers about-property as entry and owner as its next step", () => {
    expect(home.map(c => `${c.locale}:${c.route}`)).toEqual([
      "ar:home-insurance/about-property",
      "ar:home-insurance/owner-about-property",
      "ar:home-insurance/coverage",
      "ar:home-insurance/quote",
      "en:home-insurance/about-property",
      "en:home-insurance/owner-about-property",
      "en:home-insurance/coverage",
      "en:home-insurance/quote",
    ]);
    home.forEach(c => {
      expect(c.entryRoute).toBe("home-insurance/about-property");
      expect(c.entryRoute).not.toBe("home-insurance");
      expect(c.styleHref).toBe(`/qic-pages/home-flow-property-${c.locale}.css`);
    });
    expect(home.filter(c => c.entry).map(c => c.route)).toEqual([
      "home-insurance/about-property",
      "home-insurance/about-property",
    ]);
  });
  it("keeps the captured source markup and order", () => {
    for (const locale of ["ar", "en"] as const) {
      const about = read(
        `../original-flows/home/${locale}-about-property.html`
      );
      const owner = read(
        `../original-flows/home/${locale}-owner-about-property.html`
      );
      expect(about).toContain('data-product-id="home-flow-property"');
      const order = [
        'data-test="role-radio-owner"',
        'data-test="role-radio-tenant"',
        'data-test="address-input"',
        'data-test="cost-input"',
        'data-test="policy-date-input"',
      ].map(token => about.indexOf(token));
      expect(order.every(index => index > 0)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
      expect(owner).toContain('class="back-btn"');
      const cards = [1, 2, 3, 4, 5, 6].map(n =>
        owner.indexOf(`data-test="building-selected-radio-${n}"`)
      );
      expect(cards.every(index => index > 0)).toBe(true);
      expect([...cards].sort((a, b) => a - b)).toEqual(cards);
      expect(about).not.toMatch(/<script/i);
      expect(owner).not.toMatch(/<script/i);
    }
  });
  it("ships local-only scoped CSS without remote URLs", () => {
    for (const locale of ["ar", "en"]) {
      const css = read(
        `../../../public/qic-pages/home-flow-property-${locale}.css`
      );
      expect(css).toContain('[data-product-id="home-flow-property"]');
      expect(css).not.toMatch(/url\(["']?https?:\/\//);
    }
  });
});
