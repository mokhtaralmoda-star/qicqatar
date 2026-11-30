import { describe, expect, it } from "vitest";
import {
  capturedDisplayVariant,
  type OriginalFlowCapture,
} from "./original-flow-pages";

const base: OriginalFlowCapture = {
  productId: "car",
  locale: "ar",
  route: "car-insurance/flow/insured-info",
  entryRoute: "car-insurance/flow",
  title: "أدخل البيانات",
  htmlKey: "car/observed-ar-insured-company.html",
  styleHref: "/qic-pages/car-observed-insured-company-ar.css",
  sourceUrl: "https://qic.online/ar/car-insurance/flow/insured-info",
  blocker: "Observed local preview",
  entry: false,
  provenance: "observed",
  variantKey: "company",
  variantLabel: "شركة — مرصود",
  previousRoute: "car-insurance/flow/plate-number",
  nextRoute: "car-insurance/flow/policy-date",
  variants: [
    {
      key: "personal",
      label: "فرد — قالب عام",
      htmlKey: "car/recovered-ar-insured-info.html",
      styleHref: "/qic-pages/recovered-car-ar-insured-info.css",
      provenance: "public-template",
      blocker: "Public template only",
      missingRuntime: ["Customer lookup and identity unavailable"],
    },
  ],
};

describe("explicit source-screen display variants", () => {
  it("uses only a registered variant and never changes source route/locale/product", () => {
    const variant = capturedDisplayVariant(base, "personal");
    expect(variant.htmlKey).toBe("car/recovered-ar-insured-info.html");
    expect(variant.provenance).toBe("public-template");
    expect(variant.variantKey).toBe("personal");
    expect(variant.variantLabel).toBe("فرد — قالب عام");
    expect(variant.route).toBe(base.route);
    expect(variant.locale).toBe(base.locale);
    expect(variant.productId).toBe(base.productId);
    expect(variant.previousRoute).toBe(base.previousRoute);
    expect(variant.nextRoute).toBe(base.nextRoute);
    expect(variant.missingRuntime).toEqual([
      "Customer lookup and identity unavailable",
    ]);
    expect(base.htmlKey).toBe("car/observed-ar-insured-company.html");
  });
  it("falls back to the observed default for unknown or absent display keys", () => {
    expect(capturedDisplayVariant(base, null)).toBe(base);
    expect(capturedDisplayVariant(base, "company")).toBe(base);
    expect(capturedDisplayVariant(base, "https://example.com")).toBe(base);
    expect(capturedDisplayVariant(base, "../../unknown")).toBe(base);
  });
});
