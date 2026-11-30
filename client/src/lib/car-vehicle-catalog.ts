export const CAR_CATALOG_API_BASE = "https://qic.online/api/v3";

export type CarCatalogOption = {
  id: string;
  name: string;
  label: string;
  popular?: boolean;
  group?: string;
  count?: number;
};

export type CarModelProps = {
  modelYears: CarCatalogOption[];
  seats: CarCatalogOption[];
  cylinders: CarCatalogOption[];
};

export type CarCatalogFetcher = (
  input: RequestInfo | URL,
  init?: RequestInit
) => Promise<Response>;

type CatalogEndpoint =
  | "makes"
  | "models"
  | "model-props"
  | "model-years"
  | "model-seats"
  | "model-cylinders";

type CatalogQuery = Readonly<Record<string, string>>;

type KnownOptionKind = "make" | "model" | "modelYear" | "seats" | "cylinders";

const ENDPOINTS: Record<
  CatalogEndpoint,
  { path: string; query: readonly string[] }
> = {
  makes: { path: "/makes", query: [] },
  models: { path: "/models", query: ["makeId"] },
  "model-props": { path: "/model-props", query: ["modelId"] },
  "model-years": { path: "/model-years", query: ["modelId"] },
  "model-seats": { path: "/model-seats", query: ["modelId", "modelYear"] },
  "model-cylinders": {
    path: "/model-cylinders",
    query: ["modelId", "modelYear", "seatsId"],
  },
};

const optionKinds: Record<KnownOptionKind, KnownOptionKind> = {
  make: "make",
  model: "model",
  modelYear: "modelYear",
  seats: "seats",
  cylinders: "cylinders",
};

export class CarCatalogError extends Error {
  readonly kind: "unvalidated-option" | "http" | "network" | "invalid-response";
  readonly endpoint?: CatalogEndpoint;

  constructor(
    message: string,
    kind: CarCatalogError["kind"],
    endpoint?: CatalogEndpoint
  ) {
    super(message);
    this.name = "CarCatalogError";
    this.kind = kind;
    this.endpoint = endpoint;
  }
}

function scalarId(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value !== "string") return null;
  const clean = value.trim();
  if (!clean || clean.length > 128 || /[\u0000-\u001f\u007f]/.test(clean))
    return null;
  return clean;
}

function optionName(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") {
    const name = String(value).trim();
    return name || null;
  }
  return null;
}

function optionFromUnknown(value: unknown): CarCatalogOption | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const id = scalarId(record.id);
  const name = optionName(record.name);
  if (!id || !name) return null;
  const group = optionName(record.group) ?? undefined;
  const count =
    typeof record.count === "number" && Number.isFinite(record.count)
      ? record.count
      : undefined;
  return {
    id,
    name,
    label: name,
    ...(typeof record.popular === "boolean" ? { popular: record.popular } : {}),
    ...(group ? { group } : {}),
    ...(count !== undefined ? { count } : {}),
  };
}

/** Normalize only response options; no fallback labels or IDs are generated. */
export function normalizeCatalogOptions(value: unknown): CarCatalogOption[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: CarCatalogOption[] = [];
  value.forEach(item => {
    const option = optionFromUnknown(item);
    if (!option || seen.has(option.id)) return;
    seen.add(option.id);
    result.push(option);
  });
  return result;
}

export function normalizeModelProps(value: unknown): CarModelProps | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const modelYears = normalizeCatalogOptions(record.modelYears);
  const seats = normalizeCatalogOptions(record.seats);
  const cylinders = normalizeCatalogOptions(record.cylinders);
  if (!modelYears.length && !seats.length && !cylinders.length) return null;
  return { modelYears, seats, cylinders };
}

function queryFor(
  endpoint: CatalogEndpoint,
  query: CatalogQuery
): URLSearchParams {
  const allowed = ENDPOINTS[endpoint].query;
  const keys = Object.keys(query);
  if (
    keys.length !== allowed.length ||
    keys.some(key => !allowed.includes(key)) ||
    allowed.some(key => !keys.includes(key))
  )
    throw new CarCatalogError(
      "Invalid catalog query shape",
      "invalid-response",
      endpoint
    );

  const params = new URLSearchParams();
  allowed.forEach(key => {
    const value = scalarId(query[key]);
    if (!value) {
      throw new CarCatalogError(
        "Catalog query values must be selected option IDs",
        "unvalidated-option",
        endpoint
      );
    }
    params.set(key, value);
  });
  return params;
}

export function catalogRequestUrl(
  endpoint: CatalogEndpoint,
  query: CatalogQuery = {},
  baseUrl = CAR_CATALOG_API_BASE
): string {
  const definition = ENDPOINTS[endpoint];
  const url = new URL(
    definition.path.replace(/^\/+/, ""),
    `${baseUrl.replace(/\/$/, "")}/`
  );
  const params = queryFor(endpoint, query);
  params.forEach((value, key) => url.searchParams.set(key, value));
  return url.toString();
}

function defaultFetcher(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  if (typeof fetch !== "function")
    return Promise.reject(
      new CarCatalogError("Fetch is unavailable", "network")
    );
  return fetch(input, init);
}

/**
 * Read-only public catalog adapter. It sends only GETs with IDs obtained from
 * successful catalog responses, uses no cookies or headers, and caches results
 * in memory for this page lifetime only.
 */
export class CarVehicleCatalogClient {
  private readonly baseUrl: string;
  private readonly fetcher: CarCatalogFetcher;
  private readonly cache = new Map<string, Promise<unknown>>();
  private readonly known = new Map<KnownOptionKind, Set<string>>(
    Object.keys(optionKinds).map(kind => [
      kind as KnownOptionKind,
      new Set<string>(),
    ])
  );

