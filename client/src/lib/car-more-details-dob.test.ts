import { describe, expect, it } from "vitest";
import { carDobBounds, carDobError, carQidError } from "./car-more-details-dob";
import arTemplate from "./original-flows/car/ar-more-details.html?raw";
import enTemplate from "./original-flows/car/en-more-details.html?raw";

describe("car more-details date-of-birth rules", () => {
  it("accepts 8 digit company numbers and 11 digit QIDs only", () => {
    expect(carQidError("")).toBe("required");
    expect(carQidError("12345")).toBe("digits");
    expect(carQidError("12345678")).toBeNull();
    expect(carQidError("28344543543")).toBeNull();
    expect(carQidError("283445435431")).toBe("digits");
  });
  it("requires a real date and an age from 18 to 100", () => {
    const today = new Date(2026, 10, 28);
    expect(carDobError("", today)).toBe("required");
    expect(carDobError("99/99/9999", today)).toBe("required");
    expect(carDobError("01/01", today)).toBe("required");
    expect(carDobError("28/11/2008", today)).toBeNull(); // turns 18 today
    expect(carDobError("29/11/2008", today)).toBe("limit");
    expect(carDobError("01/01/2030", today)).toBe("limit");
    expect(carDobError("29/11/1925", today)).toBeNull(); // still 100
    expect(carDobError("28/11/1925", today)).toBe("limit");
    const { min, max } = carDobBounds(today);
    expect(max).toEqual(new Date(2008, 10, 28));
    expect(min).toEqual(new Date(1925, 10, 29));
  });
});

describe("captured more-details templates carry the DOB field", () => {
  it("has a hidden, disabled DOB input with the QID-only label and calendar icon", () => {
    for (const [html, label] of [
      [arTemplate, "تاريخ الميلاد: خاص برقم البطاقة القطرية فقط"],
      [enTemplate, "Date of birth: for QID number only"],
    ] as const) {
      expect(html).toContain('data-test="date-of-birth-input"');
      expect(html).toContain(label);
      expect(html).toContain("ds-input-date__calendar-icon");
      expect(html).toMatch(/data-sentry-mask=""[^>]*style="display: none;"/);
    }
  });
});
