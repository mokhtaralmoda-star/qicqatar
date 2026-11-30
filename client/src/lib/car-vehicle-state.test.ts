import { beforeEach, describe, expect, it } from "vitest";
import {
  clearCarPublicVehicleSelection,
  emptyCarPublicVehicleSelection,
  getCarPublicVehicleSelection,
  hasCarPublicVehicleSelection,
  setCarPublicVehicleSelection,
  toCarPublicVehicleChoice,
} from "./car-vehicle-state";

describe("public car vehicle context", () => {
  beforeEach(() => clearCarPublicVehicleSelection());

  it("normalizes catalog choices without accepting empty or control-text values", () => {
    expect(toCarPublicVehicleChoice({ id: 775, name: "Toyota" })).toEqual({
      id: "775",
      label: "Toyota",
    });
    expect(toCarPublicVehicleChoice({ id: "", label: "Toyota" })).toBeNull();
    expect(toCarPublicVehicleChoice({ id: "x", label: "\u0000" })).toBeNull();
  });

  it("stores only the five public catalog-backed choices in memory", () => {
    setCarPublicVehicleSelection({
      make: { id: "make-1", label: "Toyota" },
      model: { id: "model-1", label: "Land Cruiser" },
      modelYear: { id: "2024", label: "2024" },
      seats: { id: "7", label: "7" },
      cylinders: { id: "6", label: "6" },
    });

    expect(getCarPublicVehicleSelection()).toEqual({
      make: { id: "make-1", label: "Toyota" },
      model: { id: "model-1", label: "Land Cruiser" },
      modelYear: { id: "2024", label: "2024" },
      seats: { id: "7", label: "7" },
      cylinders: { id: "6", label: "6" },
    });
    expect(hasCarPublicVehicleSelection()).toBe(true);
  });

  it("returns copies and clears without localStorage or user-field state", () => {
    const empty = emptyCarPublicVehicleSelection();
    setCarPublicVehicleSelection({ make: { id: "m", label: "Make" } });
    const first = getCarPublicVehicleSelection();
    first.make!.label = "mutated outside store";
    expect(getCarPublicVehicleSelection().make?.label).toBe("Make");

    clearCarPublicVehicleSelection();
    expect(getCarPublicVehicleSelection()).toEqual(empty);
    expect(hasCarPublicVehicleSelection()).toBe(false);
  });
});
