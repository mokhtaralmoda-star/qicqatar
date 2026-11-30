import { describe, expect, it } from "vitest";
import { carryHotelQuery } from "./hotels";

describe("hotel source-query carry", () => {
  it("carries only the four observed date and guest keys", () => {
    expect(
      carryHotelQuery(
        "/ar/travel/hotels/qatar/doha/the-avenue-hotel-XN7C5ZuzpO0l",
        "?checkin_date=2026-11-20&checkout_date=2026-11-22&qty_adults=2&qty_children=0&email=private%40example.test"
      )
    ).toBe(
      "/ar/travel/hotels/qatar/doha/the-avenue-hotel-XN7C5ZuzpO0l?checkin_date=2026-11-20&checkout_date=2026-11-22&qty_adults=2&qty_children=0"
    );
  });

  it("does not overwrite a captured card's own public stay values", () => {
    expect(
      carryHotelQuery(
        "/ar/travel/hotels/qatar/doha/saraya-corniche-hotel-XNxTtFChG1TJ?checkin_date=2026-12-02&checkout_date=2026-12-04&qty_adults=2&qty_children=0",
        "?checkin_date=2026-11-20&checkout_date=2026-11-22&qty_adults=2&qty_children=2"
      )
    ).toBe(
      "/ar/travel/hotels/qatar/doha/saraya-corniche-hotel-XNxTtFChG1TJ?checkin_date=2026-12-02&checkout_date=2026-12-04&qty_adults=2&qty_children=0"
    );
  });

  it("fills missing observed keys while leaving unrelated routes untouched", () => {
    expect(
      carryHotelQuery(
        "/ar/travel/hotels/qatar/doha?checkin_date=2026-12-02",
        "?checkin_date=2026-11-20&checkout_date=2026-11-22&qty_adults=2&qty_children=0"
      )
    ).toBe(
      "/ar/travel/hotels/qatar/doha?checkin_date=2026-12-02&checkout_date=2026-11-22&qty_adults=2&qty_children=0"
    );
    expect(
      carryHotelQuery(
        "/ar/contacts?email=private%40example.test",
        "?checkin_date=2026-11-20&qty_adults=2"
      )
    ).toBe("/ar/contacts?email=private%40example.test");
  });
});
