import documentMap from "./qic-document-map.json";
import { describe, expect, it, vi } from "vitest";
import {
  captureForPath,
  captures,
  flowEntryPath,
  nextCapturedPath,
  previousCapturedPath,
} from "./original-flow-pages";
import {
  changeLocalePath,
  localHref,
  localProducts,
  productForPath,
  routeWithoutLocale,
} from "./local-pages";

vi.stubGlobal("window", {
  location: { origin: "https://example.manus.space" },
});

describe("local product routing", () => {
  it("preserves all circled destinations and the four observed life-health subpages", () => {
    const original = [
      "car",
      "visitors",
      "travel",
      "hotels",
      "life-health",
      "home",
      "accidents",
      "boat",
      "golf",
      "business",
      "school",
      "retirement",
      "education",
      "bills",
      "gadget",
    ];
    expect(localProducts.map(p => p.id)).toEqual(
      expect.arrayContaining(original)
    );
    for (const id of ["medical", "critical-illness", "income", "woman"])
      expect(localProducts.some(p => p.id === id)).toBe(true);
    expect(new Set(localProducts.map(product => product.route)).size).toBe(
      localProducts.length
    );
  });
  it("keeps mapped public PDFs local without accepting unknown document URLs", () => {
    const known = Object.keys(documentMap)[0];
    expect(localHref(known, "ar")).toBe(
      documentMap[known as keyof typeof documentMap]
    );
    expect(localHref(known + "#page=2", "en")).toBe(
      documentMap[known as keyof typeof documentMap] + "#page=2"
    );
    expect(localHref(new URL(known).pathname, "en")).toBe(
      documentMap[known as keyof typeof documentMap]
    );
    expect(
      localHref("https://qic.online/pdf/not-a-cached-document.pdf", "en")
    ).toBeNull();
  });
  it("keeps product and compatibility URLs local in both languages", () => {
    for (const locale of ["ar", "en"] as const) {
      for (const product of localProducts) {
        for (const suffix of [
          "",
          "/demo/1",
          "/demo/2",
          "/demo/3",
          "/demo/complete",
        ]) {
          const path = `/${locale}/${product.route}${suffix}`;
          expect(localHref(`https://qic.online${path}`, locale)).toBe(path);
          expect(productForPath(path)?.id).toBe(product.id);
        }
      }
    }
  });
  it("preserves the current nested page and step when switching language", () => {
    expect(
      changeLocalePath("/ar/travel-insurance/outbound/contacts", "en")
    ).toBe("/en/travel-insurance/outbound/contacts");
    expect(changeLocalePath("/ar/product/school-fees/demo/3", "en")).toBe(
      "/en/product/school-fees/demo/3"
    );
    expect(changeLocalePath("/en/travel/hotels", "ar")).toBe(
      "/ar/travel/hotels"
    );
    expect(changeLocalePath("/", "en")).toBe("/en");
    expect(routeWithoutLocale("/ar/car-insurance/")).toBe("car-insurance");
  });
  it("localizes renewal, claims, login explanation and contacts", () => {
    expect(localHref("https://school.qic.online/en", "ar")).toBe(
      "/ar/product/school-fees"
    );
    for (const path of [
      "/ar/insurance-renewal",
      "/en/claims/motor",
      "/ar/insurance-claim/travel",
      "/ar/account/login",
      "/en/contacts",
    ])
      expect(localHref(`https://qic.online${path}`, "ar")).toBe(path);
  });
  it("does not disguise external services or unsafe schemes as local", () => {
    for (const path of [
      "/en/car-insurance/demo/foo",
      "/en/car-insurance/demo/1/extra",
    ]) {
      expect(productForPath(path)).toBeUndefined();
      expect(localHref(`https://qic.online${path}`, "en")).toBeNull();
    }
    for (const path of [
      "/en/accounting",
      "/en/claims-old",
      "/en/contacts-old",
      "/en/insurance-renewal-old",
    ])
      expect(localHref(`https://qic.online${path}`, "en")).toBeNull();
    expect(
      localHref("https://other.example/en/car-insurance", "en")
    ).toBeNull();
    expect(localHref("mailto:info@qic.com.qa", "en")).toBeNull();
    expect(localHref("javascript:alert(1)", "en")).toBeNull();
    expect(localHref("ftp://qic.online/en/car-insurance", "en")).toBeNull();
    expect(localHref("https://qic.online/en/blog", "en")).toBeNull();
  });
  it("preserves quote and hotel query context on declared local links", () => {
    const school =
      "/en/school-fees/personal-details?typeOfSchooling=01&sumInsured=30000&policyFromDate=02%2F12%2F2026#summary";
    expect(localHref(`https://qic.online${school}`, "en")).toBe(school);
    const hotel = captures.find(
      c => c.productId === "hotels" && c.route.includes("XN7C5ZuzpO0l")
    )!;
    const path = `/${hotel.locale}/${hotel.route}?checkin_date=2026-12-02&checkout_date=2026-12-04&qty_adults=2`;
    expect(localHref(`https://qic.online${path}`, hotel.locale)).toBe(path);
  });
  it("recognizes only captured original flow routes and their real product", () => {
    expect(captures.length).toBeGreaterThan(0);
    for (const capture of captures) {
      const path = `/${capture.locale}/${capture.route}`;
      expect(captureForPath(path)?.htmlKey).toBe(capture.htmlKey);
      expect(productForPath(path)?.id).toBe(capture.productId);
      expect(localHref(`https://qic.online${path}`, capture.locale)).toBe(path);
      expect(capture.sourceUrl).toMatch(/^https:\/\//);
    }
    expect(captureForPath("/ar/car-insurance/flow/quote")?.provenance).toBe(
      "observed"
    );
    expect(productForPath("/ar/car-insurance/flow/quote")?.id).toBe("car");
    expect(captureForPath("/ar/car-insurance/flow/payment-result")).toBeNull();
    expect(
      productForPath("/ar/car-insurance/flow/payment-result")
    ).toBeUndefined();
    expect(flowEntryPath("retirement", "ar")).toBeNull();
  });
  it("accepts only source-defined navigation to a registered screen of the same product", () => {
    const capture = captureForPath("/ar/car-insurance/flow/phone")!;
    expect(nextCapturedPath(capture)).toBeNull();
    expect(
      nextCapturedPath({
        ...capture,
        nextRoute: "car-insurance/flow/chassis-number",
      })
    ).toBe("/ar/car-insurance/flow/chassis-number");
    for (const nextRoute of [
      "https://qic.online/ar/car-insurance/flow/quote",
      "car-insurance/flow/unknown",
      "school-fees/about",
      "../car-insurance/flow/chassis-number",
      "car-insurance/flow/chassis-number?phone=unwanted",
    ])
      expect(nextCapturedPath({ ...capture, nextRoute })).toBeNull();
    expect(
      previousCapturedPath(
        {
          ...capture,
          previousRoute: "car-insurance/flow/more-details",
        },
        "car-insurance"
      )
    ).toBe("/ar/car-insurance/flow/more-details");
    expect(
      previousCapturedPath(
        {
          ...capture,
          previousRoute: "https://example.com",
        },
        "car-insurance"
      )
    ).toBe("/ar/car-insurance");
  });
  it("backs out to an existing captured step or the local product, not an unobserved route", () => {
    expect(
      previousCapturedPath(
        captureForPath("/en/school-fees/personal-details")!,
        "product/school-fees"
      )
    ).toBe("/en/school-fees/about");
    const hotel = captures.find(
      c => c.productId === "hotels" && c.route.endsWith("XN7C5ZuzpO0l")
    )!;
    expect(previousCapturedPath(hotel, "travel/hotels")).toBe(
      `/${hotel.locale}/travel/hotels/qatar/doha`
    );
    expect(
      previousCapturedPath(
        captureForPath("/ar/car-insurance/flow/phone")!,
        "car-insurance"
      )
    ).toBe("/ar/car-insurance");
    expect(
      previousCapturedPath(
        captureForPath("/ar/car-insurance/flow/more-details")!,
        "car-insurance"
      )
    ).toBe("/ar/car-insurance/flow/chassis-number");
  });
});
