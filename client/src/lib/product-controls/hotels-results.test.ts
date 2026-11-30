import { describe, expect, it } from "vitest";
import data from "./hotels-results-doha.json";
import {
  filterHotels,
  parseResultsState,
  resultsQuery,
  starBucket,
  stayNights,
  totalHeading,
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
});
