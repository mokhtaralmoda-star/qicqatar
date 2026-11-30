import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { filterLifeClassicWorkText } from "./life-classic-work-info-controls";
import { isLifeClassicWorkInfoRoute } from "./life-classic-reference-flow";

const controller = readFileSync(
  new URL("./life-classic-work-info-controls.ts", import.meta.url),
  "utf8"
);

describe("Classic local WorkInfo controls", () => {
  it.each([
    "life-classic/flow/work-info",
    "/ar/life-classic/flow/work-info",
    "/en/life-classic/flow/work-info?reference=1",
  ])("recognizes only the registered WorkInfo route %s", route => {
    expect(isLifeClassicWorkInfoRoute(route)).toBe(true);
  });

  it.each([
    "life-classic",
    "life-classic/flow/plans",
    "life-classic/flow/personal-details",
    "life-classic/flow/kyc-info",
  ])("does not take ownership of %s", route => {
    expect(isLifeClassicWorkInfoRoute(route)).toBe(false);
  });

  it("keeps source field rules and conditional description local", () => {
    expect(controller).toContain("employer: 50");
    expect(controller).toContain("workAddress: 190");
    expect(controller).toContain("sourceOfFundsDescription: 50");
    expect(controller).toContain('sourceCode() === "06"');
    expect(controller).toContain('field.value = ""');
    expect(controller).toContain('valueFor("workAddress").length < 3');
    expect(controller).toContain(
      'context.locale === "ar" ? "املأ الحقل" : "Fill in the field"'
    );
    expect(filterLifeClassicWorkText("مكتب/42. A-\\", 50)).toBe("مكتب42. A-\\");
    expect(filterLifeClassicWorkText("abcdefghijklmnopqrstuvwxyz", 5)).toBe(
      "abcde"
    );
  });

  it("validates Continue and opens KYC without transferring or storing the WorkInfo", () => {
    expect(controller).toContain("continueLocally");
    expect(controller).toContain("if (!validate()) return;");
    expect(controller).toContain(
      "context.navigate(lifeClassicKycInfoPreviewPath(context.locale))"
    );
    expect(controller).not.toContain("next identity-verification screen");
    expect(controller).not.toMatch(
      /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|saveLead|FormData)\b/
    );
    expect(controller).not.toContain("lifeClassicWorkInfoPreviewPath");
  });

  it("owns privacy attributes, accessible option lists, repeated summaries, and cleanup", () => {
    expect(controller).toContain('"data-hj-suppress"');
    expect(controller).toContain('"data-private"');
    expect(controller).toContain('list.className = "ds-base-dropdown__inner"');
    expect(controller).toContain('setAttribute("role", "listbox")');
    expect(controller).toContain('setAttribute("role", "option")');
    expect(controller).toContain("[data-local-work-summary-total]");
    expect(controller).toContain(
      'root.ownerDocument.addEventListener("click", documentClick, true)'
    );
    expect(controller).toContain("localLists.forEach(list => list.remove())");
    expect(controller).toContain("installed.get(root)?.()");
    expect(controller).toContain("installed.delete(root)");
  });

  it("keeps the independent Plus summary unrelated to prior plan or limit selections", () => {
    expect(controller).toContain('ar: "خطة بلس", en: "Plus plan"');
    expect(controller).toContain("independentSummaryPlan[context.locale]");
    expect(controller).not.toContain("lifeClassicReferenceSelection");
    expect(controller).not.toContain("Classic plan");
    expect(controller).not.toContain("Basic plan");
    expect(controller).not.toContain("Ideal plan");
    expect(controller).not.toContain("Full plan");
  });

  it("uses native button activation once instead of selecting on keydown and reopening on click", () => {
    expect(controller).toContain("Native buttons own Enter/Space activation");
    expect(controller).not.toMatch(/event\.key === "Enter"|event\.key === " "/);
    expect(controller).toContain('["ArrowDown", "ArrowUp", "Home", "End"]');
    expect(controller).toContain('event.key === "Escape"');
  });

  it("restores maxlength by attribute, never replays the native missing-value sentinel -1", () => {
    expect(controller).toContain('rememberAttribute(field, "maxlength")');
    expect(controller).not.toMatch(/field\.maxLength\s*=\s*maxLength/);
    expect(controller).not.toMatch(/maxLength:\s*typeof field\.maxLength/);
  });
});
