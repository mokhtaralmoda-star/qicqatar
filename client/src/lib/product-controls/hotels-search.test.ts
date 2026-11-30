import { describe, expect, it } from "vitest";
import {
  defaultStay,
  destinationSubtitle,
  destinationValue,
  displayDate,
  guestsLabel,
  isoDate,
  nightsLabel,
  searchDestinations,
} from "./hotels-search";

describe("hotel search labels", () => {
  it("matches the source nights and guests wording", () => {
    expect(nightsLabel("ar", 1)).toBe("ليلة واحدة");
    expect(nightsLabel("ar", 2)).toBe("ليلتين");
    expect(nightsLabel("ar", 5)).toBe("5 ليالي");
    expect(nightsLabel("ar", 11)).toBe("11 ليلة");
    expect(nightsLabel("en", 1)).toBe("1 night");
    expect(nightsLabel("en", 2)).toBe("2 nights");
    expect(guestsLabel("ar", 1)).toBe("ضيف واحد");
    expect(guestsLabel("ar", 2)).toBe("ضيفين");
    expect(guestsLabel("ar", 3)).toBe("3 ضيوف");
    expect(guestsLabel("ar", 14)).toBe("14 ضيف");
    expect(guestsLabel("en", 2)).toBe("2 guests");
  });
  it("formats dates like the source inputs", () => {
    const date = new Date(2026, 11, 9);
    expect(displayDate("ar", date)).toBe("\u200f9 ديسمبر 2026");
    expect(displayDate("en", new Date(2026, 11, 1))).toBe("1 Dec 2026");
    expect(isoDate(date)).toBe("2026-12-09");
    const [s, e] = defaultStay(new Date(2026, 10, 29));
    expect(isoDate(s)).toBe("2026-12-04");
    expect(isoDate(e)).toBe("2026-12-05");
  });
  it("returns source defaults and subtitles", () => {
    const defaults = searchDestinations(null, "ar", "د");
    expect(defaults.map(item => item.name)).toEqual(["الدوحة", "لندن", "دبي"]);
    expect(destinationValue(defaults[0])).toBe("الدوحة, قطر");
    expect(
      destinationSubtitle("ar", { ...defaults[2], state: "دبي", country: "AE" })
    ).toBe("دبي, AE");
    expect(destinationSubtitle("en", { ...defaults[0], type: "property" })).toBe(
      "Hotel"
    );
  });
});
