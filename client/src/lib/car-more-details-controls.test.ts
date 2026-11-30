import { describe, expect, it } from "vitest";
import {
  formatCarChoiceLabel,
  formatCarVehicleSummary,
  isCarMoreDetailsRoute,
  sourceRegistrationYearOptions,
} from "./car-more-details-controls";
import type { CarPublicVehicleSelection } from "./car-vehicle-state";

const selection: CarPublicVehicleSelection = {
  make: { id: "make-1", label: "Toyota" },
  model: { id: "model-1", label: "Land Cruiser" },
  modelYear: { id: "2024", label: "2024" },
  seats: { id: "7", label: "7" },
  cylinders: { id: "6", label: "6" },
};

describe("car more-details local boundary", () => {
  it("guards only the localized more-details route", () => {
    expect(isCarMoreDetailsRoute("/ar/car-insurance/flow/more-details")).toBe(
      true
    );
    expect(
      isCarMoreDetailsRoute("/en/car-insurance/flow/more-details?x=1")
    ).toBe(true);
    expect(isCarMoreDetailsRoute("/ar/car-insurance/flow/chassis-number")).toBe(
      false
    );
    expect(
      isCarMoreDetailsRoute("/ar/car-insurance/flow/more-details/next")
    ).toBe(false);
  });

  it("formats the actual public selection with localized summary labels", () => {
    expect(formatCarVehicleSummary("ar", selection)).toEqual({
      title: "Toyota Land Cruiser, 2024",
      cylinders: "الأسطوانات 6",
      seats: "المقاعد 7",
    });
    expect(formatCarVehicleSummary("en", selection)).toEqual({
      title: "Toyota Land Cruiser, 2024",
      cylinders: "Cylinders 6",
      seats: "Seats 7",
    });
  });

  it("does not fall back to the frozen source vehicle when context is absent", () => {
    expect(
      formatCarVehicleSummary("ar", {
        make: null,
        model: null,
        modelYear: null,
        seats: null,
        cylinders: null,
      })
    ).toEqual({ title: "", cylinders: "", seats: "" });
  });

  it("normalizes only scalar public option labels", () => {
    expect(formatCarChoiceLabel("  2024  ")).toBe("2024");
    expect(formatCarChoiceLabel(7)).toBe("7");
    expect(formatCarChoiceLabel("\u0000")).toBeNull();
    expect(formatCarChoiceLabel({ value: "6" })).toBeNull();
  });
  it("matches the published model-year offsets and current-year ceiling", () => {
    expect(sourceRegistrationYearOptions(2024, 2026)).toEqual([
      2026, 2025, 2024, 2023,
    ]);
    expect(sourceRegistrationYearOptions(2026, 2026)).toEqual([2026, 2025]);
    expect(sourceRegistrationYearOptions(2027, 2026)).toEqual([2026]);
    expect(sourceRegistrationYearOptions(2010, 2026)).toEqual([
      2012, 2011, 2010, 2009,
    ]);
    expect(sourceRegistrationYearOptions(null, 2026)).toEqual([2026, 2025]);
    expect(sourceRegistrationYearOptions("unknown", 2026)).toEqual([]);
  });
});
