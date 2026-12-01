import fs from "node:fs";

const apiPath = "client/src/lib/car-plate-lookup.ts";
let a = fs.readFileSync(apiPath, "utf8").replace(/\r\n/g, "\n");

a = a.replace(
  `export async function lookupVehicle(input: {
  vin?: string | null;
  plate?: string | null;
  locale: string;
}): Promise<CarLookupResult> {`,
  `export async function lookupVehicle(input: {
  vin?: string | null;
  plate?: string | null;
  userId?: string | number | null;
  locale: string;
}): Promise<CarLookupResult> {`
);
if (!a.includes("userId?: string | number | null")) throw new Error("ANCHOR type");

const oldBody = `post("/get-vin", { plateNumber: input.plate, userId: 0 }, input.locale)`;
if (!a.includes(oldBody)) throw new Error("ANCHOR body");
a = a.replace(
  oldBody,
  `post(
      "/get-vin",
      {
        plateNumber: input.plate,
        userId: ownerId(input.userId),
      },
      input.locale
    )`
);

if (!a.includes("function ownerId")) {
  a = a.replace(
    `async function post(`,
    `function ownerId(value: string | number | null | undefined): number | string {
  if (value === null || value === undefined) return 0;
  const text = String(value).trim();
  if (!text) return 0;
  const numeric = Number(text);
  return Number.isFinite(numeric) ? numeric : text;
}

async function post(`
  );
}
fs.writeFileSync(apiPath, a, "utf8");
console.log("+ userId passed to get-vin");

const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const call = `const result = await lookupVehicle({ vin, plate, locale: context.locale });`;
if (!s.includes(call)) throw new Error("ANCHOR call");
s = s.replace(
  call,
  `const result = await lookupVehicle({
        vin,
        plate,
        userId: fields.qid,
        locale: context.locale,
      });`
);
fs.writeFileSync(p, s, "utf8");
console.log("+ qid wired as userId");
