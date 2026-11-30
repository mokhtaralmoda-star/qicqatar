import { describe, expect, it } from "vitest";
import {
  continueButton,
  defaultCatalogOption,
  initializeLocalVinInput,
  isValidVin,
  modelOptionsForMake,
  normalizeVehicleCatalog,
  normalizeVin,
  sourcePanelSlugs,
  validateVin,
  vehicleCatalogKey,
  vehicleOptionsFor,
  type CarVehicleSelection,
} from "./car-vehicle-controls";

const emptySelection = (): CarVehicleSelection => ({
  make: null,
  model: null,
  modelYear: null,
  seats: null,
  cylinders: null,
});

describe("local car VIN rules", () => {
  it("normalizes case and harmless spacing without decoding the value", () => {
    expect(normalizeVin("1hg cm82633a004352")).toBe("1HGCM82633A004352");
    expect(isValidVin("1hg cm82633a004352")).toBe(true);
  });

  it("requires exactly 17 characters, letters and digits, and excludes I/O/Q", () => {
    expect(validateVin("").reason).toBe("empty");
    expect(validateVin("1HGCM82633A00435").reason).toBe("length");
    expect(validateVin("1HGCM82633A00435I").reason).toBe("characters");
    expect(validateVin("1HGCM82633A00435Q").reason).toBe("characters");
    expect(validateVin("12345678901234567").reason).toBe("letters-and-digits");
    expect(validateVin("ABCDEFGHJKLMNPRST").reason).toBe("letters-and-digits");
    expect(validateVin("1HGCM82633A004352").valid).toBe(true);
  });
});

describe("local car vehicle catalog dependencies", () => {
  const catalog = normalizeVehicleCatalog({
    makes: [{ label: "Toyota", group: "الأكثر شيوعًا" }, { label: "Nissan" }],
    models: {
      Toyota: ["Land Cruiser Prado", "Fortuner"],
      Nissan: ["Patrol"],
    },
    modelGroups: {
      Toyota: [
        {
          label: "Land Cruiser",
          count: 12,
          models: ["Land Cruiser", "Land Cruiser Prado"],
        },
        { label: "Direct models", children: ["Fortuner"] },
      ],
    },
    years: {
      "Toyota|Land Cruiser Prado": ["2024", "2025"],
    },
    seats: {
      "Toyota|Land Cruiser Prado|2025": ["5", "7"],
    },
    cylinders: {
      "Toyota|Land Cruiser Prado|2025|7": ["4", "6"],
    },
  });

  it("keeps grouped model labels separate from counts", () => {
    expect(catalog).not.toBeNull();
    const options = modelOptionsForMake(catalog!, "Toyota");
    expect(options).toEqual([
      { label: "Land Cruiser", group: "Land Cruiser", count: 12 },
      { label: "Land Cruiser Prado", group: "Land Cruiser", count: 12 },
      { label: "Fortuner", group: "Direct models" },
    ]);
    expect(options.map(option => option.label)).not.toContain(
      "Land Cruiser (12)"
    );
  });

  it("uses the observed make/model/year/seats dependency key shapes", () => {
    const selection: CarVehicleSelection = {
      make: "Toyota",
      model: "Land Cruiser Prado",
      modelYear: "2025",
      seats: "7",
      cylinders: null,
    };
    expect(vehicleCatalogKey("model", selection)).toBe("Toyota");
    expect(vehicleCatalogKey("modelYear", selection)).toBe(
      "Toyota|Land Cruiser Prado"
    );
    expect(vehicleCatalogKey("seats", selection)).toBe(
      "Toyota|Land Cruiser Prado|2025"
    );
    expect(vehicleCatalogKey("cylinders", selection)).toBe(
      "Toyota|Land Cruiser Prado|2025|7"
    );
  });

  it("returns only catalog values at each dependency level", () => {
    expect(catalog).not.toBeNull();
    const selection = emptySelection();
    expect(vehicleOptionsFor(catalog, "make", selection)).toEqual([
      "Toyota",
      "Nissan",
    ]);
    selection.make = "Toyota";
    expect(vehicleOptionsFor(catalog, "model", selection)).toEqual([
      "Land Cruiser",
      "Land Cruiser Prado",
      "Fortuner",
    ]);
    selection.model = "Land Cruiser Prado";
    selection.modelYear = "2025";
    expect(vehicleOptionsFor(catalog, "seats", selection)).toEqual(["5", "7"]);
    selection.seats = "7";
    expect(vehicleOptionsFor(catalog, "cylinders", selection)).toEqual([
      "4",
      "6",
    ]);
  });

  it("does not invent options when the catalog is absent or malformed", () => {
    expect(normalizeVehicleCatalog(null)).toBeNull();
    expect(normalizeVehicleCatalog({ makes: [] })).toBeNull();
    expect(vehicleOptionsFor(null, "make", emptySelection())).toEqual([]);
  });

  it("reproduces model-props defaults without requiring extra user selections", () => {
    // No invented 7-seat / 6-cylinder fallback: without a popular flag the
    // source leaves the value empty unless there is exactly one option.
    expect(
      defaultCatalogOption("seats", [
        { id: "2", name: "2", label: "2" },
        { id: "7", name: "7", label: "7" },
        { id: "9", name: "9", label: "9" },
      ])
    ).toBeNull();
    expect(
      defaultCatalogOption("cylinders", [
        { id: "1004", name: "4", label: "4" },
        { id: "1006", name: "6", label: "6" },
      ])
    ).toBeNull();
    expect(
      defaultCatalogOption("cylinders", [{ id: "1003", name: "3", label: "3" }])
    ).toMatchObject({ id: "1003", name: "3" });
    expect(
      defaultCatalogOption("seats", [
        { id: "8", name: "8", label: "8", popular: true },
        { id: "7", name: "7", label: "7" },
      ])
    ).toMatchObject({ id: "8", name: "8" });
  });
});

