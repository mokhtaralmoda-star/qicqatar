import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  changeTravelParty,
  travelPartySummary,
  validTravelersTotal,
} from "./travel-travelers";
import {
  formatPublicTravelDate,
  normalizeTravelCalendarMonth,
  travelCalendarDays,
  validPublicTravelIso,
} from "./travel-calendar";
import {
  travelStateFromQuery,
  travelQueryFromState,
  validTravelReturn,
} from "./travel";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-22T09:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("travel source public widgets", () => {
  it("requires an adult and caps the combined party at30", () => {
    expect(changeTravelParty({ adults: 1, children: 0 }, "adults", -1)).toEqual(
      { adults: 1, children: 0 }
    );
    expect(
      changeTravelParty({ adults: 1, children: 0 }, "children", -1)
    ).toEqual({ adults: 1, children: 0 });
    expect(
      changeTravelParty({ adults: 2, children: 27 }, "children", 1)
    ).toEqual({ adults: 2, children: 28 });
    expect(changeTravelParty({ adults: 2, children: 28 }, "adults", 1)).toEqual(
      { adults: 2, children: 28 }
    );
    expect(
      changeTravelParty({ adults: 30, children: 0 }, "children", 1)
    ).toEqual({ adults: 30, children: 0 });
  });
  it("uses the exact public source number copy in both locales", () => {
    expect(travelPartySummary("ar", 1)).toBe("شخص واحد");
    expect(travelPartySummary("ar", 3)).toBe("شخصان 3");
    expect(travelPartySummary("en", 1)).toBe("1 person");
    expect(travelPartySummary("en", 2)).toBe("2 people");
  });
  it("carries an actual public party total without new query keys", () => {
    const state = travelStateFromQuery(
      "tripType=multi&destination=gcc&departure=2026-11-22&travelers=4&adults=2&children=2&phone=ignored"
    );
    expect(state.travelers).toBe(4);
    const params = new URLSearchParams(travelQueryFromState(state));
    expect(params.get("travelers")).toBe("4");
    expect([...params.keys()]).toEqual([
      "tripType",
      "destination",
      "departure",
      "travelers",
    ]);
    for (const value of [null, "0", "31", "-1", "2.5", "invalid"])
      expect(validTravelersTotal(value)).toBe(1);
  });
  it("renders seven real Gregorian columns across a year boundary", () => {
    const december = travelCalendarDays(2026, 11);
    expect(december.every(row => row.length === 7)).toBe(true);
    expect(december.flat()).toContain("2026-12-31");
    expect(december.at(-1)).toContain("2027-01-01");
    expect(travelCalendarDays(2028, 1).flat()).toContain("2028-02-29");
    expect(travelCalendarDays(1, 0).flat()).toContain("0001-01-01");
  });
  it("formats valid future Gregorian dates", () => {
    expect(formatPublicTravelDate("ar", "2027-01-01")).toBe("1 يناير 2027");
    expect(formatPublicTravelDate("en", "2027-03-12")).toBe("12 March 2027");
    expect(validPublicTravelIso("2027-01-01")).toBe("2027-01-01");
    expect(validPublicTravelIso("2027-02-29")).toBeNull();
    expect(validPublicTravelIso("2028-02-29")).toBe("2028-02-29");
    expect(validPublicTravelIso("2025-01-01")).toBeNull();
  });
  it("uses the current day for query dates, not the historical capture floor", () => {
    expect(validPublicTravelIso("2026-11-21")).toBeNull();
    expect(validPublicTravelIso("2026-11-22")).toBe("2026-11-22");
    vi.setSystemTime(new Date("2026-11-23T00:00:00Z"));
    expect(validPublicTravelIso("2026-11-22")).toBeNull();
    expect(
      travelStateFromQuery("departure=2026-11-22&return=2026-12-01").returnDate
    ).toBeNull();
  });
  it("does not let query dates bypass return ordering and the60/90-day cap", () => {
    for (const date of ["2026-11-30", "2026-12-01", "2027-04-01"]) {
      expect(
        travelStateFromQuery(
          `destination=gcc&departure=2026-12-01&return=${date}`
        ).returnDate
      ).toBeNull();
    }
    expect(validTravelReturn("2026-12-01", "2027-01-30", "worldwide")).toBe(
      true
    );
    expect(validTravelReturn("2026-12-01", "2027-01-31", "worldwide")).toBe(
      false
    );
    expect(validTravelReturn("2026-12-01", "2027-03-01", "gcc")).toBe(true);
    expect(validTravelReturn("2026-12-01", "2027-03-01", "worldwide")).toBe(
      false
    );
    const annual = travelStateFromQuery(
      "tripType=multi&destination=gcc&departure=2026-12-01&return=2026-12-02"
    );
    expect(annual.returnDate).toBeNull();
    expect(
      new URLSearchParams(
        travelQueryFromState({ ...annual, returnDate: "2026-12-02" })
      ).has("return")
    ).toBe(false);
  });
  it("normalizes month indices at four-digit ISO bounds without preventing past browsing", () => {
    expect(normalizeTravelCalendarMonth(-1)).toBe(12);
    expect(normalizeTravelCalendarMonth(2026 * 12 + 9)).toBe(2026 * 12 + 9);
    expect(normalizeTravelCalendarMonth(Infinity)).toBe(2026 * 12 + 10);
    expect(normalizeTravelCalendarMonth(9999 * 12 + 12)).toBe(9999 * 12 + 10);
    expect(normalizeTravelCalendarMonth(9999 * 12 + 12, true)).toBe(
      9999 * 12 + 11
    );
  });
});
