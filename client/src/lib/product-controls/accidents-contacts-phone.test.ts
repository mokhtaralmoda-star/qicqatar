import { describe, expect, it } from "vitest";
import {
  accidentsContactsNormalizeDigits,
  accidentsContactsPhoneDialCodes,
  accidentsContactsPhoneEdit,
  accidentsContactsPhoneExamples,
  accidentsContactsPhoneFormat,
  accidentsContactsPhonePlaceholder,
  accidentsContactsPhoneSourceValid,
  accidentsContactsPhoneValid,
  format,
  validity,
} from "./accidents-contacts-phone";

type SourceCountry = { iso: string; code: string };

const sourceCountries: { countries: SourceCountry[] } = {
  countries: Object.entries(accidentsContactsPhoneDialCodes).map(
    ([iso, code]) => ({ iso: iso.toLowerCase(), code: "+" + code })
  ),
};

const example = (iso: string): string => accidentsContactsPhoneExamples[iso];

describe("v43 source-derived phone helper", () => {
  it("normalizes Arabic-Indic and Persian digits without retaining punctuation", () => {
    expect(accidentsContactsNormalizeDigits("+٩٧٤ ١٢٣٤-۵۶۷۸")).toBe(
      "97412345678"
    );
    expect(accidentsContactsNormalizeDigits("١2٣٤")).toBe("1234");
  });

  it("matches the source masks for QA, GB, AE, and US", () => {
    expect(accidentsContactsPhoneFormat(example("QA"), "qa")).toBe("3312 3456");
    expect(accidentsContactsPhonePlaceholder("qa")).toBe("0000 0000");

    // These two source AsYouType examples are ungrouped in the captured
    // metadata and therefore intentionally remain ungrouped masks.
    expect(format(example("GB"), "gb")).toBe("7400123456");
    expect(accidentsContactsPhonePlaceholder("gb")).toBe("0000000000");
    expect(format(example("AE"), "ae")).toBe("501234567");
    expect(accidentsContactsPhonePlaceholder("ae")).toBe("000000000");

    expect(format(example("US"), "us")).toBe("(201) 555-0123");
    expect(accidentsContactsPhonePlaceholder("us")).toBe("(000) 000-0000");
  });

  it("keeps the source four-digit NANP prefix outside the phone-input mask", () => {
    expect(accidentsContactsPhoneDialCodes.AG).toBe("1268");
    expect(accidentsContactsPhoneFormat("4641234", "ag")).toBe("464-1234");
    expect(accidentsContactsPhonePlaceholder("ag")).toBe("000-0000");
    expect(accidentsContactsPhoneValid("464-1234", "ag")).toBe(true);
    expect(accidentsContactsPhoneValid("464-1234", "ag", "+1268")).toBe(true);
    expect(accidentsContactsPhoneValid("464-123", "ag", "1268")).toBe(false);
  });

  it("uses the source length predicate rather than parser isValid", () => {
    expect(validity("3312 3456", "qa")).toBe(true);
    expect(validity("3312 345", "qa")).toBe(false);
    expect(validity("2015550123", "us")).toBe(true);
    expect(validity("201555012", "us")).toBe(false);
    expect(accidentsContactsPhoneSourceValid("3312 3456", "qa")).toBe(true);
  });

  it("keeps a deterministic digit-prefix caret while applying the source mask", () => {
    expect(accidentsContactsPhoneEdit("١٢-٣٤", 5, "qa")).toEqual({
      value: "1234",
      caret: 4,
    });
    expect(accidentsContactsPhoneEdit("20١-٥٥٥", 4, "us")).toEqual({
      value: "(201) 555",
      caret: 4,
    });
  });

  it("covers every rendered source country and records no source-example omissions", () => {
    expect(sourceCountries.countries).toHaveLength(243);
    const missingExamples = sourceCountries.countries.filter(
      ({ iso }) => typeof example(iso.toUpperCase()) !== "string"
    );
    // Source module 86359 supplies examples for all 243 rendered countries.
    // The two extra inert examples (AC and TA) are not rendered by this catalog.
    expect(missingExamples).toEqual([]);

    for (const { iso } of sourceCountries.countries) {
      const upper = iso.toUpperCase();
      const sourceExample = example(upper);
      const placeholder = accidentsContactsPhonePlaceholder(iso);
      expect(sourceExample).toMatch(/^\d+$/);
      expect(placeholder).not.toBe("");
      expect(placeholder.replace(/0/g, "#")).toBe(
        accidentsContactsPhoneFormat(sourceExample, iso).replace(/\d/g, "#")
      );
    }
  });

  it("has no invented universal fallback for unsupported or full-international input", () => {
    expect(accidentsContactsPhoneFormat("123", "zz")).toBe("");
    expect(accidentsContactsPhonePlaceholder("zz")).toBe("");
    expect(accidentsContactsPhoneValid("123", "zz")).toBe(false);

    // The captured v-mask owns only the national InputTel value. A pasted
    // +974 value is not silently stripped into a national number here.
    expect(accidentsContactsPhoneFormat("+97433123456", "qa")).toBe(
      "9743 3123"
    );
    expect(accidentsContactsPhoneValid("+97433123456", "qa")).toBe(true);
  });
});
