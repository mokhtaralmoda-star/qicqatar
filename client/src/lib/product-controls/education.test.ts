import { describe, expect, it } from "vitest";
import {
  EDUCATION_ROUTE,
  isEducationEmail,
  isEducationFullName,
  isEducationPhone,
  isEducationRoute,
  validateEducationFields,
} from "./education";

describe("saved education public rules", () => {
  it("matches only the localized education landing route", () => {
    expect(isEducationRoute(EDUCATION_ROUTE)).toBe(true);
    expect(isEducationRoute("/ar/education-insurance")).toBe(true);
    expect(isEducationRoute("/en/education-insurance?preview=1")).toBe(true);
    expect(isEducationRoute("education-insurance/flow")).toBe(false);
    expect(isEducationRoute("/ar/life-health-protection")).toBe(false);
  });

  it("uses the published full-name character rule", () => {
    expect(isEducationFullName("Maha Al-Kuwari")).toBe(true);
    expect(isEducationFullName("مها الكواري")).toBe(true);
    expect(isEducationFullName("Maha_123")).toBe(false);
    expect(isEducationFullName("")).toBe(false);
  });

  it("keeps email optional but applies the source format when supplied", () => {
    expect(isEducationEmail("")).toBe(true);
    expect(isEducationEmail("name@example.com")).toBe(true);
    expect(isEducationEmail("name+tag@example.com")).toBe(false);
    expect(isEducationEmail("name@example.toolong")).toBe(false);
  });

  it("applies the published Qatar mobile rule", () => {
    for (const prefix of ["3", "5", "6", "7"])
      expect(isEducationPhone(`${prefix}0000000`)).toBe(true);
    expect(isEducationPhone("+974 3000 0000")).toBe(true);
    expect(isEducationPhone("40000000")).toBe(false);
    expect(isEducationPhone("3000000")).toBe(false);
    expect(isEducationPhone("")).toBe(false);
  });

  it("keeps consent required and does not invent a quote result", () => {
    expect(
      validateEducationFields({
        fullName: "Maha Al-Kuwari",
        phone: "+974 3000 0000",
        email: "",
        consent: false,
      })
    ).toEqual({
      fullName: true,
      phone: true,
      email: true,
      consent: false,
      valid: false,
    });
    expect(
      validateEducationFields({
        fullName: "Maha Al-Kuwari",
        phone: "+974 3000 0000",
        email: "name@example.com",
        consent: true,
      }).valid
    ).toBe(true);
  });
});
