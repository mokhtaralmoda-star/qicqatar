import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import {
  clearVisitorQuotePreview,
  getVisitorQuotePreview,
  retainVisitorQuoteForPath,
  setVisitorQuoteHolder,
  setVisitorQuotePreview,
  type LocalVisitorDetails,
} from "./visitor-quote-context";

const visitor: LocalVisitorDetails = {
  firstName: "Local",
  lastName: "Preview",
  birthDate: "1991-01-01",
  gender: "female",
  passport: "LOCAL123",
  passportExpiryDate: "2030-01-01",
  countryCode: "634",
  countryName: "Qatar",
  nationalityCode: "356",
  nationalityName: "India",
  email: "preview@example.invalid",
  phone: "+974 5123 4567",
  phoneISO: "qa",
  relationshipCode: "",
  relationshipName: "",
};
const trip = {
  locale: "en" as const,
  startDateISO: "2026-11-25",
  durationCode: "V60",
  durationDays: 60,
  nationalityCountryCode: "356",
  nationalityName: "India",
};
afterEach(clearVisitorQuotePreview);
describe("local visitor quote preview", () => {
  it("copies only whitelisted user-entered UI fields, not a price or quote response", () => {
    setVisitorQuoteHolder("en", trip, {
      ...visitor,
      premium: 999,
    } as LocalVisitorDetails);
    const value = getVisitorQuotePreview("en")!;
    expect(value.visitors[0]).toEqual(visitor);
    value.visitors[0].firstName = "Changed";
    value.trip!.durationDays = 1;
    expect(getVisitorQuotePreview("en")!.visitors[0]).toEqual(visitor);
    expect(getVisitorQuotePreview("en")!.trip).toEqual(trip);
  });
  it("keeps the local values only inside the same-language holder/quote flow", () => {
    setVisitorQuoteHolder("en", trip, visitor);
    retainVisitorQuoteForPath("/en/visitors/quote");
    expect(getVisitorQuotePreview("en")).not.toBeNull();
    retainVisitorQuoteForPath("/en/visitors/holder-info");
    expect(getVisitorQuotePreview("en")).not.toBeNull();
    retainVisitorQuoteForPath("/en/visitors");
    expect(getVisitorQuotePreview("en")).toBeNull();
  });
  it("wipes on language switch, other product, and uncaptured routes", () => {
    for (const path of [
      "/ar/visitors/quote",
      "/en/car-insurance",
      "/en/visitors/quote/unknown",
      "/",
    ]) {
      setVisitorQuoteHolder("en", trip, visitor);
      retainVisitorQuoteForPath(path);
      expect(getVisitorQuotePreview("en")).toBeNull();
    }
  });
  it("limits the source maximum to ten and preserves added visitors on holder edit", () => {
    setVisitorQuotePreview({
      locale: "en",
      trip,
      visitors: Array.from({ length: 12 }, (_, i) => ({
        ...visitor,
        firstName: `Local${i}`,
      })),
    });
    expect(getVisitorQuotePreview("en")!.visitors).toHaveLength(10);
    setVisitorQuoteHolder("en", trip, visitor);
    expect(getVisitorQuotePreview("en")!.visitors[0]).toEqual(visitor);
    expect(getVisitorQuotePreview("en")!.visitors[1].firstName).toBe("Local1");
  });
  it("does not manufacture a visitor, a period or a premium for direct entry", () => {
    expect(getVisitorQuotePreview("ar")).toBeNull();
    setVisitorQuoteHolder("ar", trip, visitor);
    expect(getVisitorQuotePreview("ar")!.trip).toBeNull();
  });
  it("has no persistence, endpoint, logging, or live-service machinery", () => {
    const source = readFileSync(
      new URL("./visitor-quote-context.ts", import.meta.url),
      "utf8"
    );
    expect(source).not.toMatch(
      /localStorage|sessionStorage|document\.cookie|fetch\s*\(|XMLHttpRequest|sendBeacon|console\./
    );
  });
});
