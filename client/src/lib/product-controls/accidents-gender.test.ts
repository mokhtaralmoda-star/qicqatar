import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  ACCIDENTS_GENDER_CHOICES,
  isAccidentsGenderChoice,
} from "./accidents-gender";
import { accidentsRouteKind } from "./accidents";
import { accidentsDobGenderPath } from "./accidents-dob";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "../original-flow-pages";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

describe("native public PAB gender contract", () => {
  it("preserves source DOM order, labels and gender payload codes", () => {
    expect(ACCIDENTS_GENDER_CHOICES).toEqual([
      { code: "1", ar: "ذكر", en: "Male" },
      { code: "2", ar: "أنثى", en: "Female" },
    ]);
    expect(isAccidentsGenderChoice("1")).toBe(true);
    expect(isAccidentsGenderChoice("2")).toBe(true);
    for (const value of [undefined, "", "0", "3", "male", "female"])
      expect(isAccidentsGenderChoice(value)).toBe(false);
  });
  it("advances DOB to same-locale gender without dates or other query values", () => {
    for (const locale of ["ar", "en"] as const) {
      const path = accidentsDobGenderPath(locale);
      expect(path).toBe(`/${locale}/personal-accident-insurance/user-gender`);
      expect(accidentsRouteKind(`${path}?dob=private&name=private#test`)).toBe(
        "gender"
      );
      const dob = captureForPath(
        `/${locale}/personal-accident-insurance/user-dob`
      )!;
      const gender = captureForPath(path)!;
      expect(nextCapturedPath(dob)).toBe(path);
      expect(previousCapturedPath(gender, "personal-accident-insurance")).toBe(
        `/${locale}/personal-accident-insurance/user-dob`
      );
      expect(nextCapturedPath(gender)).toBe(
        `/${locale}/personal-accident-insurance/user-nationality`
      );
      expect(gender.provenance).toBe("observed");
      expect(gender.styleHref).toBe(
        "/qic-pages/accidents-flow-user-gender.css"
      );
    }
  });
  it("keeps the original chips and progress, without a fabricated Continue/calendar/reminder", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(
        `../original-flows/accidents/${locale}-user-gender.html`
      );
      expect(html).toContain('data-product-id="accidents-flow-user-gender"');
      expect(html).toContain('class="col-2-bg"');
      expect(html.match(/data-accidents-gender="[12]"/g)).toHaveLength(2);
      expect(html.indexOf('data-accidents-gender="1"')).toBeLessThan(
        html.indexOf('data-accidents-gender="2"')
      );
      expect(html).toContain(
        locale === "ar" ? "إختر الجنس" : "Select Your Gender"
      );
      expect(html).toContain("width: 62%;");
      expect(html).toContain("width: 50%;");
      expect(html).not.toContain("dobPicker_calendar");
      expect(html).not.toContain("vc-day");
      expect(html).not.toContain("accidents-dob-boundary");
      expect(html).toContain("/qic-product-assets/53dc6041388d14d1218b.svg");
    }
  });
  it("ships no source scripts, event handlers, trackers or entered callback values", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(
        `../original-flows/accidents/${locale}-user-gender.html`
      );
      expect(html).not.toMatch(
        /<script|<iframe|\son\w+\s*=|data-manus|googletagmanager|hotjar/i
      );
      for (const input of html.match(/<input\b[^>]*>/g) ?? []) {
        expect(input).toContain('value=""');
        expect(input).toContain("disabled");
        expect(input).toContain('data-private="true"');
      }
    }
  });
  it("reuses the native PAB CSS by changing only the product scope", () => {
    const dob = read("../../../public/qic-pages/accidents-flow-user-dob.css");
    const gender = read(
      "../../../public/qic-pages/accidents-flow-user-gender.css"
    );
    expect(gender).toBe(
      dob.replaceAll("accidents-flow-user-dob", "accidents-flow-user-gender")
    );
    expect(gender).not.toContain(
      'main[data-product-id="accidents-flow-user-dob"]'
    );
  });
});