  constructor(options: { baseUrl?: string; fetcher?: CarCatalogFetcher } = {}) {
    this.baseUrl =
      options.baseUrl ??
      (typeof window !== "undefined"
        ? new URL("/api/vehicle-catalog", window.location.origin).toString()
        : CAR_CATALOG_API_BASE);
    this.fetcher = options.fetcher ?? defaultFetcher;
  }

  clearMemoryCache(): void {
    this.cache.clear();
    this.known.forEach(ids => ids.clear());
  }

  private remember(
    kind: KnownOptionKind,
    options: readonly CarCatalogOption[]
  ): void {
    const ids = this.known.get(kind);
    if (!ids) return;
    options.forEach(option => ids.add(option.id));
  }

  private requireKnown(
    kind: KnownOptionKind,
    option: CarCatalogOption
  ): string {
    const id = scalarId(option?.id);
    if (!id || !this.known.get(kind)?.has(id)) {
      throw new CarCatalogError(
        `The ${kind} option was not returned by this catalog client`,
        "unvalidated-option"
      );
    }
    return id;
  }

  private memo<T>(key: string, load: () => Promise<T>): Promise<T> {
    const existing = this.cache.get(key);
    if (existing) return existing as Promise<T>;
    const request = load().catch(error => {
      this.cache.delete(key);
      throw error;
    });
    this.cache.set(key, request);
    return request;
  }

  private async requestArray(
    endpoint: CatalogEndpoint,
    query: CatalogQuery,
    kind: KnownOptionKind
  ): Promise<CarCatalogOption[]> {
    const url = catalogRequestUrl(endpoint, query, this.baseUrl);
    return this.memo(`array:${url}`, async () => {
      let response: Response;
      try {
        response = await this.fetcher(url, {
          method: "GET",
          mode: "cors",
          credentials: "omit",
        });
      } catch (error) {
        if (error instanceof CarCatalogError) throw error;
        throw new CarCatalogError(
          `Catalog request failed for ${endpoint}`,
          "network",
          endpoint
        );
      }
      if (!response.ok)
        throw new CarCatalogError(
          `Catalog request returned HTTP ${response.status}`,
          "http",
          endpoint
        );
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new CarCatalogError(
          `Catalog response was not valid JSON for ${endpoint}`,
          "invalid-response",
          endpoint
        );
      }
      const options = normalizeCatalogOptions(payload);
      if (!Array.isArray(payload))
        throw new CarCatalogError(
          `Catalog response was not an option array for ${endpoint}`,
          "invalid-response",
          endpoint
        );
      this.remember(kind, options);
      return options;
    });
  }

  async getMakes(): Promise<CarCatalogOption[]> {
    return this.requestArray("makes", {}, "make");
  }

  async getModels(make: CarCatalogOption): Promise<CarCatalogOption[]> {
    const makeId = this.requireKnown("make", make);
    return this.requestArray("models", { makeId }, "model");
  }

  async getModelYears(model: CarCatalogOption): Promise<CarCatalogOption[]> {
    const modelId = this.requireKnown("model", model);
    return this.requestArray("model-years", { modelId }, "modelYear");
  }

  async getSeats(
    model: CarCatalogOption,
    modelYear: CarCatalogOption
  ): Promise<CarCatalogOption[]> {
    const modelId = this.requireKnown("model", model);
    const modelYearId = this.requireKnown("modelYear", modelYear);
    return this.requestArray(
      "model-seats",
      { modelId, modelYear: modelYearId },
      "seats"
    );
  }

  async getCylinders(
    model: CarCatalogOption,
    modelYear: CarCatalogOption,
    seats: CarCatalogOption
  ): Promise<CarCatalogOption[]> {
    const modelId = this.requireKnown("model", model);
    const modelYearId = this.requireKnown("modelYear", modelYear);
    const seatsId = this.requireKnown("seats", seats);
    return this.requestArray(
      "model-cylinders",
      { modelId, modelYear: modelYearId, seatsId },
      "cylinders"
    );
  }

  async getModelProps(model: CarCatalogOption): Promise<CarModelProps> {
    const modelId = this.requireKnown("model", model);
    const endpoint: CatalogEndpoint = "model-props";
    const url = catalogRequestUrl(endpoint, { modelId }, this.baseUrl);
    return this.memo(`props:${url}`, async () => {
      let response: Response;
      try {
        response = await this.fetcher(url, {
          method: "GET",
          mode: "cors",
          credentials: "omit",
        });
      } catch (error) {
        if (error instanceof CarCatalogError) throw error;
        throw new CarCatalogError(
          "Model properties request failed",
          "network",
          endpoint
        );
      }
      if (!response.ok)
        throw new CarCatalogError(
          `Catalog request returned HTTP ${response.status}`,
          "http",
          endpoint
        );
      let payload: unknown;
      try {
        payload = await response.json();
      } catch {
        throw new CarCatalogError(
          "Model properties response was not valid JSON",
          "invalid-response",
          endpoint
        );
      }
      const props = normalizeModelProps(payload);
      if (!props)
        throw new CarCatalogError(
          "Model properties response did not contain options",
          "invalid-response",
          endpoint
        );
      this.remember("modelYear", props.modelYears);
      this.remember("seats", props.seats);
      this.remember("cylinders", props.cylinders);
      return props;
    });
  }
}

export function createCarVehicleCatalogClient(options?: {
  baseUrl?: string;
  fetcher?: CarCatalogFetcher;
}): CarVehicleCatalogClient {
  return new CarVehicleCatalogClient(options);
}
