import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  isObservedInsuredEmail,
  normalizeObservedInsuredEmail,
  normalizeObservedInsuredVin,
  normalizeObservedFullName,
  formatObservedExpiry,
  observedInsuredExpiryError,
  parseObservedExpiry,
  observedInsuredVinError,
} from "./car-insured-observed-controls";

const htmlFor = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `./original-flows/car/observed-${locale}-insured-company.html`,
      import.meta.url
    ),
    "utf8"
  );

const cssFor = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../../public/qic-pages/car-observed-insured-company-${locale}.css`,
      import.meta.url
    ),
    "utf8"
  );

describe("observed car insured-info company captures", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`keeps the sanitized ${locale} company branch source boundary`, () => {
      const html = htmlFor(locale);
      expect(html).toContain('data-original-flow-product="car"');
      expect(html).toContain('data-product-id="car-flow-insured-info"');
      expect(html).toContain('data-source-provenance="observed"');
      expect(html).toContain('data-source-branch="company"');
      expect(html).toContain(`lang="${locale}"`);
      expect(html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      expect(html).toContain('style="width: 81%;"');
      expect(html).toContain('style="width: 72%;"');
      expect(html).not.toMatch(/<head\b|<body\b|<script\b|<iframe\b|<form\b/i);
      expect(html).not.toMatch(/\svalue\s*=|\svalue\s*=/i);
      expect(html).toContain('name="companyName"');
      expect(html).toContain('maxlength="60"');
      expect(html).toContain('data-test="InputEmailQC-input"');
      expect(html).toContain('data-test="vin-input"');
      expect(html).toContain('maxlength="17"');
      expect(html).toMatch(
        /<input\b(?=[^>]*data-test="insured-info-userid")(?=[^>]*disabled)[^>]*>/
      );
      expect(html).toMatch(
        /<button\b(?=[^>]*data-local-action="observed-insured-preview-next")(?=[^>]*type="button")[^>]*>/
      );
      expect(html).not.toContain("runtime-submit");
      expect(html).toContain('data-local-modal-open="insured-vin-help"');
      expect(html).toContain('data-local-modal="insured-vin-help"');
      expect(html).toContain('data-test="ModalQC-close"');
      expect(html).toContain('data-local-modal-close="insured-vin-help"');
    });

    it(`uses only locally referenced source CSS rules for ${locale}`, () => {
      const css = cssFor(locale);
      expect(css).toContain("source-url:");
      expect(css).toContain(".insured-info__section-name");
      expect(css).toContain(".question-button");
      expect(css).toContain(".email-input__domain-list");
      expect(css).toContain("/qic-assets/font-");
    });
  }
});

describe("observed car insured-info individual captures", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`keeps the sanitized ${locale} individual branch`, () => {
      const html = readFileSync(
        new URL(
          `./original-flows/car/observed-${locale}-insured-personal.html`,
          import.meta.url
        ),
        "utf8"
      );
      expect(html).toContain('data-source-branch="personal"');
      expect(html).toContain('name="civilIdExpiryDate"');
      expect(html).toContain('data-local-field="expiry"');
      expect(html).toContain('data-local-modal="insured-expiry-help"');
      // Gender + Full name are revealed after the first valid Continue (hidden until then)
      expect(html).toContain('data-local-field="gender"');
      expect(html).toContain('name="fullName"');
      expect(html).toContain('data-test="insured-info-gender-chevron"');
      expect(html).toMatch(/data-local-reveal="personal-extra"[^>]*hidden/);
      expect(html).toContain(
        locale === "ar"
          ? 'data-local-gender-options="ذكر|أنثى"'
          : 'data-local-gender-options="Male|Female"'
      );
      expect(html).not.toContain('name="companyName"');
      expect(html).not.toContain("data-v-4df7f4c6");
      // no copied identity values
      expect(html).not.toMatch(/name="civilId"[^>]*value="\d/);
    });
  }
  it("shows the picked expiry like the source and parses it back", () => {
    const date = new Date(2030, 10, 15);
    expect(formatObservedExpiry(date, "en")).toBe("15 Nov 2030");
    expect(formatObservedExpiry(date, "ar")).toBe("\u200f15 نوفمبر 2030");
    expect(parseObservedExpiry("15 Nov 2030")?.getTime()).toBe(date.getTime());
    expect(parseObservedExpiry("\u200f15 نوفمبر 2030")?.getTime()).toBe(
      date.getTime()
    );
    expect(parseObservedExpiry("15/11/2030")?.getTime()).toBe(date.getTime());
    expect(parseObservedExpiry("31 Feb 2030")).toBeNull();
  });
  it("validates the QID expiry like the source", () => {
    const today = new Date(2026, 10, 28);
    expect(observedInsuredExpiryError("", "en", today)).toBe(
      "Fill in the field"
    );
    expect(observedInsuredExpiryError("31/02/2030", "en", today)).toBe(
      "Fill in the field"
    );
    expect(observedInsuredExpiryError("01/01/2020", "en", today)).toBe(
      "Document expired"
    );
    expect(observedInsuredExpiryError("01/01/2020", "ar", today)).toBe(
      "الوثيقة منتهية الصلاحية"
    );
    expect(observedInsuredExpiryError("28/11/2026", "en", today)).toBeNull();
    expect(observedInsuredExpiryError("01/01/2029", "en", today)).toBeNull();
  });
});
describe("observed full-name mask", () => {
  it("keeps only letters, spaces, dash and apostrophe", () => {
    expect(normalizeObservedFullName("john smith 123")).toBe("john smith ");
    expect(normalizeObservedFullName("محمد علي٣")).toBe("محمد علي");
    expect(normalizeObservedFullName("O'Neil-Smith @#")).toBe("O'Neil-Smith ");
  });
});
describe("observed public validation rules", () => {
  it("uses the public email regex and source mask normalization without domain invention", () => {
    expect(isObservedInsuredEmail("unit@example.com")).toBe(true);
    expect(isObservedInsuredEmail("unit@example")).toBe(false);
    expect(isObservedInsuredEmail("unit @example.com")).toBe(false);
    expect(normalizeObservedInsuredEmail("unit +tag@@example..com")).toBe(
      "unit+tag@example.com"
    );
  });

  it("matches the exact source VIN mask and error ordering", () => {
    const valid = "1ABCD23EFG4567890";
    expect(normalizeObservedInsuredVin("1abc-d23efg4567890!")).toBe(valid);
    expect(observedInsuredVinError("", "en")).toBe("Fill in the field");
    expect(observedInsuredVinError("1ABC", "en")).toBe(
      "It has to consist of 17 symbols"
    );
    expect(observedInsuredVinError("1ABC$23EFG456789", "en")).toBe(
      "Use at least one Latin letter and one digit without special characters"
    );
    expect(observedInsuredVinError("ABCDEFGHJKLMNPRST", "en")).toBe(
      "Use at least one Latin letter and one digit without special characters"
    );
    expect(observedInsuredVinError("1ABCD23EFG456789I", "ar")).toBe(
      "لا يمكن أن يحتوي رقم القاعدة على الأحرف I أو O أو Q"
    );
    expect(observedInsuredVinError(valid, "en")).toBeNull();
  });

  it("keeps the adapter free of source runtime, network, storage, and user-state reads", () => {
    const source = readFileSync(
      new URL("./car-insured-observed-controls.ts", import.meta.url),
      "utf8"
    );
    expect(source).not.toMatch(/fetch\s*\(|XMLHttpRequest|FormData|WebSocket/);
    expect(source).not.toMatch(
      /localStorage|sessionStorage|indexedDB|document\.cookie/
    );
    expect(source).not.toMatch(/import\s+.*(?:source|session|message)/i);
  });
});
