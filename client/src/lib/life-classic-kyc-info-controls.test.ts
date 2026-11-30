import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  filterLifeClassicKycText,
  filterLifeClassicTinReason,
  validateLifeClassicKycInfo,
} from "./life-classic-kyc-info-controls";
import { isLifeClassicKycInfoRoute } from "./life-classic-reference-flow";

const controller = readFileSync(
  new URL("./life-classic-kyc-info-controls.ts", import.meta.url),
  "utf8"
);

describe("Classic local KYC controls", () => {
  it.each([
    "life-classic/flow/kyc-info",
    "/ar/life-classic/flow/kyc-info",
    "/en/life-classic/flow/kyc-info?reference=1",
  ])("recognizes only the registered KYC route %s", route => {
    expect(isLifeClassicKycInfoRoute(route)).toBe(true);
  });

  it.each([
    "life-classic",
    "life-classic/flow/plans",
    "life-classic/flow/work-info",
    "life-classic/flow/kyc-info/next",
  ])("does not take ownership of %s", route => {
    expect(isLifeClassicKycInfoRoute(route)).toBe(false);
  });

  it("accepts all four native answers including answer 0 and validates only active tax rows", () => {
    expect(
      validateLifeClassicKycInfo({
        answers: { "1": "0", "2": "1", "3": "0", "4": "1" },
        declaration: true,
        activeTaxRows: ["1", "2"],
        taxes: {
          "1": { country: "QA", tin: "123", noTin: false },
          "2": { country: "AE", tin: "", noTin: true, reason: "No TIN" },
        },
      })
    ).toEqual([]);

    expect(
      validateLifeClassicKycInfo({
        answers: { "1": "0", "2": "1", "3": "0", "4": "1" },
        declaration: true,
        activeTaxRows: ["1"],
        taxes: { "1": { country: "QA", tin: "123" }, "2": {} },
      })
    ).toEqual([]);
  });

  it("returns localized-field error keys for unanswered questions, declaration, and tax rules", () => {
    expect(
      validateLifeClassicKycInfo({
        answers: { "1": "0", "2": "2", "4": undefined },
        declaration: false,
        activeTaxRows: ["1"],
        taxes: { "1": { country: "", tin: "", noTin: false } },
      })
    ).toEqual([
      "question-2",
      "question-3",
      "question-4",
      "declaration",
      "country-1",
      "tin-1",
    ]);

    expect(
      validateLifeClassicKycInfo({
        answers: { "1": "0", "2": "0", "3": "0", "4": "0" },
        declaration: true,
        activeTaxRows: ["1"],
        taxes: { "1": { country: "QA", noTin: true, reason: "   " } },
      })
    ).toEqual(["reason-1"]);
  });

  it("keeps the source mask exact and does not invent a comment maximum", () => {
    expect(filterLifeClassicKycText("Ab9 مرحبا. - \\ /_@#\n")).toBe(
      "Ab9 مرحبا. - \\ \n"
    );
    expect(filterLifeClassicKycText("a".repeat(300))).toHaveLength(300);
    expect(filterLifeClassicTinReason("a".repeat(231))).toHaveLength(230);
    expect(filterLifeClassicTinReason("reason/!@# مرحبا")).toBe("reason مرحبا");
  });

  it("shows declaration errors in both viewports and resets source-local second-row visibility", () => {
    expect(controller).toContain("errorsFor(key).forEach");
    expect(controller).toContain("declaration.getClientRects().length > 0");
    expect(controller).toContain("if (!taxVisible) setSecondTaxVisible(false)");
    expect(controller).toContain("function setSecondTaxVisible");
  });

  it("owns the local DOM contract, native keyboard behavior, and reversible cleanup", () => {
    expect(controller).toContain(
      'main[data-product-id="life-classic-flow-kyc-info"]'
    );
    expect(controller).toContain("installed.get(root)?.()");
    expect(controller).toContain("installed.delete(root)");
    expect(controller).toContain(
      'root.ownerDocument.addEventListener("click", documentClick, true)'
    );
    expect(controller).toContain(
      'root.addEventListener("submit", submit, true)'
    );
    expect(controller).toContain("data-local-kyc-country-option");
    expect(controller).toContain("data-local-kyc-declaration");
    expect(controller).toContain("data-local-kyc-tin-reason-wrapper");
    expect(controller).toContain('setAttribute("data-private", "true")');
    expect(controller).toContain('setAttribute("data-hj-suppress", "")');
    expect(controller).toContain('tin.setAttribute("maxlength", "60")');
    expect(controller).toContain('reason.setAttribute("maxlength", "230")');
    expect(controller).toContain('event.key === "Escape"');
    expect(controller).toContain('["ArrowDown", "ArrowUp", "Home", "End"]');
    expect(controller).not.toMatch(/event\.key === "Enter"/);
    expect(controller).not.toMatch(/event\.key === " "/);
    expect(controller).toContain("answer.checked = false");
    expect(controller).toContain(
      'country.removeAttribute("data-selected-value")'
    );
    expect(controller).toContain('error.textContent = ""');
    expect(controller).not.toMatch(
      /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|FormData|saveLead)\b/
    );
    expect(controller).not.toContain("lifeClassicKycInfoPreviewPath");
  });
});
