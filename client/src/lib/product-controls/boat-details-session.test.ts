import { beforeEach, describe, expect, it } from "vitest";
import {
  BOAT_DETAIL_STEPS,
  boatDetailNext,
  boatDetailPath,
  boatDetailPrevious,
  boatDetailStep,
} from "./boat-details-routes";
import {
  clearBoatDetails,
  readBoatDetails,
  rememberBoatDetails,
  syncBoatDetailsRoute,
} from "./boat-details-session";

describe("boat sent-order native flow and narrow local RAM", () => {
  beforeEach(clearBoatDetails);
  it("preserves the exact sent order with no inserted length or comprehensive branch", () => {
    expect(BOAT_DETAIL_STEPS).toEqual([
      "boat-name",
      "boat-registration",
      "boat-chassis",
      "boat-port",
      "boat-engine",
      "boat-capacity",
      "boat-number-engines",
      "user-startdate",
      "user-name",
      "user-id",
      "user-email",
      "plan-select",
      "plan-tpl-commercialtype",
      "tpl-quote",
    ]);
    for (const locale of ["ar", "en"] as const) {
      expect(boatDetailPrevious(locale, "boat-name")).toBe(
        `/${locale}/boat-yacht-insurance/boat-speed`
      );
      BOAT_DETAIL_STEPS.forEach((step, index) => {
        expect(boatDetailStep(boatDetailPath(locale, step))).toBe(step);
        expect(boatDetailNext(locale, step)).toBe(
          index === BOAT_DETAIL_STEPS.length - 1
            ? null
            : boatDetailPath(locale, BOAT_DETAIL_STEPS[index + 1]!)
        );
      });
      expect(
        boatDetailStep(`/${locale}/boat-yacht-insurance/boat-length`)
      ).toBeNull();
      expect(
        boatDetailStep(`/${locale}/boat-yacht-insurance/plan-usage`)
      ).toBeNull();
    }
  });
  it("copies only the narrow display/value allowlist, never help phone or provider result", () => {
    rememberBoatDetails("ar", {
      name: "LOCAL TEST",
      speed: "0",
      promo: "LOCAL CODE",
      consent: "DO NOT RETAIN",
      phone: "DO NOT RETAIN",
      token: "DO NOT RETAIN",
      quoteno: "DO NOT RETAIN",
    });
    expect(readBoatDetails("ar")).toEqual({
      name: "LOCAL TEST",
      speed: "0",
      promo: "LOCAL CODE",
    });
    expect(Object.isFrozen(readBoatDetails("ar"))).toBe(true);
    expect(readBoatDetails("en")).toEqual({});
  });
  it("retains typed values only across the same-language native chain", () => {
    rememberBoatDetails("en", { name: "LOCAL TEST" });
    for (const step of [
      "boat-material",
      "boat-type",
      "boat-speed",
      ...BOAT_DETAIL_STEPS,
    ]) {
      syncBoatDetailsRoute(`/en/boat-yacht-insurance/${step}`);
      expect(readBoatDetails("en").name).toBe("LOCAL TEST");
    }
  });
  it.each([
    "/ar/boat-yacht-insurance/boat-name",
    "/en/boat-yacht-insurance",
    "/en/boat-yacht-insurance/boat-marina",
    "/en/boat-yacht-insurance/boat-length",
    "/en/car-insurance/flow/phone",
    "/",
  ])("clears on locale, restart or exit %s", path => {
    rememberBoatDetails("en", {
      name: "LOCAL TEST",
      email: "local@example.invalid",
    });
    syncBoatDetailsRoute(path);
    expect(readBoatDetails("en")).toEqual({});
  });
});
