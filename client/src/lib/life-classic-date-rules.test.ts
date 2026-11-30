import { describe, expect, it } from "vitest";
import {
  lifeClassicBirthBounds,
  lifeClassicBirthError,
  parseLifeClassicBirth,
  formatLifeClassicBirth,
  maskLifeClassicBirth,
  formatLifeClassicBirthEdit,
  LIFE_CLASSIC_DEFAULT_YEAR,
} from "./life-classic-date-rules";

describe("source Life Classic DOB field rules", () => {
  const today = new Date(2026, 10, 20);
  it("normalizes the minimum date regardless of the current clock time", () => {
    const midnightBounds = lifeClassicBirthBounds(today);
    const afternoonBounds = lifeClassicBirthBounds(
      new Date(2026, 10, 20, 15, 45, 30)
    );
    expect(afternoonBounds.min.getTime()).toBe(midnightBounds.min.getTime());
    expect(afternoonBounds.max.getTime()).toBe(midnightBounds.max.getTime());
    expect(
      lifeClassicBirthError("21/11/1956", new Date(2026, 10, 20, 15, 45))
    ).toBeNull();
  });
  it("keeps the published cursor and inclusive allowed dates without inventing a 65-year form cutoff", () => {
    expect(LIFE_CLASSIC_DEFAULT_YEAR).toBe(1991);
    const bounds = lifeClassicBirthBounds(today);
    expect(formatLifeClassicBirth(bounds.min)).toBe("21/11/1956");
    expect(formatLifeClassicBirth(bounds.max)).toBe("20/11/2008");
    expect(lifeClassicBirthError("21/11/1956", today)).toBeNull();
    expect(lifeClassicBirthError("20/11/1956", today)).toBe("under70");
    expect(lifeClassicBirthError("20/11/2008", today)).toBeNull();
    expect(lifeClassicBirthError("21/11/2008", today)).toBe("adult");
  });
  it.each(["", "31/02/1991", "00/11/1991", "20/13/1991", "20/11/91"])(
    "rejects an incomplete/invalid date %s",
    value => {
      expect(parseLifeClassicBirth(value)).toBeNull();
      expect(lifeClassicBirthError(value, today)).toBe("required");
    }
  );
  it("masks manual day-month-year input and keeps leap-day parsing strict", () => {
    expect(maskLifeClassicBirth("20111991")).toBe("20/11/1991");
    expect(maskLifeClassicBirth("20/11/1991")).toBe("20/11/1991");
    expect(parseLifeClassicBirth("29/02/1992")).not.toBeNull();
    expect(parseLifeClassicBirth("29/02/1991")).toBeNull();
  });
  it("preserves caret and selection when separators are inserted", () => {
    expect(formatLifeClassicBirthEdit("20111991", 3)).toEqual({
      value: "20/11/1991",
      start: 4,
      end: 4,
    });
    expect(formatLifeClassicBirthEdit("20111991", 2, 6)).toEqual({
      value: "20/11/1991",
      start: 2,
      end: 8,
    });
    expect(formatLifeClassicBirthEdit("20/11/1991", 3, 6)).toEqual({
      value: "20/11/1991",
      start: 3,
      end: 6,
    });
    expect(formatLifeClassicBirthEdit("20/1/1991", 4)).toEqual({
      value: "20/11/991",
      start: 4,
      end: 4,
    });
  });
});
