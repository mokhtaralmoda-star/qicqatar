import { describe, expect, it } from "vitest";
import {
  calculateVisitorMarketPrice,
  formatVisitorMarketAmount,
  VISITOR_ADDON_LOCAL_MONTHLY_RATE_QAR,
  VISITOR_DURATION_EXPECTED_DAYS,
  VISITOR_DURATION_MONTHS,
  VISITOR_MARKET_PRICE_PROVENANCE,
} from "./visitor-market-price";
import type { VisitorMarketTrip } from "./visitor-market-price";

const durationCases = [
  {
    code: "V30",
    days: 30,
    months: 1,
    perPerson: 50,
    one: 50,
    two: 100,
    ten: 500,
  },
  {
    code: "V60",
    days: 60,
    months: 2,
    perPerson: 100,
    one: 100,
    two: 200,
    ten: 1000,
  },
  {
    code: "V90",
    days: 90,
    months: 3,
    perPerson: 150,
    one: 150,
    two: 300,
    ten: 1500,
  },
  {
    code: "V120",
    days: 120,
    months: 4,
    perPerson: 200,
    one: 200,
    two: 400,
    ten: 2000,
  },
  {
    code: "V150",
    days: 150,
    months: 5,
    perPerson: 250,
    one: 250,
    two: 500,
    ten: 2500,
  },
  {
    code: "V180",
    days: 180,
    months: 6,
    perPerson: 300,
    one: 300,
    two: 600,
    ten: 3000,
  },
  {
    code: "V210",
    days: 210,
    months: 7,
    perPerson: 350,
    one: 350,
    two: 700,
    ten: 3500,
  },
  {
    code: "V240",
    days: 240,
    months: 8,
    perPerson: 400,
    one: 400,
    two: 800,
    ten: 4000,
  },
  {
    code: "V270",
    days: 270,
    months: 9,
    perPerson: 450,
    one: 450,
    two: 900,
    ten: 4500,
  },
  {
    code: "V300",
    days: 300,
    months: 10,
    perPerson: 500,
    one: 500,
    two: 1000,
    ten: 5000,
  },
  {
    code: "V330",
    days: 330,
    months: 11,
    perPerson: 550,
    one: 550,
    two: 1100,
    ten: 5500,
  },
  {
    code: "V365",
    days: 365,
    months: 12,
    perPerson: 600,
    one: 600,
    two: 1200,
    ten: 6000,
  },
] as const;

const emptyPrice = {
  provenance: VISITOR_MARKET_PRICE_PROVENANCE,
  months: null,
  healthPerPerson: null,
  healthTotal: null,
  addonPerPerson: null,
  addonTotal: null,
  total: null,
} as const;

function trip(code: string, durationDays: number): VisitorMarketTrip {
  return { durationCode: code, durationDays };
}

