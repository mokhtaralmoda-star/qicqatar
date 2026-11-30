import { beforeEach, describe, expect, it } from "vitest";
import {
  clearAccidentsQuoteContext,
  getAccidentsQuoteContext,
  getOrCreateAccidentsLocalQuoteReference,
  saveAccidentsQuotePersonCount,
  saveAccidentsQuotePlan,
  saveAccidentsQuotePeriod,
  syncAccidentsQuoteRoute,
} from "./accidents-quote-context";

beforeEach(clearAccidentsQuoteContext);

describe("non-personal local accident quote selections", () => {
  it("direct entry has current-day reference defaults, not a captured quote", () => {
    expect(getAccidentsQuoteContext("ar", new Date(2026, 10, 23))).toEqual({
      planPrice: 700,
      personCount: 1,
      startDate: new Date(2026, 10, 23),
      periodYears: 1,
    });
  });
  it("carries only accepted plan, period and count through the local quote/back", () => {
    saveAccidentsQuotePersonCount("ar", 3);
    saveAccidentsQuotePeriod("ar", new Date(2026, 11, 5), 2);
    saveAccidentsQuotePlan("ar", 200);
    syncAccidentsQuoteRoute("/ar/personal-accident-insurance/quote");
    syncAccidentsQuoteRoute(
      "/ar/personal-accident-insurance/payment-select-plan"
    );
    expect(getAccidentsQuoteContext("ar")).toEqual({
      planPrice: 200,
      personCount: 3,
      startDate: new Date(2026, 11, 5),
      periodYears: 2,
    });
    expect(Object.keys(getAccidentsQuoteContext("ar")).sort()).toEqual([
      "periodYears",
      "personCount",
      "planPrice",
      "startDate",
    ]);
  });
  it("clones dates on input and read", () => {
    const date = new Date(2027, 0, 31);
    saveAccidentsQuotePeriod("en", date, 1);
    date.setFullYear(2030);
    const copy = getAccidentsQuoteContext("en");
    copy.startDate.setFullYear(2035);
    expect(getAccidentsQuoteContext("en").startDate).toEqual(
      new Date(2027, 0, 31)
    );
  });
  it.each([
    "/en/personal-accident-insurance/quote",
    "/ar/travel-insurance",
    "/ar/personal-accident-insurance",
    "/ar/personal-accident-insurance/payment",
  ])("clears on language change or departure: %s", route => {
    saveAccidentsQuotePlan("ar", 400);
    saveAccidentsQuotePersonCount("ar", 4);
    syncAccidentsQuoteRoute(route);
    expect(getAccidentsQuoteContext("ar").planPrice).toBe(700);
    expect(getAccidentsQuoteContext("ar").personCount).toBe(1);
  });
  it("never exposes another locale's selections", () => {
    saveAccidentsQuotePlan("en", 200);
    expect(getAccidentsQuoteContext("ar").planPrice).toBe(700);
  });
  it("rejects invalid counts and dates", () => {
    saveAccidentsQuotePersonCount("en", 0);
    saveAccidentsQuotePersonCount("en", 1.5);
    saveAccidentsQuotePeriod("en", new Date(NaN), 2);
    expect(getAccidentsQuoteContext("en").personCount).toBe(1);
    expect(getAccidentsQuoteContext("en").periodYears).toBe(1);
  });
  it("creates only a clearly local reference and keeps it through quote/back", () => {
    saveAccidentsQuotePlan("ar", 400);
    const reference = getOrCreateAccidentsLocalQuoteReference("ar");
    expect(reference).toMatch(/^LOCAL-[A-F0-9]{8}$/);
    syncAccidentsQuoteRoute("/ar/personal-accident-insurance/quote");
    syncAccidentsQuoteRoute(
      "/ar/personal-accident-insurance/payment-select-plan"
    );
    expect(getOrCreateAccidentsLocalQuoteReference("ar")).toBe(reference);
    expect(getAccidentsQuoteContext("ar").planPrice).toBe(400);
    clearAccidentsQuoteContext();
    expect(getAccidentsQuoteContext("ar").planPrice).toBe(700);
    expect(getOrCreateAccidentsLocalQuoteReference("ar")).not.toBe(reference);
  });
  it("local references do not cross language or departure guards", () => {
    const first = getOrCreateAccidentsLocalQuoteReference("ar");
    syncAccidentsQuoteRoute("/en/personal-accident-insurance/quote");
    expect(getOrCreateAccidentsLocalQuoteReference("en")).not.toBe(first);
    syncAccidentsQuoteRoute("/en/travel-insurance");
    expect(getOrCreateAccidentsLocalQuoteReference("en")).not.toBe(first);
    expect(Object.keys(getAccidentsQuoteContext("en")).sort()).toEqual([
      "periodYears",
      "personCount",
      "planPrice",
      "startDate",
    ]);
  });
});
