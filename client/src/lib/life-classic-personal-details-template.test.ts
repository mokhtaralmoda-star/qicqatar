import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captureForPath } from "./original-flow-pages";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const controller = read("./life-classic-personal-details-controls.ts");

describe("Source-backed personal-details screen", () => {
  it.each(["ar", "en"] as const)(
    "registers and renders the %s policyholder screen, not a generic application form",
    locale => {
      const capture = captureForPath(
        `/${locale}/life-classic/flow/personal-details`
      )!;
      const html = read(`./original-flows/${capture.htmlKey}`);
      expect(html).toContain(
        'data-product-id="life-classic-flow-personal-details"'
      );
      expect(html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      for (const hook of [
        "data-local-personal-back",
        "data-local-personal-date",
        "data-local-summary-plan",
        "data-local-summary-dates",
        "data-local-summary-total",
        "data-local-personal-continue",
      ])
        expect(html).toContain(hook);
      for (const field of ["fullName", "email"])
        expect(html).toContain(`data-local-personal-field="${field}"`);
      for (const kind of ["maritalStatus", "nationality"])
        expect(html).toContain(`data-local-personal-select="${kind}"`);
      expect(html.match(/data-local-personal-upload-slot=/g)).toHaveLength(2);
      expect(html.match(/type="file"/g)).toHaveLength(2);
      for (const side of ["front", "back"]) {
        expect(html).toContain(`data-local-personal-upload-input="${side}"`);
        expect(html).toContain(`data-local-personal-upload-remove="${side}"`);
        expect(html).toContain(`data-local-personal-upload-error="${side}"`);
      }
      expect(html).not.toMatch(
        /<script|<iframe|<form\b|\bon[a-z]+\s*=|(?:src|href|action)="https?:\/\//i
      );
      expect(html).toContain(
        locale === "ar" ? "أدخل بياناتك الشخصية" : "personal"
      );
    }
  );
  it("allows only explicit ordinary controls and clears them on departure", () => {
    expect(controller).toContain('["fullName", "email"]');
    expect(controller).toMatch(
      /fields\.forEach\(field => \(?field\.value = ""\)?\)/
    );
    expect(controller).toContain(
      'root.removeEventListener("submit", submit, true)'
    );
    expect(controller).toContain("installLifeClassicPersonalFilePicker");
    expect(controller).toContain("cleanupFilePicker()");
    expect(controller).not.toMatch(
      /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|FileReader|FormData)\b/
    );
  });
  it("keeps limits Continue navigation local and personal Continue non-transactional", () => {
    const limits = read("./life-classic-flow-limits-controls.ts");
    expect(limits).toContain(
      "context.navigate(lifeClassicPersonalDetailsPreviewPath(context.locale))"
    );
    expect(controller.match(/context\.navigate\(/g)).toHaveLength(2);
    expect(controller).toContain(
      "context.navigate(lifeClassicLimitsPreviewPath(context.locale))"
    );
    expect(controller).toContain(
      "context.navigate(lifeClassicWorkInfoPreviewPath(context.locale))"
    );
    expect(controller.match(/advanceToWorkInfo\(\);/g)).toHaveLength(2);
    expect(controller).not.toMatch(
      /saveLead|updateCustomer|uploadDocument|createPolicy|policyNumber/
    );
  });
  it("installs policy date bounds explicitly without changing DOB defaults", () => {
    const calendar = read("./life-classic-datepicker.ts");
    expect(calendar).toContain("options.bounds ?? lifeClassicBirthBounds()");
    expect(calendar).toContain("options.parse ?? parseLifeClassicBirth");
    expect(controller).toContain("data-source-date-max-days");
    expect(controller).toContain("bounds: { min, max }");
  });
});
