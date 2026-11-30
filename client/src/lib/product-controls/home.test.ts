import { describe, expect, it } from "vitest";
import {
  formatHomePhone,
  homeCoveragePanelId,
  homePhoneError,
  normalizeHomePhone,
} from "./home";

describe("home public phone control", () => {
  it("normalizes Qatar prefixes and Arabic digits locally", () => {
    expect(normalizeHomePhone("+974 ٣٠٠٠ ٠٠٠٠")).toBe("30000000");
    expect(normalizeHomePhone("00974 5000 0000")).toBe("50000000");
    expect(normalizeHomePhone("+974 ")).toBe("");
  });

  it("keeps the source mask rather than a generic tel format", () => {
    expect(formatHomePhone("30000000")).toBe("+974 3000 0000");
    expect(formatHomePhone("+974 5000 0000")).toBe("+974 5000 0000");
    expect(formatHomePhone("10000000")).toBe("+974 1000 0000");
  });

  it("uses the exact observed blank-phone validation copy", () => {
    expect(homePhoneError("ar")).toBe("أدخل رقم جوالك");
    expect(homePhoneError("en")).toBe("Enter your mobile number");
  });
});

describe("home coverage tabs", () => {
  it("derives the source panel ids for both locales", () => {
    expect(homeCoveragePanelId("ar", 0)).toBe("home-ar-tab-0");
    expect(homeCoveragePanelId("ar", 1)).toBe("home-ar-tab-1");
    expect(homeCoveragePanelId("en", 0)).toBe("home-en-tab-0");
    expect(homeCoveragePanelId("en", 1)).toBe("home-en-tab-1");
  });
});
