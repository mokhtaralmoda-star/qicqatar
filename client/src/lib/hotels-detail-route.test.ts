import { describe, expect, it } from "vitest";
import { captureForPath, dohaHotelIdFromRoute } from "./original-flow-pages";
import { productForPath } from "./local-pages";

const STAY =
  "?checkin_date=2026-12-11&checkout_date=2026-12-25&qty_adults=6&qty_children=0";

describe("hotel detail routing", () => {
  it("extracts the id from bare, slugged and encoded routes", () => {
    expect(
      dohaHotelIdFromRoute("travel/hotels/qatar/doha/XNKUtufBJSRk")
    ).toBe("XNKUtufBJSRk");
    expect(
      dohaHotelIdFromRoute("travel/hotels/qatar/doha/some-hotel-XNKUtufBJSRk")
    ).toBe("XNKUtufBJSRk");
    expect(
      dohaHotelIdFromRoute("travel/hotels/qatar/doha/some%20hotel-XNKUtufBJSRk")
    ).toBe("XNKUtufBJSRk");
  });

  it("resolves an unknown but well formed hotel id to the hotels product", () => {
    expect(
      productForPath(`/ar/travel/hotels/qatar/doha/XNKUtufBJSRk${STAY}`)?.id
    ).toBe("hotels");
    expect(
      captureForPath(`/ar/travel/hotels/qatar/doha/XNKUtufBJSRk${STAY}`)
        ?.productId
    ).toBe("hotels");
  });

  it("resolves the same route in the english locale", () => {
    expect(
      productForPath(`/en/travel/hotels/qatar/doha/XNKUtufBJSRk${STAY}`)?.id
    ).toBe("hotels");
  });

  it("keeps the results route and checkout route working", () => {
    expect(productForPath("/ar/travel/hotels/qatar/doha")?.id).toBe("hotels");
    expect(
      productForPath(`/ar/travel/hotels/checkout${STAY}`)?.id
    ).toBe("hotels");
  });
});