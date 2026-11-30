import { describe, expect, it } from "vitest";
import {
  LIFE_CLASSIC_BRANCH_AGE,
  isLifeClassicControlsRoute,
  isLifeHealthRecoveredPlansRoute,
  isLifeHealthQatarPhone,
  lifeClassicAgeAt,
  lifeClassicPreviewBranch,
} from "./life-health";

describe("life-health public source rules", () => {
  it("installs the real Classic gate on canonical and locale entry routes", () => {
    for (const route of [
      "life-classic",
      "life-classic?example=1",
      "/ar/life-health-protection/flow",
      "/en/life-health-protection/flow",
    ])
      expect(isLifeClassicControlsRoute(route)).toBe(true);
    expect(isLifeClassicControlsRoute("life-health-protection")).toBe(false);
  });

  it("recognizes only the local recovered comparison step", () => {
    expect(isLifeHealthRecoveredPlansRoute("life-classic/coverage")).toBe(true);
    expect(
      isLifeHealthRecoveredPlansRoute("/ar/life-classic/coverage?source=public")
    ).toBe(true);
    expect(isLifeHealthRecoveredPlansRoute("life-classic")).toBe(false);
    expect(isLifeHealthRecoveredPlansRoute("life-health-protection")).toBe(
      false
    );
  });
  it.each([
    ["97431234567", true],
    ["+974 5123 4567", true],
    ["97461234567", true],
    ["97471234567", true],
    ["97441234567", false],
    ["9743123456", false],
    ["31234567", false],
    ["", false],
  ] as const)(
    "applies the published Qatar phone rule to %s",
    (value, valid) => {
      expect(isLifeHealthQatarPhone(value)).toBe(valid);
    }
  );

  it("uses the static public age branch at 64", () => {
    const asOf = new Date("2026-11-18T00:00:00Z");
    expect(LIFE_CLASSIC_BRANCH_AGE).toBe(64);
    expect(lifeClassicAgeAt("18/11/1962", asOf)).toBe(64);
    expect(lifeClassicPreviewBranch("18/11/1962", asOf)).toBe("plans");
    expect(lifeClassicAgeAt("19/11/1961", asOf)).toBe(64);
    expect(lifeClassicPreviewBranch("19/11/1961", asOf)).toBe("plans");
    expect(lifeClassicAgeAt("18/11/1961", asOf)).toBe(65);
    expect(lifeClassicPreviewBranch("18/11/1961", asOf)).toBe("plus");
  });

  it.each(["", "18/11/26", "31/02/1980", "01/13/1980", "not-a-date"])(
    "does not invent an age branch for invalid DOB %s",
    value => {
      expect(
        lifeClassicAgeAt(value, new Date("2026-11-18T00:00:00Z"))
      ).toBeNull();
      expect(
        lifeClassicPreviewBranch(value, new Date("2026-11-18T00:00:00Z"))
      ).toBeNull();
    }
  );
});
