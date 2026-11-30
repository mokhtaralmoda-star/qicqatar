import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  accidentsDobAllowed,
  accidentsDobBounds,
  accidentsDobCells,
  accidentsDobDefault,
  accidentsDobMenuCursor,
  accidentsDobMenuDate,
  accidentsDobKeyboardPage,
  accidentsDobPageAllowed,
  accidentsDobYears,
  ACCIDENTS_DOB_MONTHS,
  ACCIDENTS_DOB_WEEKDAYS,
} from "./accidents-dob";
import {
  accidentsNameDobPath,
  accidentsNameEdit,
  accidentsNameValid,
  accidentsRouteKind,
} from "./accidents";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "../original-flow-pages";

const bounds = accidentsDobBounds(new Date(2026, 10, 22));
const parts = (date: Date) => [
  date.getFullYear(),
  date.getMonth(),
  date.getDate(),
];

describe("native PAB DOB public rules", () => {
  it("uses the fixed public January 1 1991 default, not a relative age", () => {
    expect(parts(accidentsDobDefault())).toEqual([1991, 0, 1]);
  });
  it("uses full-date source 18–65 bounds, including Date's leap-day rollover", () => {
    expect(parts(bounds.min)).toEqual([1961, 10, 22]);
    expect(parts(bounds.max)).toEqual([2008, 10, 22]);
    const leap = accidentsDobBounds(new Date(2024, 1, 29));
    expect(parts(leap.min)).toEqual([1959, 2, 1]);
    expect(parts(leap.max)).toEqual([2006, 2, 1]);
    expect(accidentsDobAllowed(new Date(1961, 10, 21), bounds)).toBe(false);
    expect(accidentsDobAllowed(bounds.min, bounds)).toBe(true);
    expect(accidentsDobAllowed(bounds.max, bounds)).toBe(true);
    expect(accidentsDobAllowed(new Date(2008, 10, 23), bounds)).toBe(false);
  });
  it("keeps 48 ascending source years and 12 ordered months in both languages", () => {
    const years = accidentsDobYears(bounds);
    expect(years).toHaveLength(48);
    expect(years[0]).toBe(1961);
    expect(years.at(-1)).toBe(2008);
    expect(years.every((year, i) => !i || year === years[i - 1] + 1)).toBe(
      true
    );
    expect(ACCIDENTS_DOB_MONTHS.en).toHaveLength(12);
    expect(ACCIDENTS_DOB_MONTHS.ar).toHaveLength(12);
    expect(ACCIDENTS_DOB_MONTHS.ar[0]).toBe("يناير");
    expect(ACCIDENTS_DOB_MONTHS.en[11]).toBe("December");
    expect(ACCIDENTS_DOB_WEEKDAYS.ar).toEqual([
      "الأحد",
      "الاثنين",
      "الثلاثاء",
      "الأربعاء",
      "الخميس",
      "الجمعة",
      "السبت",
    ]);
  });
  it("uses Sunday-first trim-weeks with the native default's 35 cells", () => {
    const cells = accidentsDobCells(accidentsDobDefault(), bounds);
    expect(cells).toHaveLength(35);
    expect(parts(cells[0].date)).toEqual([1990, 11, 30]);
    expect(parts(cells.at(-1)!.date)).toEqual([1991, 1, 2]);
    expect(cells.filter(c => c.inMonth)).toHaveLength(31);
    expect(cells.every((c, i) => c.date.getDay() === i % 7)).toBe(true);
  });
  it("uses correct 28/35/42-row lengths, leap days and day-specific disabling", () => {
    expect(accidentsDobCells(new Date(2015, 1, 1), bounds)).toHaveLength(28);
    expect(
      accidentsDobCells(new Date(2000, 1, 1), bounds).filter(c => c.inMonth)
    ).toHaveLength(29);
    expect(accidentsDobCells(new Date(2026, 7, 1), bounds)).toHaveLength(42);
    const november = accidentsDobCells(new Date(1961, 10, 1), bounds).filter(
      c => c.inMonth
    );
    expect(november.find(c => c.date.getDate() === 21)!.allowed).toBe(false);
    expect(november.find(c => c.date.getDate() === 22)!.allowed).toBe(true);
  });
  it("preserves native month/year upper snapping and Date rollover, not another product's calendar", () => {
    expect(
      accidentsDobMenuCursor({ year: 2008, month: 9 }, "month", 11, bounds)
    ).toEqual({ year: 2008, month: 10 });
    expect(
      accidentsDobMenuCursor({ year: 1991, month: 11 }, "year", 2008, bounds)
    ).toEqual({ year: 2008, month: 10 });
    expect(
      parts(
        accidentsDobMenuDate(
          { year: 2008, month: 10 },
          new Date(1991, 0, 1),
          bounds
        )
      )
    ).toEqual([2008, 10, 22]);
    expect(
      parts(
        accidentsDobMenuDate(
          { year: 2000, month: 1 },
          new Date(1991, 0, 31),
          bounds
        )
      )
    ).toEqual([2000, 2, 2]);
  });
  it("uses Alt+PageUp/Down for years and native keyboard month-end clamping", () => {
    expect(
      parts(accidentsDobKeyboardPage(new Date(1991, 0, 1), 1, true))
    ).toEqual([1992, 0, 1]);
    expect(
      parts(accidentsDobKeyboardPage(new Date(1991, 0, 1), -1, true))
    ).toEqual([1990, 0, 1]);
    expect(
      parts(accidentsDobKeyboardPage(new Date(2000, 1, 29), 1, true))
    ).toEqual([2001, 1, 28]);
    expect(parts(accidentsDobKeyboardPage(new Date(2000, 0, 31), 1))).toEqual([
      2000, 1, 29,
    ]);
  });
  it("rejects months outside native focusDate bounds, but allows disabled days within a boundary month", () => {
    expect(accidentsDobPageAllowed(new Date(1961, 0, 22), bounds)).toBe(false);
    expect(accidentsDobPageAllowed(new Date(1961, 10, 21), bounds)).toBe(true);
    expect(accidentsDobPageAllowed(new Date(2008, 11, 1), bounds)).toBe(false);
    expect(accidentsDobPageAllowed(bounds.max, bounds)).toBe(true);
  });
});