describe("visitor market price estimator", () => {
  it("keeps explicit source duration maps for all twelve visitor products", () => {
    expect(VISITOR_DURATION_MONTHS).toEqual({
      V30: 1,
      V60: 2,
      V90: 3,
      V120: 4,
      V150: 5,
      V180: 6,
      V210: 7,
      V240: 8,
      V270: 9,
      V300: 10,
      V330: 11,
      V365: 12,
    });
    expect(VISITOR_DURATION_EXPECTED_DAYS).toEqual({
      V30: 30,
      V60: 60,
      V90: 90,
      V120: 120,
      V150: 150,
      V180: 180,
      V210: 210,
      V240: 240,
      V270: 270,
      V300: 300,
      V330: 330,
      V365: 365,
    });
    expect(VISITOR_ADDON_LOCAL_MONTHLY_RATE_QAR).toBe(25);
  });

  it("prices every allowed duration with health and unselected addon estimates", () => {
    for (const duration of durationCases) {
      const addonPerPerson =
        VISITOR_ADDON_LOCAL_MONTHLY_RATE_QAR * duration.months;

      expect(
        calculateVisitorMarketPrice(trip(duration.code, duration.days), 1)
      ).toEqual({
        provenance: "market-estimate",
        months: duration.months,
        healthPerPerson: duration.perPerson,
        healthTotal: duration.one,
        addonPerPerson,
        addonTotal: addonPerPerson,
        total: duration.one,
      });
    }
  });

  it("sums the same health and addon per-person estimates for exactly 1, 2, and 10 visitors", () => {
    for (const duration of durationCases) {
      const addonPerPerson =
        VISITOR_ADDON_LOCAL_MONTHLY_RATE_QAR * duration.months;

      for (const [count, expectedHealthTotal] of [
        [1, duration.one],
        [2, duration.two],
        [10, duration.ten],
      ] as const) {
        expect(
          calculateVisitorMarketPrice(trip(duration.code, duration.days), count)
        ).toEqual({
          provenance: "market-estimate",
          months: duration.months,
          healthPerPerson: duration.perPerson,
          healthTotal: expectedHealthTotal,
          addonPerPerson,
          addonTotal: addonPerPerson * count,
          total: expectedHealthTotal,
        });
      }
    }
  });

  it("increases total when the addon is selected and decreases it when deselected", () => {
    const withoutAddon = calculateVisitorMarketPrice(trip("V365", 365), 10);
    const withAddon = calculateVisitorMarketPrice(trip("V365", 365), 10, true);

    expect(withoutAddon).toMatchObject({
      healthTotal: 6000,
      addonPerPerson: 300,
      addonTotal: 3000,
      total: 6000,
    });
    expect(withAddon).toMatchObject({
      healthTotal: 6000,
      addonPerPerson: 300,
      addonTotal: 3000,
      total: 9000,
    });
    expect(withAddon.total).toBe(
      (withoutAddon.total ?? 0) + (withAddon.addonTotal ?? 0)
    );
    expect(withoutAddon.total).toBe(
      (withAddon.total ?? 0) - (withAddon.addonTotal ?? 0)
    );
  });

  it("returns all month and monetary fields null for invalid data, including selected addon input", () => {
    const invalidTrips: Array<VisitorMarketTrip | null> = [
      null,
      trip("V999", 999),
      trip("V60", 30),
      trip("V30", 0),
      trip("V30", -30),
      trip("V30", 30.5),
      trip("V30", Number.NaN),
      trip("V30", Number.POSITIVE_INFINITY),
      trip("V30", Number.NEGATIVE_INFINITY),
    ];

    for (const addonSelected of [false, true]) {
      for (const invalidTrip of invalidTrips)
        expect(
          calculateVisitorMarketPrice(invalidTrip, 1, addonSelected)
        ).toEqual(emptyPrice);

      for (const invalidCount of [
        0,
        -1,
        11,
        1.5,
        Number.NaN,
        Number.POSITIVE_INFINITY,
      ])
        expect(
          calculateVisitorMarketPrice(
            trip("V30", 30),
            invalidCount,
            addonSelected
          )
        ).toEqual(emptyPrice);
    }
  });

  it("keeps the V365 edge at twelve months, not thirteen, and requires exactly 365 days", () => {
    expect(calculateVisitorMarketPrice(trip("V365", 365), 1)).toMatchObject({
      provenance: "market-estimate",
      months: 12,
      healthPerPerson: 600,
      healthTotal: 600,
      addonPerPerson: 300,
      addonTotal: 300,
      total: 600,
    });
    expect(calculateVisitorMarketPrice(trip("V365", 364), 1)).toEqual(
      emptyPrice
    );
    expect(calculateVisitorMarketPrice(trip("V365", 366), 1)).toEqual(
      emptyPrice
    );
  });

  it("formats only whole positive amounts without embedding a currency label", () => {
    for (const [value, expected] of [
      [1, "1"],
      [50, "50"],
      [600, "600"],
      [6000, "6000"],
    ] as const)
      expect(formatVisitorMarketAmount(value)).toBe(expected);

    for (const invalidValue of [
      null,
      0,
      -1,
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ])
      expect(formatVisitorMarketAmount(invalidValue)).toBe("—");
  });
});
