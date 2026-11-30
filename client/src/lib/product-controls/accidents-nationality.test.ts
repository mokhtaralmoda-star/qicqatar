import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  ACCIDENTS_NATIONALITIES,
  accidentsNationalityOptions,
  accidentsNationalityValid,
  accidentsPhoneAgent,
} from "./accidents-nationality";
import { accidentsNationalityScrollMetrics } from "./accidents-nationality-scroll";
import { accidentsGenderNationalityPath } from "./accidents-gender";
import { accidentsRouteKind } from "./accidents";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "../original-flow-pages";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

describe("native public PAB nationality contract", () => {
  it("preserves all256public options and native popularity order in both locales", () => {
    const popular = [
      "082",
      "153",
      "135",
      "096",
      "182",
      "136",
      "014",
      "027",
      "100",
      "004",
      "088",
      "064",
      "166",
      "068",
      "040",
      "010",
    ];
    for (const locale of ["ar", "en"] as const) {
      expect(ACCIDENTS_NATIONALITIES[locale]).toHaveLength(256);
      expect(
        new Set(ACCIDENTS_NATIONALITIES[locale].map(option => option.code)).size
      ).toBe(256);
      expect(
        ACCIDENTS_NATIONALITIES[locale].slice(0, 16).map(option => option.code)
      ).toEqual(popular);
      expect(ACCIDENTS_NATIONALITIES[locale][3]).toEqual({
        code: "096",
        label: locale === "ar" ? "الكويت" : "Kuwait",
        flag: "kw",
      });
    }
    expect(
      new Set(ACCIDENTS_NATIONALITIES.ar.map(option => option.code))
    ).toEqual(new Set(ACCIDENTS_NATIONALITIES.en.map(option => option.code)));
    // Do not silently correct the source's inconsistent English label for004.
    expect(
      ACCIDENTS_NATIONALITIES.en.find(option => option.code === "004")?.label
    ).toBe("American Samoa");
    expect(
      ACCIDENTS_NATIONALITIES.ar.find(option => option.code === "004")?.label
    ).toBe("الولايات المتحدة الأمريكية");
  });
  it("matches native lowercase/trim substring filtering while preserving order", () => {
    expect(
      accidentsNationalityOptions("en", "  kUwAiT ").map(option => option.code)
    ).toEqual(["096"]);
    expect(
      accidentsNationalityOptions("ar", "الكويت").map(option => option.code)
    ).toEqual(["096"]);
    expect(accidentsNationalityOptions("en", "zzzz")).toEqual([]);
    expect(accidentsNationalityOptions("ar", "")).toEqual(
      ACCIDENTS_NATIONALITIES.ar
    );
    const results = accidentsNationalityOptions("en", "land");
    expect(results).toEqual(
      ACCIDENTS_NATIONALITIES.en.filter(option =>
        option.label.toLowerCase().includes("land")
      )
    );
  });
  it("accepts only source codes, not labels or private query values", () => {
    for (const locale of ["ar", "en"] as const) {
      expect(accidentsNationalityValid(locale, "096")).toBe(true);
      for (const code of [null, "", "Kuwait", "الكويت", "gender=1", "unknown"])
        expect(accidentsNationalityValid(locale, code)).toBe(false);
    }
  });
  it("continues both gender choices to the same locale-only nationality path", () => {
    for (const locale of ["ar", "en"] as const) {
      const path = accidentsGenderNationalityPath(locale);
      expect(path).toBe(
        `/${locale}/personal-accident-insurance/user-nationality`
      );
      expect(
        accidentsRouteKind(`${path}?gender=private&dob=private#test`)
      ).toBe("nationality");
      const gender = captureForPath(
        `/${locale}/personal-accident-insurance/user-gender`
      )!;
      const nationality = captureForPath(path)!;
      expect(nextCapturedPath(gender)).toBe(path);
      expect(
        previousCapturedPath(nationality, "personal-accident-insurance")
      ).toBe(`/${locale}/personal-accident-insurance/user-gender`);
      expect(nextCapturedPath(nationality)).toBe(
        `/${locale}/personal-accident-insurance/user-id`
      );
      expect(nationality.provenance).toBe("observed");
    }
  });
  it("keeps native empty form, progress, field, button, reminder and phone popup", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(
        `../original-flows/accidents/${locale}-user-nationality.html`
      );
      expect(html).toContain(
        'data-product-id="accidents-flow-user-nationality"'
      );
      expect(html).toContain(
        locale === "ar" ? "إختر جنسيتك" : "Select Your Nationality"
      );
      expect(html).toContain("width: 75%;");
      expect(html).toContain("width: 62%;");
      expect(html).toContain('class="boxForm_step5"');
      expect(html).toContain('class="reminder"');
      expect(html).toContain(
        'data-local-action="accidents-nationality-continue"'
      );
      expect(html).toContain("data-accidents-nationality-mobile");
      expect(html).toContain('class="mobile-select"');
      expect(html).toContain('data-accidents-nationality-code="096"');
      expect(html.match(/data-accidents-nationality-code=/g)).toHaveLength(512);
      expect(html).not.toContain('class="multiselect__single"');
      expect(html).not.toContain("dobPicker_calendar");
      expect(html).toContain("data:image/png;base64,");
      expect(html).toContain("/qic-product-assets/53dc6041388d14d1218b.svg");
    }
  });
  it("sanitizes every desktop/mobile/callback input and all source executables", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(
        `../original-flows/accidents/${locale}-user-nationality.html`
      );
      expect(html).not.toMatch(
        /<script|<iframe|<object|\son\w+\s*=|data-manus|\saction=|\sformaction=/i
      );
      for (const input of html.match(/<input\b[^>]*>/g) ?? []) {
        expect(input).toContain('value=""');
        expect(input).toContain("disabled");
        expect(input).toContain('data-private="true"');
        expect(input).toContain('autocomplete="off"');
      }
      expect(html).toContain('data-local-action="blocked-submit"');
    }
  });
  it("reuses native PAB CSS with only the product scope replaced", () => {
    expect(
      read("../../../public/qic-pages/accidents-flow-user-nationality.css")
    ).toBe(
      read("../../../public/qic-pages/accidents-flow-user-dob.css").replaceAll(
        "accidents-flow-user-dob",
        "accidents-flow-user-nationality"
      )
    );
  });
  it("uses phone UA rather than viewport width for the source mobile popup", () => {
    expect(
      accidentsPhoneAgent(
        "Mozilla/5.0 (iPhone; CPU iPhone OS17_0 like Mac OS X)"
      )
    ).toBe(true);
    expect(
      accidentsPhoneAgent(
        "Mozilla/5.0 (Linux; Android14) AppleWebKit Chrome Mobile Safari"
      )
    ).toBe(true);
    expect(
      accidentsPhoneAgent("Mozilla/5.0 (Windows NT10.0; Win64; x64) Chrome")
    ).toBe(false);
    expect(
      accidentsPhoneAgent("Mozilla/5.0 (iPad; CPU OS17_0 like Mac OS X)")
    ).toBe(false);
  });
  it("matches the recorded native scrollbar minimum, transform and clamps", () => {
    const metrics = accidentsNationalityScrollMetrics(300, 14639, 1000);
    expect(metrics.scrollable).toBe(true);
    expect(metrics.sizePercent).toBe(5.5);
    expect(metrics.translatePercent).toBeCloseTo(119.826, 3);
    expect(
      accidentsNationalityScrollMetrics(300, 14639, -100).translatePercent
    ).toBe(0);
    expect(
      accidentsNationalityScrollMetrics(300, 14639, 999999).translatePercent
    ).toBeCloseTo(((100 - 5.5) / 5.5) * 100);
    expect(accidentsNationalityScrollMetrics(300, 56, 0)).toEqual({
      scrollable: false,
      sizePercent: 100,
      translatePercent: 0,
    });
    expect(accidentsNationalityScrollMetrics(0, 0, 0).scrollable).toBe(false);
  });
});
