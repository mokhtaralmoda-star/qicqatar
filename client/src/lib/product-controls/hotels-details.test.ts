import { describe, expect, it } from "vitest";
import { captureForPath, dohaHotelIdFromRoute } from "../original-flow-pages";
import {
  type Rate,
  type Room,
  adaptRooms,
  cancellationLines,
  grade,
  headerGrade,
  pageItems,
  parseStay,
  ratingCircles,
  refundableDefault,
  reviewsCountLabel,
  roomsCountLabel,
  starsLabel,
} from "./hotels-details-model";
import { applyOccupancy, occupancyKey, type ResultsHotel } from "./hotels-results";

const rate = (tot: number, extra: Partial<Rate> = {}): Rate => ({
  x: [],
  b: [],
  cp: [],
  base: tot - 10,
  bpn: (tot - 10) / 2,
  tax: 10,
  tot,
  before: null,
  disc: null,
  hot: false,
  cur: "QAR",
  diff: 0,
  ...extra,
});
const room = (ref: Rate[], non: Rate[]): Room =>
  ({ name: "R", sleeps: 2, area: 20, avail: 3, imgs: [], amen: [], ref, non }) as Room;

describe("Doha hotel details routing", () => {
  it("matches every Doha hotel id with or without a slug", () => {
    expect(dohaHotelIdFromRoute("travel/hotels/qatar/doha/XNgCOiGdm3Yu")).toBe("XNgCOiGdm3Yu");
    expect(dohaHotelIdFromRoute("travel/hotels/qatar/doha/millennium-hotel-doha-XN1TzPGjwuZI")).toBe(
      "XN1TzPGjwuZI"
    );
    expect(dohaHotelIdFromRoute("travel/hotels/qatar/doha")).toBeNull();
    expect(dohaHotelIdFromRoute("travel/hotels/qatar/doha/XNnotAHotel0")).toBeNull();
  });
  it("serves the details template for any Arabic Doha hotel route", () => {
    const capture = captureForPath("/ar/travel/hotels/qatar/doha/XNgCOiGdm3Yu");
    expect(capture?.productId).toBe("hotels");
    expect(capture?.route).toBe("travel/hotels/qatar/doha/XNgCOiGdm3Yu");
    expect(capture?.title).toContain("في الدوحة");
    expect(captureForPath("/ar/travel/hotels/qatar/doha/XNgCOiGdm3Yu")).toBe(capture);
    expect(captureForPath("/en/travel/hotels/qatar/doha/XNgCOiGdm3Yu")).toBeNull();
  });
});

describe("hotel details model", () => {
  it("uses Arabic plural forms", () => {
    expect(starsLabel(5)).toBe("فندق 5 نجوم");
    expect(reviewsCountLabel(15)).toBe("15 تقييم");
    expect(reviewsCountLabel(3)).toBe("3 تقييمات");
    expect(roomsCountLabel(7)).toBe("7 غرف");
    expect(roomsCountLabel(13)).toBe("13 غرفة");
  });
  it("grades scores like the source", () => {
    expect(grade(5)).toBe("استثنائي");
    expect(grade(4.6)).toBe("ممتاز");
    expect(headerGrade(4.2, 5)).toBeNull();
    expect(headerGrade(4.2, 6)).toBe("جيد");
    expect(ratingCircles(3.7)).toEqual(["full", "full", "full", "half", "empty"]);
  });
  it("picks the cheaper cancellation option by default", () => {
    expect(refundableDefault(room([rate(100)], []))).toBe(true);
    expect(refundableDefault(room([], [rate(100)]))).toBe(false);
    expect(refundableDefault(room([rate(120)], [rate(100)]))).toBe(false);
  });
  it("describes free cancellation", () => {
    expect(cancellationLines([[0, 10, 0, "QAR"]])).toEqual(["بدون رسوم"]);
  });
  it("scales amounts by nights and shifts cancellation deadlines", () => {
    const stay = parseStay(
      new URLSearchParams("checkin_date=2026-12-04&checkout_date=2026-12-12&qty_adults=6&qty_children=1"),
      [new Date(2026, 11, 2), new Date(2026, 11, 4)]
    );
    expect(stay.nights).toBe(8);
    expect(stay.adults).toBe(6);
    expect(stay.children).toBe(1);
    const [adapted] = adaptRooms(
      [room([rate(610, { cp: [[1000, 2000, 50, "QAR"]] })], [])],
      2,
      "2026-12-02",
      stay
    );
    expect(adapted.ref[0].tot).toBe(2440);
    expect(adapted.ref[0].cp[0]).toEqual([1000 + 2 * 86400, 2000 + 2 * 86400, 200, "QAR"]);
  });
  it("paginates reviews with ellipses", () => {
    expect(pageItems(1, 3, false)).toEqual([1, 2, 3]);
    expect(pageItems(1, 10, false)).toEqual([1, 2, 3, 4, "ellipsis", 10]);
    expect(pageItems(5, 10, false)).toEqual([1, "ellipsis", 4, 5, 6, "ellipsis", 10]);
  });
});

describe("results occupancy", () => {
  it("keys the guest count and defaults to two adults", () => {
    expect(occupancyKey(new URLSearchParams("qty_adults=6&qty_children=0"))).toBe("6_0");
    expect(occupancyKey(new URLSearchParams(""))).toBe("2_0");
    expect(occupancyKey(new URLSearchParams("qty_adults=99&qty_children=2"))).toBe("2_2");
  });
  it("keeps only available hotels in source order with their new prices", () => {
    const hotels = [
      { id: "A", nightly: 100, beforeNightly: null, discount: 0 },
      { id: "B", nightly: 200, beforeNightly: null, discount: 0 },
      { id: "C", nightly: 300, beforeNightly: null, discount: 0 },
    ] as unknown as ResultsHotel[];
    const out = applyOccupancy(hotels, [
      ["C", 900, 1000, 10, false],
      ["A", 500, null, null, null],
    ]);
    expect(out.map(h => h.id)).toEqual(["C", "A"]);
    expect(out[0].nightly).toBe(900);
    expect(out[0].beforeNightly).toBe(1000);
    expect(out[0].discount).toBe(10);
    expect(out[1].nightly).toBe(500);
    expect(out[1].beforeNightly).toBeNull();
  });
});
