import fs from "node:fs";
const file = "client/src/lib/car-plate-lookup.ts";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

const a1 = `  const payload = await post("/vehicle-props", { vin }, input.locale);
  const props = payload?.vehicleProps ?? payload?.data?.vehicleProps ?? payload;`;
const b1 = `  const payload = await post("/vehicle-props", { vin }, input.locale);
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
  }`;
if (!s.includes(a1)) throw new Error("ANCHOR 1");
s = s.replace(a1, b1);

const a2 = `        if (match) vehicleType = choice(match.id, match.name ?? match.label);`;
const b2 = `        if (match)
          vehicleType = choice(
            match.id,
            input.locale === "ar"
              ? (match.nameAr ?? match.name)
              : (match.nameEn ?? match.name)
          );`;
if (!s.includes(a2)) throw new Error("ANCHOR 2");
s = s.replace(a2, b2);

const start = s.indexOf(`  const idName = async (path: string, id: unknown): Promise<string | null> => {`);
const endMark = `  return {
    vin,
    make: choice(props?.makeId, props?.makeName),`;
const end = s.indexOf(endMark);
if (start === -1 || end === -1) throw new Error("ANCHOR 3");

const block = `  let seatsName: string | null = null;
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

`;

s = s.slice(0, start) + block + s.slice(end);

s = s.replace(`    seats: choice(props?.seatsId, seatsName),
    cylinders: choice(props?.cylindersId, cylindersName),`,
`    seats: seatsName ? choice(props?.seatsId, seatsName) : null,
    cylinders: cylindersName ? choice(props?.cylindersId, cylindersName) : null,`);

fs.writeFileSync(file, s, "utf8");
console.log("enriched lookup done");
