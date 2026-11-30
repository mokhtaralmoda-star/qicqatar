import { describe, expect, it } from "vitest";
import {
  calculateSchoolQuote,
  SCHOOL_RATE_TABLE,
  parseSchoolStartDate,
  schoolPolicyEndDate,
  schoolQuoteContextFromQuery,
} from "./school-quote-controls";

describe("original public school calculator", () => {
  // Observed through native first-party controls at school.qic.online/en/about,
  // 2026-11-18; anonymous estimates, not binding insurance quotes.
  it.each([
    ["kindergarten", 30_000, "A", 0.29, 87],
    ["kindergarten", 45_000, "B", 0.52, 234],
    ["kindergarten", 60_000, "C", 0.78, 468],
    ["kindergarten", 75_000, "C", 0.78, 585],
    ["school", 30_000, "A", 1.0, 300],
    ["school", 45_000, "B", 1.0, 450],
    ["school", 60_000, "C", 1.11, 666],
    ["school", 75_000, "C", 1.11, 833],
    ["university", 30_000, "A", 0.36, 108],
    ["university", 45_000, "B", 0.64, 288],
    ["university", 60_000, "C", 0.96, 576],
    ["university", 75_000, "C", 0.96, 720],
  ] as const)(
    "matches original %s tuition %s",
    (level, annualFee, plan, rate, price) => {
      expect(calculateSchoolQuote(level, annualFee)).toEqual({
        level,
        annualFee,
        plan,
        rate,
        price,
        supported: true,
      });
    }
  );

  it.each([
    [1, "A"],
    [29_999, "A"],
    [30_000, "A"],
    [30_001, "B"],
    [49_999, "B"],
    [50_000, "B"],
    [50_001, "C"],
    [75_000, "C"],
  ] as const)("uses the published boundary for tuition %s", (fee, plan) => {
    expect(calculateSchoolQuote("kindergarten", fee).plan).toBe(plan);
  });

  it.each([0, -1, 75_001, Infinity, NaN])("rejects unsupported fee %s", fee => {
    expect(calculateSchoolQuote("school", fee)).toMatchObject({
      supported: false,
      plan: null,
      rate: null,
      price: null,
    });
  });

  it("retains all nine source rates", () => {
    expect(SCHOOL_RATE_TABLE).toEqual({
      kindergarten: { A: 0.29, B: 0.52, C: 0.78 },
      school: { A: 1, B: 1, C: 1.11 },
      university: { A: 0.36, B: 0.64, C: 0.96 },
    });
  });

  it("uses the captured policy period and rejects invalid or out-of-range dates", () => {
    expect(parseSchoolStartDate("18/11/2026", "2026-11-18")).toBe("2026-11-18");
    expect(schoolPolicyEndDate("2026-11-18")).toBe("17 Nov 2027");
    for (const value of [
      "17/11/2026",
      "31/02/2027",
      "18/11/26",
      "01/01/2031",
      "",
    ]) {
      expect(parseSchoolStartDate(value, "2026-11-18")).toBeNull();
    }
  });
});

describe("school continuation context", () => {
  it("restores the source-selected level, tuition and date rather than the captured default", () => {
    const query = new URLSearchParams({
      typeOfSchooling: "01",
      sumInsured: "30000",
      policyFromDate: "2026-12-02T00:00:00.000Z",
      instituteName: "Example school",
    }).toString();
    expect(schoolQuoteContextFromQuery(query)).toEqual({
      level: "kindergarten",
      annualFee: 30000,
      iso: "2026-12-02",
      instituteName: "Example school",
    });
  });
  it.each([
    "typeOfSchooling=99&sumInsured=30000&policyFromDate=2026-12-02",
    "typeOfSchooling=01&sumInsured=75001&policyFromDate=2026-12-02",
    "typeOfSchooling=01&sumInsured=30000&policyFromDate=2026-02-30",
    "typeOfSchooling=01&sumInsured=30000&policyFromDate=invalid",
  ])("does not invent a quote from invalid context %s", query => {
    expect(schoolQuoteContextFromQuery(query)).toBeNull();
  });
});