describe("local chassis wiring", () => {
  it("locates Continue inside the sanitized flow container without a form", () => {
    const continueElement = {
      matches: () => false,
      textContent: "Continue",
    } as unknown as HTMLButtonElement;
    const flow = {
      querySelectorAll: () => [continueElement],
    } as unknown as HTMLElement;
    const selectors: string[] = [];
    const target = {
      closest: (selector: string) => {
        selectors.push(selector);
        return flow;
      },
    } as unknown as Element;
    const scope = {
      contains: (candidate: unknown) => candidate === flow,
    } as unknown as HTMLElement;

    expect(continueButton(scope, target)).toBe(continueElement);
    expect(selectors).toEqual(["[data-original-flow-form], form"]);
  });

  it("initializes the automatic VIN input for local validation only", () => {
    const attributes = new Map<string, string>();
    const input = {
      disabled: true,
      readOnly: true,
      maxLength: 0,
      inputMode: "numeric",
      dir: "rtl",
      removeAttribute: (name: string) => attributes.delete(name),
      setAttribute: (name: string, value: string) =>
        attributes.set(name, value),
    } as unknown as HTMLInputElement;

    initializeLocalVinInput(input);

    expect(input.disabled).toBe(false);
    expect(input.readOnly).toBe(false);
    expect(input.maxLength).toBe(17);
    expect(input.inputMode).toBe("text");
    expect(input.dir).toBe("ltr");
    expect(attributes.get("autocomplete")).toBe("off");
    expect(attributes.get("data-private")).toBe("true");
    expect(attributes.get("data-local-car-vin")).toBe("true");
  });

  it("uses exact captured aliases for the model-year options panel", () => {
    expect(sourcePanelSlugs("modelYear")).toEqual(["year", "model-year"]);
    expect(sourcePanelSlugs("seats")).toEqual(["seats"]);
  });
});
