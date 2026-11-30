import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  accidentsPeriodValid,
  accidentsStartDateAllowed,
  accidentsStartDateBackPath,
  accidentsStartDateBounds,
  accidentsStartDateFormat,
  accidentsStartDatePath,
} from "./accidents-startdate";
import { accidentsIdDateYears } from "./accidents-id-date";
import { accidentsRouteKind } from "./accidents";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "../original-flow-pages";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
describe("native local insurance period", () => {
  it("defaults to source today through four calendar years, with five ascending years", () => {
    const bounds = accidentsStartDateBounds(new Date(2026, 10, 22, 23, 55));
    expect(bounds.min).toEqual(new Date(2026, 10, 22));
    expect(bounds.max).toEqual(new Date(2030, 10, 22));
    expect(accidentsIdDateYears(bounds)).toEqual([
      2026, 2027, 2028, 2029, 2030,
    ]);
    expect(accidentsStartDateAllowed(bounds.min, bounds)).toBe(true);
    expect(accidentsStartDateAllowed(bounds.max, bounds)).toBe(true);
    expect(accidentsStartDateAllowed(new Date(2026, 10, 21), bounds)).toBe(
      false
    );
    expect(accidentsStartDateAllowed(new Date(2030, 10, 23), bounds)).toBe(
      false
    );
  });
  it("uses Gregorian leap dates and the source JS year+4 rollover", () => {
    expect(
      accidentsStartDateAllowed(
        new Date(2028, 1, 29),
        accidentsStartDateBounds(new Date(2026, 10, 22))
      )
    ).toBe(true);
    expect(accidentsStartDateBounds(new Date(2024, 1, 29)).max).toEqual(
      new Date(2028, 1, 29)
    );
    expect(accidentsStartDateBounds(new Date(2096, 1, 29)).max).toEqual(
      new Date(2100, 2, 1)
    );
  });
  it("keeps exact period values and full native month format", () => {
    expect(accidentsPeriodValid("1")).toBe(true);
    expect(accidentsPeriodValid("2")).toBe(true);
    for (const value of ["", "0", "3", "01", "year", "١"])
      expect(accidentsPeriodValid(value)).toBe(false);
    expect(accidentsStartDateFormat(new Date(2026, 10, 22), "en")).toBe(
      "22 November 2026"
    );
    expect(accidentsStartDateFormat(new Date(2026, 10, 22), "ar")).toBe(
      "\u200f22 نوفمبر 2026"
    );
  });
  it.each(["ar", "en"] as const)(
    "registers %s members and individual edges without payload",
    locale => {
      const path = accidentsStartDatePath(locale);
      expect(path).toBe(
        `/${locale}/personal-accident-insurance/user-startdate`
      );
      expect(path).not.toMatch(/[?#]/);
      expect(accidentsRouteKind(path)).toBe("startdate");
      const capture = captureForPath(path)!;
      expect(capture.productId).toBe("accidents");
      expect(nextCapturedPath(capture)).toBe(
        `/${locale}/personal-accident-insurance/user-contacts`
      );
      expect(previousCapturedPath(capture, "personal-accident-insurance")).toBe(
        `/${locale}/personal-accident-insurance/members`
      );
      expect(
        nextCapturedPath(
          captureForPath(`/${locale}/personal-accident-insurance/members`)!
        )
      ).toBe(path);
      expect(accidentsStartDateBackPath(locale, "individual")).toBe(
        `/${locale}/personal-accident-insurance/user-id`
      );
      expect(accidentsStartDateBackPath(locale, "family")).toBe(
        `/${locale}/personal-accident-insurance/members`
      );
    }
  );
  it("reuses desktop calendar, native initial value and cleanup without services", () => {
    const source = read("./accidents-startdate.ts");
    expect(source).toContain("installAccidentsIdDateControls(root");
    expect(source).toContain("initialValue: bounds.min");
    expect(source).toContain("questionHelp: false");
    expect(source).toContain("date.dispose()");
    expect(source).toContain('field.value = ""');
    expect(source).toContain("radio.checked = snapshot.checked");
    expect(source).toContain("radio.disabled = snapshot.disabled");
    expect(source).toContain("scope.innerHTML = initialMarkup");
    expect(source).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|setPolicyStartDate|history\.pushState|new WebSocket/
    );
  });
});
