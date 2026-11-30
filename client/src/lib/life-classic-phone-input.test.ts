import { describe, expect, it } from "vitest";
import {
  formatLifeClassicPhoneEdit,
  lifeClassicPhonePasteDigits,
} from "./life-classic-phone-input";

describe("Classic local phone editing", () => {
  it("keeps the prefix and native source grouping while typing", () => {
    expect(formatLifeClassicPhoneEdit("")).toEqual({
      value: "+974 ",
      start: 5,
      end: 5,
    });
    expect(formatLifeClassicPhoneEdit("35671234")).toEqual({
      value: "+974 3567 1234",
      start: 14,
      end: 14,
    });
    expect(formatLifeClassicPhoneEdit("+974 35675")).toEqual({
      value: "+974 3567 5",
      start: 11,
      end: 11,
    });
  });
  it("does not jump to the end when a middle digit is removed or inserted", () => {
    expect(formatLifeClassicPhoneEdit("+974 357 1234", 7)).toEqual({
      value: "+974 3571 234",
      start: 7,
      end: 7,
    });
    expect(formatLifeClassicPhoneEdit("+974 35671 234", 8)).toEqual({
      value: "+974 3567 1234",
      start: 8,
      end: 8,
    });
  });
  it("preserves selections by local digit position across inserted spaces", () => {
    expect(formatLifeClassicPhoneEdit("+974 35671234", 7, 11)).toEqual({
      value: "+974 3567 1234",
      start: 7,
      end: 12,
    });
    expect(formatLifeClassicPhoneEdit("+974 3567 1234", 0, 4)).toEqual({
      value: "+974 3567 1234",
      start: 5,
      end: 5,
    });
  });
  it("keeps the caret on either side of an existing grouping separator", () => {
    for (const position of [9, 10, 11]) {
      expect(formatLifeClassicPhoneEdit("+974 3567 1234", position).start).toBe(
        position
      );
    }
    expect(formatLifeClassicPhoneEdit("+974 3567 1234", 9, 11)).toEqual({
      value: "+974 3567 1234",
      start: 9,
      end: 11,
    });
  });
  it("does not invent a maximum length missing from the published rule", () => {
    expect(formatLifeClassicPhoneEdit("+974 356712345").value).toBe(
      "+974 3567 12345"
    );
  });
  it("normalizes a complete pasted number without doubling the Qatar code", () => {
    expect(lifeClassicPhonePasteDigits("+974 3567 1234")).toBe("35671234");
    expect(lifeClassicPhonePasteDigits("3567 1234")).toBe("35671234");
    expect(lifeClassicPhonePasteDigits("not a number")).toBe("");
  });
});
