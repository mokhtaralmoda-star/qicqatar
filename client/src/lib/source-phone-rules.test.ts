import { describe, expect, it } from "vitest";
import {
  formatProductPhone,
  isCompleteProductPhone,
  sourcePhoneError,
} from "./source-phone-rules";

describe("published product phone constraints", () => {
  it("enforces the published 3/5/6/7 Qatar mobile prefixes only where confirmed", () => {
    for (const id of [
      "car",
      "visitors",
      "life-health",
      "home",
      "boat",
      "education",
      "gadget",
      "bills",
    ]) {
      expect(isCompleteProductPhone(id, "+974 3000 0000")).toBe(true);
      expect(isCompleteProductPhone(id, "+974 1000 0000")).toBe(false);
      expect(isCompleteProductPhone(id, "3000")).toBe(false);
    }
  });
  it("keeps golf's actual eight-character subscriber field without a duplicate prefix", () => {
    expect(formatProductPhone("golf", "١٢٣٤٥٦٧٨")).toBe("12345678");
    expect(isCompleteProductPhone("golf", "12345678")).toBe(true);
    expect(formatProductPhone("home", "30000000")).toBe("+974 3000 0000");
  });
  it("does not fabricate a stricter first-digit validator for unexposed rules", () => {
    expect(isCompleteProductPhone("business", "12345678")).toBe(true);
    expect(isCompleteProductPhone("retirement", "12345678")).toBe(true);
    expect(sourcePhoneError("school", "ar", "")).toBe("Invalid format");
    expect(sourcePhoneError("gadget", "ar", "")).toBe("يجب أن يتكون من 11 رقم");
  });
});
