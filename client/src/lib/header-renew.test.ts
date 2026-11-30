import { describe, expect, it } from "vitest";
import { HEADER_RENEW_SELECTOR, renewTargetPath } from "./header-renew";

describe("header renew redirect", () => {
  it("opens the car insurance page in the current language", () => {
    expect(renewTargetPath("/ar")).toBe("/ar/car-insurance");
    expect(renewTargetPath("/ar/life-classic")).toBe("/ar/car-insurance");
    expect(renewTargetPath("/en/travel-insurance")).toBe("/en/car-insurance");
    expect(renewTargetPath("/")).toBe("/ar/car-insurance");
  });

  it("covers headers with and without data-qic-action", () => {
    expect(HEADER_RENEW_SELECTOR).toContain(".nav-renew-btn");
    expect(HEADER_RENEW_SELECTOR).toContain("[data-test='renew-header']");
    expect(HEADER_RENEW_SELECTOR).toContain("[data-qic-action='renew']");
  });
});
