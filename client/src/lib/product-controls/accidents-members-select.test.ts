import { describe, expect, it } from "vitest";
import {
  ACCIDENTS_MEMBER_GENDERS,
  ACCIDENTS_MEMBER_RELATIONS,
  ACCIDENTS_MEMBER_NATIONALITIES,
  accidentsMemberOptions,
  accidentsMemberSelectValid,
} from "./accidents-members-select";

describe("native accidents member BaseSelect contract", () => {
  it("keeps the ten family relations in public source order and excludes employee 004", () => {
    expect(ACCIDENTS_MEMBER_RELATIONS.map(option => option.code)).toEqual([
      "001",
      "003",
      "005",
      "007",
      "009",
      "010",
      "011",
      "012",
      "013",
      "014",
    ]);
    expect(
      ACCIDENTS_MEMBER_RELATIONS.some(option => option.code === "004")
    ).toBe(false);
    expect(
      accidentsMemberOptions("relationCode", "ar").map(option => option.label)
    ).toEqual([
      "أخ",
      "ولي أمر",
      "زوج",
      "أب / أم",
      "أخت",
      "زوجة",
      "إبن",
      "بنت",
      "قريب",
      "آخر",
    ]);
    expect(
      accidentsMemberOptions("relationCode", "en").map(option => option.label)
    ).toEqual([
      "Brother",
      "Dependent",
      "Husband",
      "Parents",
      "Sister",
      "Spouse",
      "Son",
      "Daughter",
      "Relative",
      "Others",
    ]);
  });

  it("keeps gender codes 1/2 and all 256 nationality codes in their source order", () => {
    expect(ACCIDENTS_MEMBER_GENDERS.map(option => option.code)).toEqual([
      "1",
      "2",
    ]);
    expect(ACCIDENTS_MEMBER_NATIONALITIES.ar).toHaveLength(256);
    expect(ACCIDENTS_MEMBER_NATIONALITIES.en).toHaveLength(256);
    expect(
      ACCIDENTS_MEMBER_NATIONALITIES.ar.slice(0, 16).map(option => option.code)
    ).toEqual([
      "082",
      "153",
      "135",
      "096",
      "182",
      "136",
      "014",
      "027",
      "100",
      "004",
      "088",
      "064",
      "166",
      "068",
      "040",
      "010",
    ]);
    expect(
      new Set(ACCIDENTS_MEMBER_NATIONALITIES.ar.map(option => option.code)).size
    ).toBe(256);
    expect(
      new Set(ACCIDENTS_MEMBER_NATIONALITIES.en.map(option => option.code)).size
    ).toBe(256);
  });

  it("searches only the nationality select, preserving source order and no fake results", () => {
    expect(
      accidentsMemberOptions("nationalityCode", "en", "  kUwAiT ").map(
        option => option.code
      )
    ).toEqual(["096"]);
    expect(accidentsMemberOptions("nationalityCode", "ar", "zzzz")).toEqual([]);
    expect(
      accidentsMemberOptions("gender", "en", "fem").map(option => option.code)
    ).toEqual(["2"]);
    expect(accidentsMemberOptions("relationCode", "en", "zzzz")).toEqual([]);
  });

  it("accepts only source codes, never labels or private query values", () => {
    expect(accidentsMemberSelectValid("relationCode", "ar", "001")).toBe(true);
    expect(accidentsMemberSelectValid("gender", "en", "2")).toBe(true);
    expect(accidentsMemberSelectValid("nationalityCode", "en", "096")).toBe(
      true
    );
    for (const value of [null, "", "Brother", "ذكر", "gender=1", "004", "999"])
      expect(accidentsMemberSelectValid("relationCode", "en", value)).toBe(
        false
      );
  });
});
