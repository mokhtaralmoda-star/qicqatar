import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import {
  formatHomePhoneEdit,
  homePhonePasteDigits,
  isValidHomePhone,
} from "./home-phone-input";
import { homeArticleSnapPoints } from "./home-articles";
import { homeHeaderState } from "./home-scroll-header";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("home native Qatar mask and caret", () => {
  it("retains only the locked prefix when empty or cleared", () => {
    expect(formatHomePhoneEdit("")).toEqual({
      value: "+974 ",
      start: 5,
      end: 5,
    });
    expect(formatHomePhoneEdit("+974 ", 0, 5)).toEqual({
      value: "+974 ",
      start: 5,
      end: 5,
    });
  });
  it("preserves middle edits instead of jumping to the end", () => {
    expect(formatHomePhoneEdit("+974 ٣٠٠١ ٢٠٠٠", 8, 11)).toEqual({
      value: "+974 3001 2000",
      start: 8,
      end: 11,
    });
    expect(formatHomePhoneEdit("+974 30012000", 10)).toEqual({
      value: "+974 3001 2000",
      start: 11,
      end: 11,
    });
  });
  it("protects the code boundary and handles deletion at the separator", () => {
    expect(formatHomePhoneEdit("+974 3000 0000", 1, 14)).toEqual({
      value: "+974 3000 0000",
      start: 5,
      end: 14,
    });
    expect(formatHomePhoneEdit("+974 30000000", 9).start).toBe(9);
  });
  it("normalizes international and localized clipboard digits once", () => {
    expect(homePhonePasteDigits("00974 ٥٠٠٠ ٠٠٠٠")).toBe("50000000");
    expect(homePhonePasteDigits("+974 ۷۰۰۰ ۰۰۰۰")).toBe("70000000");
    expect(formatHomePhoneEdit("00974 5000 0000").value).toBe("+974 5000 0000");
    expect(formatHomePhoneEdit("+974 5000 0000123").value).toBe(
      "+974 5000 0000"
    );
  });
  it("uses the published eight-digit Qatar starts", () => {
    for (const prefix of [3, 5, 6, 7])
      expect(isValidHomePhone(`${prefix}0000000`)).toBe(true);
    for (const value of ["", "+974 ", "5000000", "10000000", "40000000"])
      expect(isValidHomePhone(value)).toBe(false);
  });
});

describe("home native multi-card gallery", () => {
  it("advances one264px card plus16px gap, then the last partial snap", () => {
    expect(homeArticleSnapPoints(1454, 280)).toEqual([
      0, 280, 560, 840, 1120, 1400, 1454,
    ]);
    expect(homeArticleSnapPoints(1935, 280)).toEqual([
      0, 280, 560, 840, 1120, 1400, 1680, 1935,
    ]);
    expect(homeArticleSnapPoints(0, 280)).toEqual([0]);
  });
  it("reuses all seven original local pictures and reading times in both locales", () => {
    for (const locale of ["ar", "en"]) {
      const html = read(`../products/home/${locale}.html`);
      const section = html.slice(
        html.indexOf('<section class="rss'),
        html.indexOf('<section class="faq')
      );
      const paths = [
        ...section.matchAll(
          /src="(\/qic-product-assets\/[^\"]+\.(?:png|jpg))"/g
        ),
      ].map(match => match[1]);
      expect(paths).toHaveLength(7);
      paths.forEach(path =>
        expect(
          existsSync(new URL(`../../../public${path}`, import.meta.url))
        ).toBe(true)
      );
      const slugs = [
        "gardening-tips-qatar",
        "sustainable-living-tips-qatar",
        "home-office-set-up",
        "home-decor-accessories-qatar",
        "guide-to-paying-bills",
        "make-a-rental-more-homey",
        "find-apartment-for-rent-qatar",
      ];
      const links = [
        ...section.matchAll(
          /href="https:\/\/qic.online\/[^\"]+\/housing\/([^\"]+)"/g
        ),
      ].map(match => match[1]);
      expect(links).toEqual(slugs);
    }
  });
});

describe("home ownership and scroll integration", () => {
  it("keeps the observed200/600 header boundaries exact", () => {
    expect(homeHeaderState(200)).toEqual({ compact: false, leaving: false });
    expect(homeHeaderState(201)).toEqual({ compact: false, leaving: true });
    expect(homeHeaderState(600)).toEqual({ compact: false, leaving: false });
    expect(homeHeaderState(601)).toEqual({ compact: true, leaving: false });
  });
  it("owns both source instances, closest-form validation and the native gallery", () => {
    const home = read("./home.ts");
    expect(home).toContain(
      "querySelectorAll<HTMLInputElement>(PHONE_SELECTOR)"
    );
    expect(home).toContain('cta.closest(".form-wrapper")');
    expect(home).toContain("isValidHomePhone(controller.phone.value)");
    const page = read("../../pages/Home.tsx");
    expect(page).toContain('if (product.id === "home") return;');
    expect(page).toContain('product?.id === "home"');
    expect(page).toContain('(product?.id === "home" ? "demo" : undefined)');
    const header = read("./home-scroll-header.ts");
    expect(header).toContain("states.delete(nav)");
  });
  it("does not add persistence, service calls or protected navigation", () => {
    for (const path of [
      "./home-phone-input.ts",
      "./home-articles.ts",
      "./home-scroll-header.ts",
    ]) {
      const source = read(path);
      expect(source).not.toMatch(
        /\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage)\b/
      );
    }
  });
});
