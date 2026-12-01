export type CarLookupChoice = { id: string; label: string };

export type CarLookupResult = {
  vin: string;
  make: CarLookupChoice | null;
  model: CarLookupChoice | null;
  modelYear: CarLookupChoice | null;
  seats: CarLookupChoice | null;
  cylinders: CarLookupChoice | null;
  vehicleType: CarLookupChoice | null;
  registrationYear: string | null;
  qid: string | null;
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

async function get(path: string): Promise<any> {
  const response = await fetch(API + path, { credentials: "omit" });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

function ownerId(value: string | number | null | undefined): number | string {
  if (value === null || value === undefined) return 0;
  const text = String(value).trim();
  if (!text) return 0;
  const numeric = Number(text);
  return Number.isFinite(numeric) ? numeric : text;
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
  userId?: string | number | null;
  locale: string;
}): Promise<CarLookupResult> {
  let vin = input.vin ? input.vin.trim().toLocaleUpperCase() : null;
  if (!vin && input.plate) {
    const found = await post(
      "/get-vin",
      {
        plateNumber: input.plate,
        userId: ownerId(input.userId),
      },
      input.locale
    );
    const value = found && (found.vin ?? found.VIN ?? found.data?.vin);
    vin = typeof value === "string" && value.trim() ? value.trim().toLocaleUpperCase() : null;
  }
  if (!vin) throw new Error("vin-not-found");
  const payload = await post("/vehicle-props", { vin }, input.locale);
  const props1 = payload?.vehicleProps ?? payload?.data?.vehicleProps ?? payload;
  let props: any = props1;
  if (props1 && props1.modelId) {
    try {
      const enriched = await post(
        "/vehicle-props",
        {
          vin,
          ...(props1.registrationYear != null
            ? { registrationYear: props1.registrationYear }
            : {}),
          ...(props1.modelYear != null ? { modelYear: props1.modelYear } : {}),
          ...(props1.makeId != null ? { makeId: props1.makeId } : {}),
          ...(props1.modelId != null ? { modelId: props1.modelId } : {}),
          ...(props1.vehicleTypeId != null
            ? { vehicleTypeId: props1.vehicleTypeId }
            : {}),
        },
        input.locale
      );
      const second =
        enriched?.vehicleProps ?? enriched?.data?.vehicleProps ?? enriched;
      if (second && typeof second === "object") props = { ...props1, ...second };
    } catch {
      /* keep the first response */
    }
  }

  let vehicleType: CarLookupChoice | null = null;
  if (props?.modelId) {
    try {
      const types = await get(
        "/vehicle-types?modelId=" + encodeURIComponent(String(props.modelId))
      );
      if (Array.isArray(types)) {
        const match = types.find(
          (item: any) => String(item?.id) === String(props.vehicleTypeId)
        );
        if (match)
          vehicleType = choice(
            match.id,
            input.locale === "ar"
              ? (match.nameAr ?? match.name)
              : (match.nameEn ?? match.name)
          );
      }
    } catch {
      /* vehicle type stays empty */
    }
  }

  const pickQid = (payload: any): string | null => {
    const record = payload?.data ?? payload?.owner ?? payload ?? {};
    const value =
      record.qid ??
      record.civilId ??
      record.qidNumber ??
      record.ownerQid ??
      record.idNumber ??
      payload?.qid ??
      payload?.civilId;
    const clean = value == null ? "" : String(value).trim();
    return clean || null;
  };

  let qid: string | null = null;
  if (input.plate) {
    const bodies = [{ plateNumber: input.plate }, { plateNumber: input.plate, plate: input.plate }];
    for (const body of bodies) {
      try {
        const owner = await post("/form/plate-qid", body, input.locale);
        qid = pickQid(owner);
        if (qid) break;
      } catch {
        /* try the next shape */
      }
    }
    if (!qid) qid = pickQid(props);
  }

  const registrationYear =
    props?.registrationYear == null
      ? props?.modelYear == null
        ? null
        : String(props.modelYear)
      : String(props.registrationYear);

  let seatsName: string | null = null;
  let cylindersName: string | null = null;
  if (props?.modelId) {
    try {
      const mp = await get(
        "/model-props?modelId=" + encodeURIComponent(String(props.modelId))
      );
      const findName = (list: any, id: unknown): string | null => {
        if (!Array.isArray(list) || id == null) return null;
        const hit = list.find((item: any) => String(item?.id) === String(id));
        const name = hit?.name ?? hit?.label;
        return name == null ? null : String(name).trim() || null;
      };
      seatsName = findName(mp?.seats, props?.seatsId);
      cylindersName = findName(mp?.cylinders, props?.cylindersId);
    } catch {
      /* names stay empty */
    }
  }

  return {
    vin,
    make: choice(props?.makeId, props?.makeName),
    model: choice(props?.modelId, props?.modelName),
    modelYear: choice(props?.modelYear, props?.modelYear),
    seats: seatsName ? choice(props?.seatsId, seatsName) : null,
    cylinders: cylindersName ? choice(props?.cylindersId, cylindersName) : null,
    vehicleType,
    registrationYear,
    qid,
  };
}
