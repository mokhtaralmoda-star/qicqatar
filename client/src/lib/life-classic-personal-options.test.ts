import { describe, expect, it } from "vitest";
import { personalDetailsOptions } from "./life-classic-personal-options";

describe("life classic personal reference options", () => {
  it("returns the complete source counts in both locales", () => {
    for (const locale of ["ar", "en"] as const) {
      expect(personalDetailsOptions("maritalStatus", locale)).toHaveLength(4);
      expect(personalDetailsOptions("nationality", locale)).toHaveLength(197);
    }
  });

  it("uses the exact source marital labels and source keys", () => {
    expect(
      personalDetailsOptions("maritalStatus", "ar").map(option => [
        option.value,
        option.title,
      ])
    ).toEqual([
      ["1", "متزوج"],
      ["2", "أعزب"],
      ["3", "مطلق"],
      ["4", "أرمل"],
    ]);
    expect(
      personalDetailsOptions("maritalStatus", "en").map(option => [
        option.value,
        option.title,
      ])
    ).toEqual([
      ["1", "Married"],
      ["2", "Single"],
      ["3", "Divorced"],
      ["4", "Widowed"],
    ]);
  });

  it("keeps nationality order, locale titles, source aliases, and iso values", () => {
    const arabic = personalDetailsOptions("nationality", "ar");
    const english = personalDetailsOptions("nationality", "en");

    expect(arabic.slice(0, 3).map(option => option.value)).toEqual([
      "001",
      "195",
      "003",
    ]);
    expect(arabic.at(-1)).toMatchObject({
      value: "168",
      title: "جنوب السودان",
      iso: "SS",
      searchText: "South Sudan South Sudan جنوب السودان South Sudan",
    });
    expect(english.at(0)).toMatchObject({
      value: "001",
      title: "Afghan",
      iso: "AF",
      searchText: "Afghan Afghanistan أفغانستان Afghan",
    });
    expect(english.at(-1)?.title).toBe("South Sudan");
    expect(arabic.map(option => option.value)).toEqual(
      english.map(option => option.value)
    );
    expect(arabic.map(option => option.iso)).toEqual(
      english.map(option => option.iso)
    );
  });

  it("preserves duplicate and empty source codes without correcting them", () => {
    const options = personalDetailsOptions("nationality", "en");
    expect(options.filter(option => option.value === "025")).toHaveLength(2);
    expect(options.filter(option => option.value === "145")).toHaveLength(2);
    expect(options.filter(option => option.value === "201")).toHaveLength(2);
    expect(options.filter(option => option.value === "095")).toHaveLength(2);
    expect(options.filter(option => option.value === "168")).toHaveLength(2);
    expect(options.filter(option => option.value === "")).toHaveLength(3);
    expect(options.filter(option => option.iso === "")).toHaveLength(4);

    const firstEmptyCode = options.find(option => option.title === "Barbudans");
    expect(firstEmptyCode).toMatchObject({
      value: "",
      title: "Barbudans",
      iso: "AG",
      searchText: "Barbudans Antigua and Barbuda باربودان Barbudans",
    });
    expect(options.find(option => option.title === "Congolese")).toMatchObject({
      value: "043",
      iso: "",
    });
  });

  it("exposes only the public option fields and no medical source field", () => {
    const marital = personalDetailsOptions("maritalStatus", "en")[0];
    const nationality = personalDetailsOptions("nationality", "en")[0];
    expect(Object.keys(marital)).toEqual(["value", "title", "searchText"]);
    expect(Object.keys(nationality)).toEqual([
      "value",
      "title",
      "searchText",
      "iso",
    ]);
    expect("medicalKey" in marital).toBe(false);
    expect("medicalKey" in nationality).toBe(false);
  });
});
