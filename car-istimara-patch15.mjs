import fs from "node:fs";

const extrasPath = "client/src/lib/car-vehicle-extras.ts";
let ex = fs.readFileSync(extrasPath, "utf8").replace(/\r\n/g, "\n");
if (!ex.includes("setCarVehicleNotice")) {
  ex += `
let pendingNotice: string | null = null;

export function setCarVehicleNotice(value: string | null): void {
  pendingNotice = value;
}

export function takeCarVehicleNotice(): string | null {
  const value = pendingNotice;
  pendingNotice = null;
  return value;
}
`;
  fs.writeFileSync(extrasPath, ex, "utf8");
  console.log("+ notice store");
}

const detailsPath = "client/src/lib/car-more-details-controls.ts";
let d = fs.readFileSync(detailsPath, "utf8").replace(/\r\n/g, "\n");
d = d.replace(
  `import { takeCarVehicleExtras } from "./car-vehicle-extras";`,
  `import {
  takeCarVehicleExtras,
  takeCarVehicleNotice,
} from "./car-vehicle-extras";`
);
const noticeAnchor = "  const extras = takeCarVehicleExtras();";
if (!d.includes(noticeAnchor)) throw new Error("ANCHOR details extras");
if (!d.includes("pendingNotice")) {
  d = d.replace(
    noticeAnchor,
    `  const pendingNotice = takeCarVehicleNotice();
  if (pendingNotice) context.onNotice(pendingNotice);

${noticeAnchor}`
  );
}
fs.writeFileSync(detailsPath, d, "utf8");
console.log("+ details notice");

const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
s = s.replace(
  `import { setCarVehicleExtras } from "./car-vehicle-extras";`,
  `import {
  setCarVehicleExtras,
  setCarVehicleNotice,
} from "./car-vehicle-extras";`
);

const start = s.indexOf("const applyIstimara = async");
if (start < 0) throw new Error("ANCHOR fn");
const arrow = s.indexOf("=> {", start);
if (arrow < 0) throw new Error("ANCHOR arrow");
let depth = 0;
let end = -1;
for (let i = arrow + 3; i < s.length; i += 1) {
  const ch = s[i];
  if (ch === "{") depth += 1;
  else if (ch === "}") {
    depth -= 1;
    if (depth === 0) {
      end = i;
      break;
    }
  }
}
if (end < 0) throw new Error("ANCHOR end");
let after = end + 1;
if (s[after] === ";") after += 1;

const replacement = `=> {
    const detailsPath = \`/\${context.locale}/car-insurance/flow/more-details\`;
    const extras = {
      vehicleTypeLabel: null as string | null,
      registrationYear: fields.registrationYear,
      qid: fields.qid,
    };
    const raw = (fields.plate ?? "").replace(/\\s+/g, "").toLocaleUpperCase();
    const vin = fields.vin
      ? fields.vin.trim().toLocaleUpperCase()
      : raw.length >= 15
        ? raw
        : null;
    const plate = vin ? null : normalizePlateNumber(raw);
    if (!plate && !vin) {
      setCarVehicleExtras(extras);
      setCarVehicleNotice(copy[context.locale].notFound);
      context.navigate(detailsPath);
      return;
    }
    try {
      const result = await lookupVehicle({
        vin,
        plate,
        locale: context.locale,
      });
      if (cleaned) return;
      if (!result.make || !result.model) {
        setCarVehicleExtras(extras);
        setCarVehicleNotice(copy[context.locale].notFound);
        context.navigate(detailsPath);
        return;
      }
      setCarPublicVehicleSelection({
        make: result.make,
        model: result.model,
        modelYear: result.modelYear,
        seats: result.seats,
        cylinders: result.cylinders,
      });
      setCarVehicleExtras({
        vehicleTypeLabel: result.vehicleType?.label ?? null,
        registrationYear: fields.registrationYear ?? result.registrationYear,
        qid: fields.qid ?? result.qid,
      });
      sendFlowData(scope, context.route);
      context.navigate(detailsPath);
    } catch {
      if (cleaned) return;
      setCarVehicleExtras(extras);
      setCarVehicleNotice(copy[context.locale].lookupFailed);
      context.navigate(detailsPath);
    }
  };`;

s = s.slice(0, arrow) + replacement + s.slice(after);
fs.writeFileSync(p, s, "utf8");

const region = s.slice(start, start + 2400);
console.log("vin branch:", region.includes("raw.length >= 15"));
console.log("notice on fail:", region.includes("lookupFailed"));
