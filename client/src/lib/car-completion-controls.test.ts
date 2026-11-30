import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  isCarCompletionPlateNumberRoute,
  isValidCarPlate,
  normalizeCarPlate,
} from "./car-completion-controls";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "./original-flow-pages";

describe("observed car plate-number controls", () => {
  it("keeps the source case-insensitive mask without changing letter case and caps at eight", () => {
    expect(normalizeCarPlate(" ab-12c_3456 ")).toBe("ab12c345");
    expect(normalizeCarPlate("12345678ZZ")).toBe("12345678");
    expect(isValidCarPlate("A12b3456")).toBe(true);
    expect(isValidCarPlate("")).toBe(false);
    expect(isValidCarPlate("A12345678")).toBe(false);
  });

  it("recognizes only the plate-number flow route", () => {
    expect(
      isCarCompletionPlateNumberRoute("/ar/car-insurance/flow/plate-number")
    ).toBe(true);
    expect(
      isCarCompletionPlateNumberRoute("/en/car-insurance/flow/plate-number?x=1")
    ).toBe(true);
    expect(
      isCarCompletionPlateNumberRoute("/en/car-insurance/flow/plate-qid")
    ).toBe(false);
  });

  for (const locale of ["ar", "en"] as const) {
    it(`registers the observed ${locale} plate screen with its source order and local links`, () => {
      const path = `/${locale}/car-insurance/flow/plate-number`;
      const capture = captureForPath(path)!;
      expect(capture.provenance).toBe("observed");
      expect(capture.htmlKey).toBe(`car/observed-${locale}-plate-number.html`);
      expect(previousCapturedPath(capture, "car-insurance")).toBe(
        `/${locale}/car-insurance/flow/select-insurance-plan`
      );
      expect(nextCapturedPath(capture)).toBe(
        `/${locale}/car-insurance/flow/insured-info`
      );
      const html = readFileSync(
        new URL(`./original-flows/${capture.htmlKey}`, import.meta.url),
        "utf8"
      );
      expect(html).toContain('data-source-provenance="observed"');
      expect(html).toContain('data-source-component="PlateNumberInput"');
      expect(html).toContain('data-test="plate-number"');
      expect(html).toContain('maxlength="8"');
      expect(html).toContain('data-local-action="plate-number-lookup"');
      expect(html).toContain(`href="/${locale}/car-insurance"`);
      expect(html).not.toMatch(/<script\b|<form\b|<iframe\b|\son\w+=/i);
      expect(html).not.toMatch(/<input\b[^>]*\bvalue="[^"]+"/i);
      expect(html).not.toMatch(/href="https?:\/\/qic\.online/);
      expect(capture.missingRuntime?.join(" ")).toContain("getPlateTypes");
    });
  }
});
