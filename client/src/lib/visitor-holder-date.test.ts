import { describe, expect, it } from "vitest";
import {
  formatVisitorHolderDate,
  formatVisitorHolderDateBlur,
  formatVisitorHolderDateDisplay,
  formatVisitorHolderDateEdit,
  formatVisitorHolderDateForBlur,
  maskVisitorHolderDate,
  parseVisitorHolderDate,
  parseVisitorHolderDateDisplay,
  parseVisitorHolderManualDate,
  visitorHolderDefaultBirthDate,
} from "./visitor-holder-date";

const date = new Date(1991, 10, 21);

describe("source visitor-holder InputDateQC date helpers", () => {
  it("masks incremental digits and separators with eager slashes", () => {
    expect(maskVisitorHolderDate("")).toBe("");
    expect(maskVisitorHolderDate("2")).toBe("2");
    expect(maskVisitorHolderDate("21")).toBe("21/");
    expect(maskVisitorHolderDate("21/")).toBe("21/");
    expect(maskVisitorHolderDate("211")).toBe("21/1");
    expect(maskVisitorHolderDate("21/11")).toBe("21/11/");
    expect(maskVisitorHolderDate("21/11/199")).toBe("21/11/199");
    expect(maskVisitorHolderDate("٢١/١١/١٩٩١")).toBe("21/11/1991");
    expect(maskVisitorHolderDate("21/11/1991")).toBe("21/11/1991");
  });

  it("keeps the caret useful when eager slashes are inserted or deleted", () => {
    expect(formatVisitorHolderDateEdit("21111991", 3)).toEqual({
      value: "21/11/1991",
      start: 4,
      end: 4,
    });
    expect(formatVisitorHolderDateEdit("21111991", 2, 6)).toEqual({
      value: "21/11/1991",
      start: 2,
      end: 8,
    });
    expect(formatVisitorHolderDateEdit("21/11/199", 10)).toEqual({
      value: "21/11/199",
      start: 9,
      end: 9,
    });
    expect(formatVisitorHolderDateEdit("21/11/1991", 3, 6)).toEqual({
      value: "21/11/1991",
      start: 3,
      end: 6,
    });
  });

  it("parses only complete manual masks in the strict helper", () => {
    expect(parseVisitorHolderManualDate("21/11/1991")).toEqual(date);
    expect(parseVisitorHolderManualDate("٢١/١١/١٩٩١")).toEqual(date);
    expect(parseVisitorHolderManualDate("21/11/199")).toBeNull();
    expect(parseVisitorHolderManualDate("21/1/1991")).toBeNull();
    expect(parseVisitorHolderManualDate("31/02/2026")).toBeNull();
    expect(parseVisitorHolderManualDate("21.11.1991")).toBeNull();
  });

  it("formats the source English short and Arabic full month blur displays", () => {
    const english = "21 Nov 1991";
    const arabic = "\u200f21 نوفمبر 1991";
    expect(formatVisitorHolderDateDisplay(date, "en")).toBe(english);
    expect(formatVisitorHolderDateDisplay(date, "ar")).toBe(arabic);
    expect(formatVisitorHolderDateForBlur("21/11/1991", "en")).toBe(english);
    expect(formatVisitorHolderDateForBlur("21/11/1991", "ar")).toBe(arabic);
    expect(formatVisitorHolderDateBlur("21/11/1991", "en")).toBe(english);
    expect(formatVisitorHolderDateForBlur("21/11/199", "en")).toBe("");
  });

  it("parses source short-English and full-Arabic displays", () => {
    expect(parseVisitorHolderDateDisplay("21 Nov 1991", "en")).toEqual(date);
    expect(parseVisitorHolderDateDisplay("21 nov 1991", "en")).toEqual(date);
    expect(parseVisitorHolderDateDisplay("\u200f21 نوفمبر 1991", "ar")).toEqual(
      date
    );
    expect(parseVisitorHolderDateDisplay("21 November 1991", "en")).toBeNull();
    expect(parseVisitorHolderDateDisplay("21 نوف 1991", "ar")).toBeNull();
    expect(parseVisitorHolderDateDisplay("21 Nov 1991")).toEqual(date);
    expect(parseVisitorHolderDateDisplay("\u200f21 نوفمبر 1991")).toEqual(date);
  });

  it("keeps the existing numeric API, long-date fallback, and empty DOB cursor", () => {
    expect(parseVisitorHolderDate("21/11/1991")).toEqual(date);
    expect(parseVisitorHolderDate("21.11.1991")).toEqual(date);
    expect(parseVisitorHolderDate("21 November 1991")).toEqual(date);
    expect(parseVisitorHolderDate("21 Nov 1991")).toEqual(date);
    expect(parseVisitorHolderDate("31/02/2026")).toBeNull();
    expect(formatVisitorHolderDate(date)).toBe("21/11/1991");
    expect(visitorHolderDefaultBirthDate()).toEqual(new Date(1991, 0, 1));
  });
});
