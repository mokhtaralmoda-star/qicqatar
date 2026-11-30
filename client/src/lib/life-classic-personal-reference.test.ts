import { describe, expect, it } from "vitest";
import {
  PERSONAL_DETAILS_REFERENCE_TOTAL,
  parsePersonalPolicyDate,
  personalPolicyDateLabel,
  personalPolicyEndDate,
  personalPolicyPeriodLabel,
  personalPolicyValidityLabel,
  qatarCalendarToday,
} from "./life-classic-personal-reference";
import { getLifeClassicCalendarCells } from "./life-classic-datepicker";
import {
  isLifeClassicPersonalDetailsRoute,
  lifeClassicPersonalDetailsPreviewPath,
  chooseLifeClassicReferenceLimit,
} from "./life-classic-reference-flow";

describe("Personal-details public reference", () => {
  it.each(["ar", "en"] as const)(
    "uses the registered %s route without personal query/state",
    locale => {
      const path = lifeClassicPersonalDetailsPreviewPath(locale);
      expect(path).toBe(`/${locale}/life-classic/flow/personal-details`);
      expect(isLifeClassicPersonalDetailsRoute(path)).toBe(true);
      expect(isLifeClassicPersonalDetailsRoute(path + "?preview=1")).toBe(true);
      expect(
        isLifeClassicPersonalDetailsRoute(`/${locale}/life-classic/flow/limits`)
      ).toBe(false);
      expect(path).not.toMatch(/[?#]/);
    }
  );
  it("keeps the independent 655.00 screenshot amount, not a formula of limits", () => {
    for (const limit of ["basic", "plus", "ideal", "full"] as const) {
      chooseLifeClassicReferenceLimit(limit);
      expect(PERSONAL_DETAILS_REFERENCE_TOTAL).toBe(655);
    }
    chooseLifeClassicReferenceLimit("plus");
  });
  it("uses the Qatar calendar day around UTC midnight", () => {
    const date = qatarCalendarToday(new Date("2026-11-20T21:19:00Z"));
    expect([date.getFullYear(), date.getMonth(), date.getDate()]).toEqual([
      2026, 10, 21,
    ]);
  });
  it.each(["ar", "en"] as const)(
    "matches the supplied annual period in %s",
    locale => {
      const start = new Date(2026, 10, 21);
      const end = personalPolicyEndDate(start);
      expect([end.getFullYear(), end.getMonth(), end.getDate()]).toEqual([
        2027, 10, 20,
      ]);
      const label = personalPolicyPeriodLabel(start, locale);
      expect(label).toContain(
        locale === "ar" ? "21 نوفمبر 2026" : "21 Nov 2026"
      );
      expect(label).toContain(
        locale === "ar" ? "20 نوفمبر 2027" : "20 Nov 2027"
      );
    }
  );
  it("uses the source 364-day period rather than a guessed anniversary around a leap year", () => {
    const end = personalPolicyEndDate(new Date(2023, 10, 21));
    expect([end.getFullYear(), end.getMonth(), end.getDate()]).toEqual([
      2024, 10, 19,
    ]);
  });
  it("parses localized labels and complete manual dates within the explicit bounds", () => {
    const min = new Date(2026, 10, 21);
    const max = new Date(2026, 11, 1);
    const allowed = new Date(2026, 10, 30);
    expect(
      parsePersonalPolicyDate(
        personalPolicyDateLabel(allowed, "ar"),
        "ar",
        min,
        max
      )
    ).toEqual(allowed);
    expect(
      parsePersonalPolicyDate(
        personalPolicyDateLabel(new Date(2026, 11, 2), "en"),
        "en",
        min,
        max
      )
    ).toBeNull();
    expect(parsePersonalPolicyDate("<script>", "en", min, max)).toBeNull();
    expect(parsePersonalPolicyDate("30/11/2026", "en", min, max)).toEqual(
      allowed
    );
    expect(parsePersonalPolicyDate("31/11/2026", "en", min, max)).toBeNull();
  });
  it("uses the source long-month validity footer and policy-relative future day semantics", () => {
    const today = new Date(2026, 10, 21);
    expect(personalPolicyValidityLabel(today, "en")).toBe(
      "Your policy will be valid until 20 November 2027"
    );
    expect(personalPolicyValidityLabel(today, "ar")).toBe(
      "سيكون التأمين صالح حتى 20 نوفمبر 2027"
    );
    const max = new Date(2027, 10, 20);
    const policyDay = getLifeClassicCalendarCells(
      today,
      today,
      max,
      today
    ).find(cell => cell.date.getDate() === 22 && cell.currentMonth)!;
    expect(policyDay).toMatchObject({
      allowed: true,
      past: false,
      future: true,
    });
    const defaultDay = getLifeClassicCalendarCells(today, today, max).find(
      cell => cell.date.getDate() === 22 && cell.currentMonth
    )!;
    expect(defaultDay.past).toBe(true);
  });
});
