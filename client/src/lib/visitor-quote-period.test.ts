import { describe, expect, it } from "vitest";
import { formatLocalVisitorQuotePeriod } from "./visitor-quote-controls";
import type { VisitorQuotePreview } from "./visitor-quote-context";

function preview(
  locale: "ar" | "en",
  startDateISO = "2026-11-21",
  durationDays = 60
): VisitorQuotePreview {
  return {
    locale,
    trip: {
      locale,
      startDateISO,
      durationCode: "V60",
      durationDays,
      nationalityCountryCode: "634",
      nationalityName: locale === "ar" ? "قطر" : "Qatar",
    },
    visitors: [],
  };
}

describe("Visitors quote source period", () => {
  it("uses the source English short month display and inclusive end date", () => {
    expect(formatLocalVisitorQuotePeriod(preview("en"))).toBe(
      "21 Nov 2026 - 19 Jan 2027"
    );
  });

  it("keeps full Arabic months and the source RTL marks", () => {
    expect(formatLocalVisitorQuotePeriod(preview("ar"))).toBe(
      "\u200f21 نوفمبر 2026 - \u200f19 يناير 2027"
    );
  });

  it("never invents a period when the local selection is missing or invalid", () => {
    expect(
      formatLocalVisitorQuotePeriod({ locale: "en", trip: null, visitors: [] })
    ).toBe("—");
    expect(formatLocalVisitorQuotePeriod(preview("en", "not-a-date"))).toBe(
      "—"
    );
    expect(formatLocalVisitorQuotePeriod(preview("ar", "2026-11-21", 0))).toBe(
      "—"
    );
    expect(
      formatLocalVisitorQuotePeriod(preview("ar", "2026-11-21", 1.5))
    ).toBe("—");
  });
});
