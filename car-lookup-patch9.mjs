import fs from "node:fs";
const file = "client/src/lib/car-plate-lookup.ts";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

const qidFrom = `  let qid: string | null = null;
  if (input.plate) {
    try {
      const owner = await post("/form/plate-qid", { plateNumber: input.plate }, input.locale);
      const value = owner?.qid ?? owner?.civilId ?? owner?.plateQid ?? owner?.data?.qid;
      qid = value == null ? null : String(value).trim() || null;
    } catch {
      /* qid stays empty */
    }
  }`;

const qidTo = `  const pickQid = (payload: any): string | null => {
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
  }`;

if (!s.includes(qidFrom)) throw new Error("ANCHOR qid");
s = s.replace(qidFrom, qidTo);

const namesFrom = `  return {
    vin,
    make: choice(props?.makeId, props?.makeName),`;
const namesTo = `  const idName = async (path: string, id: unknown): Promise<string | null> => {
    if (id == null || String(id).trim() === "") return null;
    try {
      const list = await get(path);
      if (!Array.isArray(list)) return null;
      const match = list.find((item: any) => String(item?.id) === String(id));
      const name = match?.name ?? match?.label;
      return name == null ? null : String(name).trim() || null;
    } catch {
      return null;
    }
  };

  const modelId = props?.modelId;
  const modelYear = props?.modelYear;
  const [seatsName, cylindersName] = await Promise.all([
    modelId && modelYear
      ? idName(
          "/model-seats?modelId=" +
            encodeURIComponent(String(modelId)) +
            "&modelYear=" +
            encodeURIComponent(String(modelYear)),
          props?.seatsId
        )
      : Promise.resolve(null),
    modelId && modelYear && props?.seatsId
      ? idName(
          "/model-cylinders?modelId=" +
            encodeURIComponent(String(modelId)) +
            "&modelYear=" +
            encodeURIComponent(String(modelYear)) +
            "&seatsId=" +
            encodeURIComponent(String(props.seatsId)),
          props?.cylindersId
        )
      : Promise.resolve(null),
  ]);

  return {
    vin,
    make: choice(props?.makeId, props?.makeName),`;

if (!s.includes(namesFrom)) throw new Error("ANCHOR names");
s = s.replace(namesFrom, namesTo);

s = s.replace(`    seats: choice(props?.seatsId, props?.seatsName),
    cylinders: choice(props?.cylindersId, props?.cylindersName),`,
`    seats: choice(props?.seatsId, seatsName),
    cylinders: choice(props?.cylindersId, cylindersName),`);

fs.writeFileSync(file, s, "utf8");
console.log("lookup improved");
