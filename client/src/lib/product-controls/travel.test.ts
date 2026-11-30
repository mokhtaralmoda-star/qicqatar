import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  formatTravelDate,
  isTravelContactsRoute,
  isTravelLandingRoute,
  maximumTravelDays,
  travelQueryFromState,
  travelStateFromQuery,
  TRAVEL_PUBLIC_QUERY_KEYS,
} from "./travel";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-11-22T09:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("travel public controls", () => {
  it("guards only the captured landing and contacts routes", () => {
    expect(isTravelLandingRoute("/ar/travel-insurance")).toBe(true);
    expect(
      isTravelLandingRoute("/en/travel-insurance?destination=worldwide")
    ).toBe(true);
    expect(
      isTravelContactsRoute("/ar/travel-insurance/outbound/contacts")
    ).toBe(true);
    expect(isTravelLandingRoute("/ar/travel-insurance/outbound/contacts")).toBe(
      false
    );
    expect(
      isTravelContactsRoute("/ar/travel-insurance/outbound/contacts/next")
    ).toBe(false);
  });

  it("carries only public source-form values and never contact data", () => {
    const query = travelQueryFromState({
      tripType: "single",
      destination: "worldwide",
      departure: "2026-11-20",
      returnDate: "2026-12-01",
      travelers: 1,
    });
    const params = new URLSearchParams(query);
    expect([...params.keys()]).toEqual(TRAVEL_PUBLIC_QUERY_KEYS);
    expect(params.get("destination")).toBe("worldwide");
    expect(params.get("departure")).toBe("2026-11-20");
    expect(params.get("return")).toBe("2026-12-01");
    expect(params.has("email")).toBe(false);
    expect(params.has("phone")).toBe(false);
    expect(params.has("name")).toBe(false);
  });

  it("accepts only future public dates and destination keys", () => {
    expect(
      travelStateFromQuery(
        "tripType=single&destination=worldwide&departure=2026-11-22&return=2026-12-01&travelers=1&phone=ignored"
      )
    ).toEqual({
      tripType: "single",
      destination: "worldwide",
      departure: "2026-11-22",
      returnDate: "2026-12-01",
      travelers: 1,
    });
    expect(
      travelStateFromQuery("destination=not-observed&departure=2025-01-01")
    ).toEqual({
      tripType: "single",
      destination: null,
      departure: null,
      returnDate: null,
      travelers: 1,
    });
  });

  it("formats the observed November and December selections in both locales", () => {
    expect(formatTravelDate("ar", "2026-11-20")).toBe("20 نوفمبر 2026");
    expect(formatTravelDate("ar", "2026-12-01")).toBe("1 ديسمبر 2026");
    expect(formatTravelDate("en", "2026-11-20")).toBe("20 November 2026");
    expect(formatTravelDate("en", "2026-12-01")).toBe("1 December 2026");
    expect(formatTravelDate("en", null)).toBe("");
  });

  it("uses the public destination rule for the single-trip day cap", () => {
    expect(maximumTravelDays("worldwide")).toBe(60);
    expect(maximumTravelDays("worldwide-all")).toBe(60);
    expect(maximumTravelDays("usa")).toBe(60);
    expect(maximumTravelDays("gcc")).toBe(90);
    expect(maximumTravelDays("schengen")).toBe(90);
    expect(maximumTravelDays("uk")).toBe(90);
    expect(maximumTravelDays(null)).toBe(90);
  });
});

// Source contracts complement the finite AR/EN browser checks of the same DOM.
describe("travel landing source contracts", () => {
  it("retains exactly the four native destination shortcuts in both locales", async () => {
    const { readFileSync } = await import("node:fs");
    for (const locale of ["ar", "en"]) {
      const html = readFileSync(
        new URL(`../products/travel/${locale}.html`, import.meta.url),
        "utf8"
      );
      const quickList = html.match(
        /<ul\b[^>]*class="travel-form__options-list"[^>]*>[\s\S]*?<\/ul>/
      )?.[0];
      expect(quickList).toBeDefined();
      expect(quickList?.match(/<li\b/g)).toHaveLength(4);
      for (const label of locale === "ar"
        ? ["دول الخليج", "جميع أنحاء العالم", "دول شنغن", "جورجيا"]
        : ["GCC", "Worldwide", "Schengen", "Georgia"])
        expect(quickList).toContain(label);
      expect(quickList).not.toContain("hidden");
      expect(quickList).not.toContain("data-local-travel-popup");
    }
  });

  it("styles only the separate eight-option popup, not the persistent chips", async () => {
    const { readFileSync } = await import("node:fs");
    for (const locale of ["ar", "en"]) {
      const css = readFileSync(
        new URL(
          `../../../public/qic-pages/travel-${locale}.css`,
          import.meta.url
        ),
        "utf8"
      );
      expect(css).toContain(
        '.local-travel-destination-popup[data-local-travel-popup="destination"]'
      );
      expect(css).not.toContain(
        '.travel-form__options-list[data-local-travel-popup="destination"]'
      );
    }
    const controller = readFileSync(
      new URL("./travel.ts", import.meta.url),
      "utf8"
    );
    expect(controller).toContain('scope.ownerDocument.createElement("ul")');
    expect(controller).toContain("destination.appendChild(list)");
    expect(controller).toContain("actions.push(() => list.remove())");
    expect(controller).toContain('option.setAttribute("role", "button")');
    expect(controller).toContain('event.key === "Enter" || event.key === " "');
  });

  it("bridges only date direction and preserves departure then return semantics", async () => {
    const { readFileSync } = await import("node:fs");
    const controller = readFileSync(
      new URL("./travel.ts", import.meta.url),
      "utf8"
    );
    expect(controller).toContain(
      'dateRange.style.direction = locale === "ar" ? "rtl" : "ltr"'
    );
    expect(controller).toContain(
      'rememberAttribute(dateRange, "style", actions)'
    );
    expect(controller).toContain(
      'departure.setAttribute("data-local-field", "departure")'
    );
    expect(controller).toContain(
      'returnInput.setAttribute("data-local-field", "return")'
    );
    expect(controller).toContain(
      'locale === "ar" ? "خلال عام واحد" : "Within a year"'
    );
    expect(controller).not.toContain("خلال السنة");
  });

  it("invalidates travel styles without changing visitors or other products", async () => {
    const { readFileSync } = await import("node:fs");
    const loader = readFileSync(
      new URL("../../pages/InnerPage.tsx", import.meta.url),
      "utf8"
    );
    expect(loader).toContain('product.id === "visitors" ? "?v=23c"');
    expect(loader).toContain('product.id === "travel" ? "?v=travel-v34-r1"');
  });
});
