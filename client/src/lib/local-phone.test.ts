import { describe, expect, it } from "vitest";
import {
  formatQatarPhone,
  isCompleteQatarPhone,
  qatarPhoneDigits,
} from "./local-phone";

describe("client-only phone formatting", () => {
  it("accepts local and international formats", () => {
    expect(qatarPhoneDigits("1234 5678")).toBe("12345678");
    expect(qatarPhoneDigits("+974 1234 5678")).toBe("12345678");
    expect(qatarPhoneDigits("00974 1234 5678")).toBe("12345678");
    expect(formatQatarPhone("12345678")).toBe("+974 1234 5678");
  });
  it("normalizes Arabic and Persian digits", () => {
    expect(qatarPhoneDigits("١٢٣٤٥٦٧٨")).toBe("12345678");
    expect(qatarPhoneDigits("۱۲۳۴۵۶۷۸")).toBe("12345678");
  });
  it("supports partial typing and rejects incomplete values", () => {
    expect(formatQatarPhone("123")).toBe("+974 123");
    expect(qatarPhoneDigits("+974 123")).toBe("123");
    expect(formatQatarPhone("+974 1234 5")).toBe("+974 1234 5");
    expect(formatQatarPhone("")).toBe("");
    expect(isCompleteQatarPhone("1234567")).toBe(false);
    expect(isCompleteQatarPhone("12345678")).toBe(true);
  });
});
