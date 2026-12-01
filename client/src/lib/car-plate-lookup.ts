export type CarLookupChoice = { id: string; label: string };

export type CarLookupResult = {
  vin: string;
  make: CarLookupChoice | null;
  model: CarLookupChoice | null;
  modelYear: CarLookupChoice | null;
  seats: CarLookupChoice | null;
  cylinders: CarLookupChoice | null;
};

const API = "/api/v3";

export function normalizePlateNumber(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\s\u200e\u200f-]/g, "")
    .toLocaleUpperCase()
    .slice(0, 8);
}

export function isValidPlateNumber(value: string): boolean {
  return /^[A-Z0-9]{1,8}$/.test(value);
}

function choice(id: unknown, label: unknown): CarLookupChoice | null {
  const value = id == null ? "" : String(id).trim();
  if (!value) return null;
  const text = label == null ? "" : String(label).trim();
  return { id: value, label: text || value };
}

async function post(path: string, body: unknown, locale: string): Promise<any> {
  const response = await fetch(API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Language: locale },
    credentials: "omit",
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

export async function lookupVehicle(input: {
  vin?: string | null;
  plate?: string | null;
  locale: string;
}): Promise<CarLookupResult> {
  let vin = input.vin ? input.vin.trim().toLocaleUpperCase() : null;
  if (!vin && input.plate) {
    const found = await post("/get-vin", { plateNumber: input.plate }, input.locale);
    const value = found && (found.vin ?? found.VIN ?? found.data?.vin);
    vin = typeof value === "string" && value.trim() ? value.trim().toLocaleUpperCase() : null;
  }
  if (!vin) throw new Error("vin-not-found");
  const payload = await post("/vehicle-props", { vin }, input.locale);
  const props = payload?.vehicleProps ?? payload?.data?.vehicleProps ?? payload;
  return {
    vin,
    make: choice(props?.makeId, props?.makeName),
    model: choice(props?.modelId, props?.modelName),
    modelYear: choice(props?.modelYear, props?.modelYear),
    seats: choice(props?.seatsId, props?.seatsName),
    cylinders: choice(props?.cylindersId, props?.cylindersName),
  };
}
