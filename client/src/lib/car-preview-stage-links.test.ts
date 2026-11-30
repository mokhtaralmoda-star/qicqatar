import { describe, expect, it } from "vitest";
import { carPreviewStageLinks } from "./car-preview-stage-links";
import { captureForPath } from "./original-flow-pages";

describe("local car source-screen index", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`links only registered ${locale} car screens in source order`, () => {
      const items = carPreviewStageLinks(locale);
      expect(items.length).toBeGreaterThanOrEqual(8);
      expect(items.map(item => item.stage)).toEqual([
        "phone",
        "chassis-number",
        "more-details",
        "plans",
        "select-insurance-plan",
        "plate-number",
        "insured-info",
        "policy-date",
        "quote",
      ]);
      for (const item of items) {
        const capture = captureForPath(item.path);
        expect(capture?.productId).toBe("car");
        expect(capture?.locale).toBe(locale);
        expect(item.path).toMatch(
          new RegExp(`^/${locale}/car-insurance/flow/`)
        );
        expect(item.path).not.toMatch(
          /https?:|payment|success|callback|checkout/i
        );
      }
    });
  }
});
