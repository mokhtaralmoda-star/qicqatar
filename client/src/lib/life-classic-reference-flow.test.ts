import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  chooseLifeClassicReferenceLimit,
  chooseLifeClassicReferencePlan,
  isLifeClassicFlowLimitsRoute,
  lifeClassicLimitsPreviewPath,
  lifeClassicReferenceSelection,
  type LifeClassicReferenceLimit,
  type LifeClassicReferencePlan,
} from "./life-classic-reference-flow";

beforeEach(() => {
  chooseLifeClassicReferencePlan("plus");
  chooseLifeClassicReferenceLimit("plus");
});

describe("Classic reference choices only", () => {
  it.each(["ar", "en"] as const)(
    "uses the registered %s limits route without query or identity",
    locale => {
      expect(lifeClassicLimitsPreviewPath(locale)).toBe(
        `/${locale}/life-classic/flow/limits`
      );
    }
  );
  it.each([
    "life-classic/flow/limits",
    "/ar/life-classic/flow/limits/",
    "/en/life-classic/flow/limits?reference=1",
  ])("owns only the limits step %s", route => {
    expect(isLifeClassicFlowLimitsRoute(route)).toBe(true);
  });
  it.each([
    "life-classic",
    "/ar/life-classic/flow/plans",
    "life-classic/flow/insured-info",
    "life-classic/flow/limits-extra",
  ])("does not own unrelated step %s", route => {
    expect(isLifeClassicFlowLimitsRoute(route)).toBe(false);
  });
  it("preserves the public limit when reselecting the same plan, and resets to recommended when changing plan", () => {
    chooseLifeClassicReferenceLimit("ideal");
    chooseLifeClassicReferencePlan("plus");
    expect(lifeClassicReferenceSelection()).toEqual({
      plan: "plus",
      limit: "ideal",
    });
    chooseLifeClassicReferencePlan("classic");
    expect(lifeClassicReferenceSelection()).toEqual({
      plan: "classic",
      limit: "plus",
    });
    chooseLifeClassicReferenceLimit("full");
    expect(lifeClassicReferenceSelection()).toEqual({
      plan: "classic",
      limit: "full",
    });
  });
  it("returns detached snapshots and rejects invalid choices", () => {
    const snapshot = lifeClassicReferenceSelection();
    chooseLifeClassicReferenceLimit("basic");
    expect(snapshot).toEqual({ plan: "plus", limit: "plus" });
    chooseLifeClassicReferencePlan("unknown" as LifeClassicReferencePlan);
    chooseLifeClassicReferenceLimit("unknown" as LifeClassicReferenceLimit);
    expect(lifeClassicReferenceSelection()).toEqual({
      plan: "plus",
      limit: "basic",
    });
  });
  it("contains no fields, durable storage or service callers", () => {
    const source = readFileSync(
      new URL("./life-classic-reference-flow.ts", import.meta.url),
      "utf8"
    );
    expect(source).not.toMatch(
      /\b(fetch|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|phone|dateOfBirth|age|leadId|quoteId)\b/
    );
  });
});
