import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  formatVisitorPhoneForCountry,
  visitorPhoneCountries,
  type VisitorPhoneCountry,
} from "./visitor-phone-countries";

const qatar = visitorPhoneCountries.find(
  country => country.iso === "qa"
) as VisitorPhoneCountry;
const afghanistan = visitorPhoneCountries.find(
  country => country.iso === "af"
) as VisitorPhoneCountry;

describe("visitor phone country picker data and formatting", () => {
  it("keeps the source QA-first order with more than 200 local rows", () => {
    expect(visitorPhoneCountries.length).toBe(242);
    expect(visitorPhoneCountries[0]).toMatchObject({
      iso: "qa",
      callingCode: "+974",
    });
    expect(visitorPhoneCountries[1]).toMatchObject({
      iso: "af",
      callingCode: "+93",
    });
    expect(
      visitorPhoneCountries.every(country => country.flag.length > 0)
    ).toBe(true);
    for (const country of visitorPhoneCountries) {
      expect(country.flag).toMatch(/^\/qic-(?:product-)?assets\//);
      expect(
        existsSync(new URL(`../../public${country.flag}`, import.meta.url))
      ).toBe(true);
    }
  });

  it("delegates QA display to the existing visitors formatter", () => {
    expect(formatVisitorPhoneForCountry(qatar, "31234567")).toBe(
      "+974 3123 4567"
    );
    expect(formatVisitorPhoneForCountry(qatar, "")).toBe("");
  });

  it("prefixes non-QA digits for display without claiming validation", () => {
    expect(formatVisitorPhoneForCountry(afghanistan, "۱۲۳۴۵۶۷۸۹۰")).toBe(
      "+93 1234567890"
    );
    expect(formatVisitorPhoneForCountry(afghanistan, "+93 1234567890")).toBe(
      "+93 1234567890"
    );
    expect(formatVisitorPhoneForCountry(afghanistan, "")).toBe("");
  });
});
