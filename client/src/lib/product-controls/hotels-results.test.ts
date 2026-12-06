import { describe, expect, it } from "vitest";
import data from "./hotels-results-doha.json";
import {
  applyOccupancy,
  filterHotels,
  occupancyFallbacks,
  occupancyKey,
  parseResultsState,
  resolveDestId,
  resultsQuery,
  starBucket,
  stayNights,
  totalHeading,
  type OccupancyRow,
  type ResultsData,
} from "./hotels-results";

const dataset = data as unknown as ResultsData;
const none = parseResultsState(new URLSearchParams());

describe("hotels results (local Doha listing)", () => {
  it("parses and serialises the source URL keys", () => {
    const params = new URLSearchParams(
      "checkin_date=2026-12-02&checkout_date=2026-12-04&qty_adults=2&qty_children=0&rating=5&rating=4&distance=8&min_price=300&max_price=900&chain=Hyatt+Hotels&sort=price_asc"
    );
    const state = parseResultsState(params);
    expect(state).toEqual({
      ratings: [5, 4],
      distance: 8,
      min: 300,
      max: 900,
      chains: ["Hyatt Hotels"],
      sort: "price_asc",
    });
    expect(resultsQuery(params, state)).toBe(`?${params.toString()}`);
    expect(resultsQuery(params, none)).toBe(
      "?checkin_date=2026-12-02&checkout_date=2026-12-04&qty_adults=2&qty_children=0"
    );
  });

  it("matches the source totals for the captured two-night stay", () => {
    const run = (query: string) =>
      filterHotels(dataset.hotels, parseResultsState(new URLSearchParams(query)), 2).length;
    expect(run("")).toBe(dataset.hotels.length);
    expect(run("rating=4")).toBe(40);
    expect(run("min_price=300&max_price=900")).toBe(70);
    expect(run("chain=Hyatt+Hotels")).toBe(4);
    expect(run("chain=Hyatt+Hotels&chain=Accor")).toBe(13);
    expect(run("rating=1&distance=2")).toBe(0);
  });

  it("buckets half stars upwards and sorts by price", () => {
    expect(starBucket(4.5)).toBe(5);
    expect(starBucket(3.5)).toBe(4);
    const asc = filterHotels(dataset.hotels, { ...none, sort: "price_asc" }, 2);
    expect(asc[0].nightly).toBeLessThanOrEqual(asc[asc.length - 1].nightly);
  });

  it("derives nights and the heading", () => {
    expect(
      stayNights(new URLSearchParams("checkin_date=2026-12-04&checkout_date=2026-12-12"), 2)
    ).toBe(8);
    expect(stayNights(new URLSearchParams(""), 2)).toBe(2);
    expect(totalHeading(129)).toBe("129 فندق في الدوحة");
    expect(totalHeading(0)).toBe("فنادق في الدوحة");
  });

  it("keys the party size and falls back to a smaller one", () => {
    expect(occupancyKey(new URLSearchParams("qty_adults=8&qty_children=0"))).toBe("8_0");
    expect(occupancyKey(new URLSearchParams("qty_adults=2&qty_children=3"))).toBe("2_3");
    expect(occupancyKey(new URLSearchParams(""))).toBe("2_0");
    expect(occupancyFallbacks("8_0")[0]).toBe("8_0");
    expect(occupancyFallbacks("8_0")).toContain("7_0");
    expect(occupancyFallbacks("8_0")).toContain("2_0");
    expect(occupancyFallbacks("8_0").at(-1)).toBe("1_0");
    expect(occupancyFallbacks("2_3").slice(0, 3)).toEqual(["2_3", "2_2", "2_1"]);
  });

  it("replaces prices with the captured occupancy and drops hotels that cannot host the party", () => {
    const [first, second] = dataset.hotels;
    const rows: OccupancyRow[] = [
      [first.id, 1234.5, 1500, 18, true],
      [second.id, 999, null, null, false],
    ];
    const out = applyOccupancy(dataset.hotels, rows);
    expect(out).toHaveLength(2);
    expect(out[0].nightly).toBe(1234.5);
    expect(out[0].beforeNightly).toBe(1500);
    expect(out[0].discount).toBe(18);
    expect(out[1].beforeNightly).toBeNull();
    expect(out[0].name).toBe(first.name);
    expect(applyOccupancy(dataset.hotels, [])).toHaveLength(0);
  });

  it("resolves a destination name to its snapshot id", () => {
    expect(resolveDestId("لندن")).toBe("153622");
    expect(resolveDestId("الدوحة")).toBe("239450");
    expect(resolveDestId("", "153622")).toBe("153622");
    expect(resolveDestId(" Atlantis ")).toBe("");
  });
});
