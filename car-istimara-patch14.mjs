import fs from "node:fs";
const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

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
    if (!fields.plate && !fields.vin) {
      setCarVehicleExtras(extras);
      context.navigate(detailsPath);
      return;
    }
    try {
      const result = await lookupVehicle({
        vin: fields.vin ?? null,
        plate: fields.vin ? null : fields.plate,
        locale: context.locale,
      });
      if (cleaned) return;
      if (result.make && result.model) {
        setCarPublicVehicleSelection({
          make: result.make,
          model: result.model,
          modelYear: result.modelYear,
          seats: result.seats,
          cylinders: result.cylinders,
        });
      }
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
      context.navigate(detailsPath);
    }
  };`;

s = s.slice(0, arrow) + replacement + s.slice(after);
fs.writeFileSync(p, s, "utf8");

const region = s.slice(start, start + 2200);
console.log("nav ok:", region.includes("more-details"));
console.log("old nav gone:", !region.includes("chassis-number"));
