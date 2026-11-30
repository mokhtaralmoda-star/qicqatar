import { describe, expect, it } from "vitest";
import {
  GOLF_COUNTRIES,
  GOLF_PARTICIPANT_VALUES,
  GOLF_SOURCE_QUERY_KEYS,
  golfControlPath,
  golfPathWithQuery,
  golfQueryStateFromSearch,
  golfQueryString,
  golfSafeQueryString,
} from "./golf";

describe("public GolfInsurance source parameters", () => {
  it("never duplicates a locale or query when the installer receives a current URL", () => {
    expect(
      golfControlPath(
        "en",
        "/ar/golf-insurance/flow?old=drop",
        "prof-country=002&totalAdult=3&totalChild=1&emailId=private"
      )
    ).toBe(
      "/en/golf-insurance/flow?prof-country=002&totalAdult=3&totalChild=1"
    );
    expect(
      golfControlPath(
        "ar",
        "golf-insurance/flow?old=drop",
        "prof-country=001&totalAdult=1&totalChild=0"
      )
    ).toBe(
      "/ar/golf-insurance/flow?prof-country=001&totalAdult=1&totalChild=0"
    );
  });
  it("keeps the observed country shell values and labels", () => {
    expect(GOLF_COUNTRIES).toEqual([
      { value: "001", label: "Qatar" },
      { value: "002", label: "United Arab Emirates" },
      { value: "005", label: "Kuwait" },
      { value: "006", label: "Oman" },
    ]);
  });

  it("keeps the native participant range at 0 through 30", () => {
    expect(GOLF_PARTICIPANT_VALUES).toHaveLength(31);
    expect(GOLF_PARTICIPANT_VALUES[0]).toBe("0");
    expect(GOLF_PARTICIPANT_VALUES[1]).toBe("1");
    expect(GOLF_PARTICIPANT_VALUES[30]).toBe("30");
  });

  it("uses only public source field names for query carry", () => {
    expect(GOLF_SOURCE_QUERY_KEYS).toEqual([
      "prof-country",
      "totalAdult",
      "totalChild",
    ]);
    expect(
      golfSafeQueryString(
        "?prof-country=002&totalAdult=3&totalChild=4&emailId=private%40example.com&mobileNo=55555555&unknown=drop"
      )
    ).toBe("prof-country=002&totalAdult=3&totalChild=4");
  });

  it("rejects invalid source values without inventing an outcome", () => {
    expect(
      golfQueryStateFromSearch(
        "?prof-country=999&totalAdult=31&totalChild=-1&emailId=private"
      )
    ).toEqual({ country: "001", totalAdult: "1", totalChild: "0" });
  });

  it("retains the source-observed adult branch and child default", () => {
    expect(golfQueryStateFromSearch("")).toEqual({
      country: "001",
      totalAdult: "1",
      totalChild: "0",
    });
    expect(
      golfQueryString({ country: "006", totalAdult: "12", totalChild: "2" })
    ).toBe("prof-country=006&totalAdult=12&totalChild=2");
  });

  it("carries safe parameters through language/back paths without private data", () => {
    expect(
      golfPathWithQuery(
        "/ar/golf-insurance",
        "?prof-country=005&totalAdult=2&totalChild=1&emailId=private"
      )
    ).toBe("/ar/golf-insurance?prof-country=005&totalAdult=2&totalChild=1");
  });
});
