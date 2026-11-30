import { describe, expect, it } from "vitest";
import {
  GADGET_LOCAL_CALLBACK_ACTION,
  GADGET_ROUTE,
  GADGET_SOURCE_CALLBACK_ACTION,
  formatGadgetPhone,
  gadgetPhoneError,
  isGadgetRoute,
  isValidGadgetPhone,
} from "./gadget";

describe("saved gadget public-flow rules", () => {
  it("matches only the localized gadget landing route", () => {
    expect(isGadgetRoute(GADGET_ROUTE)).toBe(true);
    expect(isGadgetRoute("/ar/product/gadget-insurance")).toBe(true);
    expect(isGadgetRoute("/en/product/gadget-insurance?preview=1")).toBe(true);
    expect(isGadgetRoute("product/gadget-insurance/flow")).toBe(false);
    expect(isGadgetRoute("product/bill-protect")).toBe(false);
  });

  it("uses the published Qatar mask without persistence or a length cap", () => {
    expect(formatGadgetPhone("3000 0000")).toBe("+974 3000 0000");
    expect(formatGadgetPhone("+974 3567 0000")).toBe("+974 3567 0000");
    expect(formatGadgetPhone("٣٥٦٧ ٠٠٠٠")).toBe("+974 3567 0000");
  });

  it("accepts exactly eight local digits with the source-confirmed 3/5/6/7 prefix", () => {
    for (const prefix of ["3", "5", "6", "7"]) {
      expect(isValidGadgetPhone(`${prefix}0000000`)).toBe(true);
    }
    expect(isValidGadgetPhone("40000000")).toBe(false);
    expect(isValidGadgetPhone("3000000")).toBe(false);
    expect(isValidGadgetPhone("300000000")).toBe(false);
    expect(isValidGadgetPhone("+974 3000 0000")).toBe(true);
  });

  it("keeps the captured validation copy localized", () => {
    expect(gadgetPhoneError("ar", "")).toBe("يجب أن يتكون من 11 رقم");
    expect(gadgetPhoneError("en", "")).toBe("It has to consist of 11 digits");
  });

  it("keeps the source callback action distinct from the local adapter marker", () => {
    expect(GADGET_SOURCE_CALLBACK_ACTION).toBe("callback-preview");
    expect(GADGET_LOCAL_CALLBACK_ACTION).toBe("source-callback-preview");
  });
});
