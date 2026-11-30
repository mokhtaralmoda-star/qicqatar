import { describe, expect, it } from "vitest";
import {
  bodyClassFromVehicleTypeIndex,
  carValueBounds,
  clampCarValue,
  comprehensiveTariffs,
  estimateCarValue,
  formatQar,
  quoteCarPlans,
  splitInstallments,
  tplAnnual,
  tplPlusAnnual,
  type CarPriceInput,
} from "./car-market-price";
const car = (over: Partial<CarPriceInput> = {}): CarPriceInput => ({
  make: "Toyota",
  model: null,
  modelYear: 2026,
  cylinders: 4,
  seats: 5,
  body: "standard",
  vehicleTypeIndex: 1,
  currentYear: 2026,
  ...over,
});
/**
 * Real qic.online quotes, recorded 2026-11-28 through the public flow with dummy data
 * (reference/v89-original-quotes.jsonl). type = vehicle-type dropdown index.
 */
const REAL: Array<{
  make: string;
  model: string;
  year: number;
  cyl: number;
  type: number;
  value: number;
  tpl: number;
  tplPlus: number;
  comp: Array<[number, number]> | null;
}> = [
  {
    make: "Nissan",
    model: "Sunny",
    year: 2026,
    cyl: 4,
    type: 1,
    value: 62800,
    tpl: 400,
    tplPlus: 1000,
    comp: [
      [0, 3128],
      [500, 2852],
      [1500, 2575],
    ],
  },
  {
    make: "Toyota",
    model: "Camry",
    year: 2026,
    cyl: 4,
    type: 1,
    value: 138300,
    tpl: 400,
    tplPlus: 1000,
    comp: [
      [0, 2691],
      [500, 2489],
      [1500, 2287],
    ],
  },
  {
    make: "Toyota",
    model: "Camry",
    year: 2026,
    cyl: 4,
    type: 0,
    value: 138300,
    tpl: 500,
    tplPlus: 1100,
    comp: [
      [0, 2327],
      [500, 2156],
      [1500, 2075],
    ],
  },
  {
    make: "Toyota",
    model: "Corolla",
    year: 2026,
    cyl: 4,
    type: 1,
    value: 85900,
    tpl: 400,
    tplPlus: 1000,
    comp: [
      [0, 2114],
      [500, 1960],
      [1500, 1805],
    ],
  },
  {
    make: "Hyundai",
    model: "Tucson",
    year: 2026,
    cyl: 4,
    type: 2,
    value: 117600,
    tpl: 500,
    tplPlus: 1100,
    comp: [
      [0, 2550],
      [500, 2353],
      [1500, 2157],
    ],
  },
  {
    make: "Toyota",
    model: "Hilux",
    year: 2026,
    cyl: 4,
    type: 3,
    value: 121200,
    tpl: 750,
    tplPlus: 1350,
    comp: [
      [0, 2695],
      [500, 2503],
      [1500, 2310],
    ],
  },
  {
    make: "Toyota",
    model: "Hilux",
    year: 2026,
    cyl: 4,
    type: 4,
    value: 121200,
    tpl: 850,
    tplPlus: 1450,
    comp: [
      [0, 2695],
      [500, 2503],
      [1500, 2310],
    ],
  },
  {
    make: "Toyota",
    model: "Land Cruiser",
    year: 2026,
    cyl: 6,
    type: 2,
    value: 250300,
    tpl: 600,
    tplPlus: 1200,
    comp: [
      [0, 4909],
      [500, 4508],
      [1500, 4107],
    ],
  },
  {
    make: "Nissan",
    model: "Patrol",
    year: 2026,
    cyl: 6,
    type: 2,
    value: 217600,
    tpl: 600,
    tplPlus: 1200,
    comp: [
      [0, 3742],
      [500, 3465],
      [1500, 3264],
    ],
  },
  {
    make: "BMW",
    model: "X5",
    year: 2026,
    cyl: 6,
    type: 2,
    value: 517200,
    tpl: 600,
    tplPlus: 1200,
    comp: [
      [0, 10082],
      [500, 9162],
      [1500, 8243],
    ],
  },
  {
    make: "Chevrolet",
    model: "Tahoe",
    year: 2026,
    cyl: 8,
    type: 2,
    value: 288000,
    tpl: 800,
    tplPlus: 1400,
    comp: [[0, 4320]],
  },
  {
    make: "Nissan",
    model: "Tiida",
    year: 2011,
    cyl: 4,
    type: 1,
    value: 9600,
    tpl: 400,
    tplPlus: 1000,
    comp: null,
  },
  {
    make: "Toyota",
    model: "Camry",
    year: 2024,
    cyl: 4,
    type: 1,
    value: 165000,
    tpl: 400,
    tplPlus: 1000,
    comp: null,
  },
];
const body = (type: number) => bodyClassFromVehicleTypeIndex(type);
describe("car price model calibrated on the real qic.online quotes", () => {
  REAL.forEach(row => {
    const name = `${row.make} ${row.model} ${row.year} (type ${row.type})`;
    const input = car({
      make: row.make,
      model: row.model,
      modelYear: row.year,
      cylinders: row.cyl,
      body: body(row.type),
      vehicleTypeIndex: row.type,
    });
    it(`${name}: TPL and TPL Plus match exactly`, () => {
      expect(tplAnnual(input)).toBe(row.tpl);
      expect(tplPlusAnnual(input)).toBe(row.tplPlus);
    });
    it(`${name}: comprehensive availability and prices`, () => {
      const quote = quoteCarPlans(input);
      expect(quote.comprehensive.available).toBe(true);
      if (!row.comp) {
        // not quoted by the source: estimated, loaded for age, never below the floor
        expect(quote.comprehensive.cheapest.annual).toBeGreaterThanOrEqual(
          1100
        );
        return;
      }
      // car value is the measured market value
      expect(quote.carValue).toBe(row.value);
      const byDeductible = new Map(
        quote.comprehensive.tariffs.map(t => [t.deductible, t.annual])
      );
      expect(byDeductible.size).toBe(row.comp.length);
      row.comp.forEach(([deductible, annual]) => {
        const got = byDeductible.get(deductible) as number;
        // no-excess price: exact for the measured body type, within 0.6% for crossover
        // and pickup variants; excess discounts are an approximation (within 5.5%)
        const tolerance = deductible === 0 ? 0.006 : 0.055;
        expect(Math.abs(got - annual) / annual).toBeLessThan(tolerance);
      });
    });
  });
  it("coins are 20 for TPL and TPL Plus and 50 for comprehensive", () => {
    const quote = quoteCarPlans(car());
    expect(quote.tpl.coins).toBe(20);
    expect(quote.tplPlus.coins).toBe(20);
    expect(quote.comprehensive.coins).toBe(50);
  });
  it("shows comprehensive for every model year, loading older cars", () => {
    const fresh = quoteCarPlans(car({ make: "Toyota", model: "Camry" }));
    const old = quoteCarPlans(
      car({ make: "Toyota", model: "Camry", modelYear: 2016 })
    );
    expect(old.comprehensive.available).toBe(true);
    expect(old.comprehensive.tariffs.length).toBeGreaterThan(0);
    const rate = (q: typeof fresh) =>
      (q.comprehensive.tariffs.find(t => t.deductible === 0)?.annual ?? 0) /
      q.carValue;
    expect(rate(old)).toBeGreaterThan(rate(fresh));
  });
  it("floors cheap old cars at QAR 1,100 and keeps the lowest excess at that price", () => {
    const tiida = quoteCarPlans(
      car({ make: "Nissan", model: "Tiida", modelYear: 2011 })
    );
    expect(tiida.comprehensive.cheapest.annual).toBe(1100);
    const floor = tiida.comprehensive.tariffs.filter(t => t.annual === 1100);
    expect(floor).toHaveLength(1);
  });
  it("uses 80% and 120% of the market value as the car value range", () => {
    expect(carValueBounds(62800)).toEqual({
      min: 50200,
      medium: 62800,
      max: 75400,
    });
    expect(clampCarValue(1, carValueBounds(62800))).toBe(50200);
    expect(clampCarValue(99999999, carValueBounds(62800))).toBe(75400);
    expect(clampCarValue(60000.4, carValueBounds(62800))).toBe(60000);
  });
  it("orders tariffs by price with the highest excess first and never repeats a price", () => {
    const tariffs = comprehensiveTariffs(
      car({ make: "Toyota", model: "Camry" }),
      138300
    );
    expect(tariffs.map(t => t.deductible)).toEqual([1500, 500, 0]);
    for (let i = 1; i < tariffs.length; i += 1)
      expect(tariffs[i].annual).toBeGreaterThan(tariffs[i - 1].annual);
  });
  it("scales the comprehensive price with the chosen car value", () => {
    const low = quoteCarPlans(
      car({ make: "Toyota", model: "Camry", carValue: 110640 })
    );
    const high = quoteCarPlans(
      car({ make: "Toyota", model: "Camry", carValue: 165960 })
    );
    expect(high.comprehensive.cheapest.annual).toBeGreaterThan(
      low.comprehensive.cheapest.annual
    );
  });
  it("prices an unmeasured model with the median rate and a segment value", () => {
    const quote = quoteCarPlans(car({ make: "Kia", model: "Rio" }));
    expect(quote.carValue).toBe(85000);
    expect(
      quote.comprehensive.tariffs.find(t => t.deductible === 0)?.annual
    ).toBe(2040);
  });
  it("estimates lower values for older cars and never below 3,000", () => {
    const newer = estimateCarValue(car({ make: "Nissan", model: "Sunny" }));
    const older = estimateCarValue(
      car({ make: "Nissan", model: "Sunny", modelYear: 2012 })
    );
    expect(newer).toBeGreaterThan(older);
    expect(estimateCarValue(car({ modelYear: 1980 }))).toBeGreaterThanOrEqual(
      3000
    );
  });
  it("splits installments into 12 payments that add up to the annual price", () => {
    const parts = splitInstallments(2691);
    expect(parts.monthly).toBe(224);
    expect(parts.today + parts.monthly * parts.payments).toBe(2691);
    expect(parts.payments).toBe(11);
  });
  it("maps the vehicle-type dropdown position to a body class", () => {
    expect(bodyClassFromVehicleTypeIndex(0)).toBe("suv");
    expect(bodyClassFromVehicleTypeIndex(1)).toBe("standard");
    expect(bodyClassFromVehicleTypeIndex(2)).toBe("suv");
    expect(bodyClassFromVehicleTypeIndex(6)).toBe("sport");
    expect(bodyClassFromVehicleTypeIndex(8)).toBe("commercial");
    expect(bodyClassFromVehicleTypeIndex(null)).toBe("standard");
  });
  it("formats QAR with thousands separators", () => {
    expect(formatQar(54200)).toBe("54,200");
  });
});
