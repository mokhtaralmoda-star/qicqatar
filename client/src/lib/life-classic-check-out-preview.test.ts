import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearLifeClassicCheckOutPreview,
  consumeLifeClassicCheckOutPreview,
  stageLifeClassicCheckOutPreview,
  type LifeClassicCheckOutBeneficiaryPreview,
} from "./life-classic-check-out-preview";

const fixture: LifeClassicCheckOutBeneficiaryPreview = {
  gender: "1",
  fullName: "Test Person",
  dob: "01/01/1991",
  qid: "21234567890",
  relation: "Self",
  countryOfResidence: "Qatar",
  nationality: "Qatari",
  phone: "+974 3123 4567",
  email: "test@example.invalid",
};

afterEach(() => {
  clearLifeClassicCheckOutPreview();
  vi.useRealTimers();
});

describe("one-use local checkout preview", () => {
  it("is empty on direct entry", () => {
    expect(consumeLifeClassicCheckOutPreview("ar")).toBeNull();
  });

  it("copies and consumes only the current local beneficiary once", () => {
    const input = { ...fixture };
    stageLifeClassicCheckOutPreview("en", input);
    input.fullName = "Modified after handoff";
    expect(consumeLifeClassicCheckOutPreview("en")).toEqual(fixture);
    expect(consumeLifeClassicCheckOutPreview("en")).toBeNull();
  });

  it("does not carry values across a locale change", () => {
    stageLifeClassicCheckOutPreview("ar", fixture);
    expect(consumeLifeClassicCheckOutPreview("en")).toBeNull();
    expect(consumeLifeClassicCheckOutPreview("ar")).toBeNull();
  });

  it("discards an abandoned route handoff after 30 seconds", () => {
    vi.useFakeTimers();
    stageLifeClassicCheckOutPreview("ar", fixture);
    vi.advanceTimersByTime(30_000);
    expect(consumeLifeClassicCheckOutPreview("ar")).toBeNull();
  });

  it("replaces a pending handoff without retaining prior values", () => {
    stageLifeClassicCheckOutPreview("en", fixture);
    stageLifeClassicCheckOutPreview("en", {
      ...fixture,
      fullName: "Second Test",
    });
    expect(consumeLifeClassicCheckOutPreview("en")?.fullName).toBe(
      "Second Test"
    );
    clearLifeClassicCheckOutPreview();
    expect(consumeLifeClassicCheckOutPreview("en")).toBeNull();
  });
});