describe("local name → DOB sequence and capture isolation", () => {
  it("uses the source's allowed alphabet and atomic invalid-edit rejection", () => {
    expect(accidentsNameEdit("Ali", "Ali2")).toBe("Ali");
    expect(accidentsNameEdit("", "محمد")).toBe("محمد");
    expect(accidentsNameValid("O'Neil")).toBe(true);
    expect(accidentsNameValid("محمد-علي")).toBe(true);
    for (const value of ["", "   ", "---", "_", "Ali123", "Émile"])
      expect(accidentsNameValid(value)).toBe(false);
  });
  it("classifies DOB and uses locale-only continuations without private query parameters", () => {
    for (const locale of ["ar", "en"] as const) {
      const path = accidentsNameDobPath(locale);
      expect(path).toBe(`/${locale}/personal-accident-insurance/user-dob`);
      expect(accidentsRouteKind(`${path}?name=private&dob=private#test`)).toBe(
        "dob"
      );
      const name = captureForPath(
        `/${locale}/personal-accident-insurance/user-name`
      )!;
      const dob = captureForPath(path)!;
      expect(nextCapturedPath(name)).toBe(path);
      expect(previousCapturedPath(dob, "personal-accident-insurance")).toBe(
        `/${locale}/personal-accident-insurance/user-name`
      );
      expect(nextCapturedPath(dob)).toBe(
        `/${locale}/personal-accident-insurance/user-gender`
      );
      expect(dob.styleHref).toBe("/qic-pages/accidents-flow-user-dob.css");
    }
  });
  it("ships native sanitized inline templates, with no trackers or entered private fields", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = readFileSync(
        new URL(
          `../original-flows/accidents/${locale}-user-dob.html`,
          import.meta.url
        ),
        "utf8"
      );
      expect(html).toContain('data-product-id="accidents-flow-user-dob"');
      expect(html).toContain('class="dobPicker_calendar"');
      expect(html).toContain('value="1991"');
      expect(html).toContain("/qic-product-assets/53dc6041388d14d1218b.svg");
      expect(html.match(/class="vc-day /g)).toHaveLength(35);
      expect(html).not.toMatch(
        /<script|<iframe|\son\w+\s*=|data-manus|googletagmanager|hotjar/i
      );
      const inputs = html.match(/<input\b[^>]*>/g)!;
      for (const input of inputs)
        if (!/data-local-field="accidents-dob-(month|year)"/.test(input))
          expect(input).toContain('value=""');
    }
  });
  it("copies the existing native CSS with only the product scope changed", () => {
    const name = readFileSync(
      new URL(
        "../../../public/qic-pages/accidents-flow-user-name-ar.css",
        import.meta.url
      ),
      "utf8"
    );
    const dob = readFileSync(
      new URL(
        "../../../public/qic-pages/accidents-flow-user-dob.css",
        import.meta.url
      ),
      "utf8"
    );
    expect(dob).toBe(
      name.replaceAll("accidents-flow-user-name", "accidents-flow-user-dob")
    );
    expect(dob).not.toContain(
      'main[data-product-id="accidents-flow-user-name"]'
    );
  });
});
