import { describe, expect, it } from "vitest";
import {
  CarCatalogError,
  CarVehicleCatalogClient,
  catalogRequestUrl,
  normalizeCatalogOptions,
  normalizeModelProps,
  type CarCatalogFetcher,
  type CarCatalogOption,
} from "./car-vehicle-catalog";

function fakeResponse(payload: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  } as Response;
}

function option(id: string, name: string): CarCatalogOption {
  return { id, name, label: name };
}

describe("public car catalog normalization", () => {
  it("keeps source IDs, labels, grouping, popularity, and counts without inventing values", () => {
    expect(
      normalizeCatalogOptions([
        { id: 775, name: "Land Cruiser", group: "Land Cruiser", count: 12 },
        { id: "0775", name: "duplicate id" },
        { id: "", name: "invalid" },
        { id: "p", name: "Patrol", popular: true },
      ])
    ).toEqual([
      {
        id: "775",
        name: "Land Cruiser",
        label: "Land Cruiser",
        group: "Land Cruiser",
        count: 12,
      },
      {
        id: "0775",
        name: "duplicate id",
        label: "duplicate id",
      },
      { id: "p", name: "Patrol", label: "Patrol", popular: true },
    ]);
  });

  it("normalizes model properties only when at least one option array is observed", () => {
    expect(
      normalizeModelProps({
        modelYears: [{ id: 2025, name: "2025" }],
        seats: [{ id: "7", name: "7" }],
        cylinders: [],
      })
    ).toEqual({
      modelYears: [{ id: "2025", name: "2025", label: "2025" }],
      seats: [{ id: "7", name: "7", label: "7" }],
      cylinders: [],
    });
    expect(normalizeModelProps({ modelYears: [], seats: [], cylinders: [] })).toBeNull();
    expect(normalizeModelProps(null)).toBeNull();
  });
});

describe("read-only car catalog client", () => {
  it("allowlists endpoint queries, derives IDs from returned options, and caches successful GETs", async () => {
    const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const payloads: Record<string, unknown> = {
      "/makes": [{ id: "0775", name: "Toyota", popular: true }],
      "/models?makeId=0775": [
        { id: "775039", name: "Land Cruiser", group: "Land Cruiser", count: 12 },
      ],
      "/model-years?modelId=775039": [{ id: "2025", name: "2025" }],
      "/model-seats?modelId=775039&modelYear=2025": [{ id: "7", name: "7" }],
      "/model-cylinders?modelId=775039&modelYear=2025&seatsId=7": [
        { id: "4", name: "4" },
      ],
    };
    const fetcher: CarCatalogFetcher = async (input, init) => {
      calls.push({ input, init });
      const url = new URL(String(input));
      const key = `${url.pathname.replace("/api/v3", "")}${url.search}`;
      return fakeResponse(payloads[key]);
    };
    const client = new CarVehicleCatalogClient({
      baseUrl: "https://qic.online/api/v3",
      fetcher,
    });

    const makes = await client.getMakes();
    await client.getMakes();
    const models = await client.getModels(makes[0]);
    const years = await client.getModelYears(models[0]);
    const seats = await client.getSeats(models[0], years[0]);
    await client.getCylinders(models[0], years[0], seats[0]);

    expect(calls).toHaveLength(5);
    expect(calls.every(call => call.init?.method === "GET")).toBe(true);
    expect(calls.every(call => call.init?.mode === "cors")).toBe(true);
    expect(calls.every(call => call.init?.credentials === "omit")).toBe(true);
    expect(calls.every(call => !call.init?.headers && !call.init?.body)).toBe(true);
    expect(String(calls[1].input)).toContain("/models?makeId=0775");
    expect(String(calls[4].input)).toContain("seatsId=7");
  });

  it("rejects IDs that were not returned by an earlier catalog response", async () => {
    const fetcher: CarCatalogFetcher = async () => fakeResponse([]);
    const client = new CarVehicleCatalogClient({ fetcher });
    await expect(client.getModels(option("not-returned", "Toyota"))).rejects.toMatchObject({
      kind: "unvalidated-option",
    });
  });

  it("does not retain failed requests in memory", async () => {
    let attempts = 0;
    const fetcher: CarCatalogFetcher = async () => {
      attempts += 1;
      return fakeResponse({ unexpected: true });
    };
    const client = new CarVehicleCatalogClient({ fetcher });
    await expect(client.getMakes()).rejects.toMatchObject({ kind: "invalid-response" });
    await expect(client.getMakes()).rejects.toMatchObject({ kind: "invalid-response" });
    expect(attempts).toBe(2);
  });

  it("creates only the documented allowlisted URLs", () => {
    expect(catalogRequestUrl("makes")).toBe("https://qic.online/api/v3/makes");
    expect(catalogRequestUrl("models", { makeId: "0775" })).toBe(
      "https://qic.online/api/v3/models?makeId=0775"
    );
    expect(() => catalogRequestUrl("models", { makeId: "free text" })).not.toThrow();
    expect(() =>
      catalogRequestUrl("models", { makeId: "0775", unexpected: "no" })
    ).toThrow(CarCatalogError);
  });
});
