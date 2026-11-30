import { describe, expect, it } from "vitest";
import {
  formatVisitorHolderPhone,
  formatVisitorHolderPhoneEdit,
  getVisitorHolderPhoneMask,
  getVisitorHolderPhonePlaceholder,
  getVisitorHolderPhonePrefix,
  isCompleteVisitorHolderPhone,
  isVisitorHolderPhoneMaskComplete,
  normalizeVisitorHolderPhoneDigits,
  retainVisitorHolderPhonePrefix,
  visitorHolderPhoneMasks,
} from "./visitor-holder-phone";

describe("Visitors holder source phone masks", () => {
  it("keeps every source _r row, including UNKNOWN", () => {
    const entries = Object.values(visitorHolderPhoneMasks);
    expect(entries).toHaveLength(243);
    expect(entries[0]).toMatchObject({
      iso: "UNKNOWN",
      mask: "+#### #### ####",
      placeholder: "+0000 0000 0000",
    });
    expect(getVisitorHolderPhoneMask("qa")).toMatchObject({
      iso: "QA",
      mask: "+974 #### ####",
      placeholder: "+974 0000 0000",
      callingCode: "+974",
      prefix: "+974 ",
      nationalDigitCount: 8,
    });
    expect(getVisitorHolderPhoneMask("not-an-iso").iso).toBe("UNKNOWN");
  });

  it("returns the exact source placeholders and grouped prefix", () => {
    expect(getVisitorHolderPhonePlaceholder("QA")).toBe("+974 0000 0000");
    expect(getVisitorHolderPhonePlaceholder("AR")).toBe("+54 0 00 0000 0000");
    expect(getVisitorHolderPhonePlaceholder("AS")).toBe("+1684 000 0000");
    expect(getVisitorHolderPhonePrefix("QA")).toBe("+974 ");
    expect(retainVisitorHolderPhonePrefix("+974 3123 4567", "QA")).toBe(
      "+974 "
    );
  });

  it("formats national and including-prefix input with source grouping", () => {
    expect(formatVisitorHolderPhone("31234567", "QA")).toBe("+974 3123 4567");
    expect(formatVisitorHolderPhone("+974 3123 4567", "QA")).toBe(
      "+974 3123 4567"
    );
    expect(formatVisitorHolderPhone("00974 3123 4567", "QA")).toBe(
      "+974 3123 4567"
    );
    expect(formatVisitorHolderPhone("97431234567", "QA")).toBe(
      "+974 3123 4567"
    );
    expect(formatVisitorHolderPhone("", "QA")).toBe("+974 ");
    expect(formatVisitorHolderPhone("+54 1 23 4567 8901", "AR")).toBe(
      "+54 1 23 4567 8901"
    );
    expect(formatVisitorHolderPhone("123456789", "AF")).toBe("+93 12 345 6789");
    expect(formatVisitorHolderPhone("123456789012345", "US")).toBe(
      "+1 123 456 7890"
    );
    expect(normalizeVisitorHolderPhoneDigits("١٢٣٤٥٦٧٨")).toBe("12345678");
  });

  it("does not duplicate the prefix when retaining a source blank model", () => {
    const blank = formatVisitorHolderPhone("", "QA");
    expect(blank).toBe("+974 ");
    expect(formatVisitorHolderPhone(blank, "QA")).toBe("+974 ");
    expect(formatVisitorHolderPhone("+974", "QA")).toBe("+974 ");
  });

  it("matches PhoneInputQC length completion without international validation", () => {
    expect(isVisitorHolderPhoneMaskComplete("+974 3123 4567", "QA")).toBe(true);
    expect(isVisitorHolderPhoneMaskComplete("97431234567", "QA")).toBe(false);
    expect(isCompleteVisitorHolderPhone("31234567", "QA")).toBe(true);
    expect(isCompleteVisitorHolderPhone("+974 3123 456", "QA")).toBe(false);
    expect(isCompleteVisitorHolderPhone("+93 12 345 6789", "AF")).toBe(true);
    expect(isCompleteVisitorHolderPhone("+93 12 345 678", "AF")).toBe(false);
    // Completion is a source mask length check, not a fabricated country
    // mobile-range or number-validity rule.
    expect(isCompleteVisitorHolderPhone("+93 00 000 0000", "AF")).toBe(true);
  });
});

it("keeps phone caret at an edited middle slot instead of jumping to the end", () => {
  expect(formatVisitorHolderPhoneEdit("+974 5124567", "QA", 8)).toEqual({
    value: "+974 5124 567",
    start: 8,
    end: 8,
  });
  expect(formatVisitorHolderPhoneEdit("+974 5123 4567", "QA", 7, 9)).toEqual({
    value: "+974 5123 4567",
    start: 7,
    end: 9,
  });
  const paste = formatVisitorHolderPhoneEdit("31234567", "QA", 8);
  expect(paste.start).toBe(paste.value.length);
  const prefix = formatVisitorHolderPhoneEdit("+974 ", "QA", 0);
  expect(prefix.start).toBe(5);
});
