import fs from "node:fs";

const apiPath = "client/src/lib/car-plate-lookup.ts";
let a = fs.readFileSync(apiPath, "utf8").replace(/\r\n/g, "\n");
if (!a.includes("userId: 0")) {
  const before = `post("/get-vin", { plateNumber: input.plate }, input.locale)`;
  if (!a.includes(before)) throw new Error("ANCHOR get-vin");
  a = a.replace(before, `post("/get-vin", { plateNumber: input.plate, userId: 0 }, input.locale)`);
  fs.writeFileSync(apiPath, a, "utf8");
  console.log("+ userId");
}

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
    const raw = (fields.plate ?? "").replace(/\\s+/g, "").toLocaleUpperCase();
    const vin = fields.vin
      ? fields.vin.trim().toLocaleUpperCase()
      : raw.length >= 15
        ? raw
        : null;
    const plate = vin ? null : normalizePlateNumber(raw);
    const shown = plate ?? vin ?? "-";
    const missMessage = () =>
      context.locale === "ar"
        ? \`لم نجد سيارة مسجلة برقم \${shown}. صحّح الرقم أو أكمل البيانات يدوياً.\`
        : \`No vehicle found for \${shown}. Fix the number or fill the data manually.\`;
    if (!plate && !vin) {
      setCarVehicleExtras(extras);
      setCarVehicleNotice(missMessage());
      context.navigate(detailsPath);
      return;
    }
    try {
      const result = await lookupVehicle({ vin, plate, locale: context.locale });
      if (cleaned) return;
      if (!result.make || !result.model) {
        setCarVehicleExtras(extras);
        setCarVehicleNotice(missMessage());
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
    } catch (error) {
      if (cleaned) return;
      setCarVehicleExtras(extras);
      const reason = error instanceof Error ? error.message : "";
      setCarVehicleNotice(
        reason === "vin-not-found"
          ? missMessage()
          : copy[context.locale].lookupFailed
      );
      context.navigate(detailsPath);
    }
  };`;

s = s.slice(0, arrow) + replacement + s.slice(after);
fs.writeFileSync(p, s, "utf8");

const region = s.slice(start, start + 2600);
console.log("shows plate:", region.includes("shown"));
console.log("vin-not-found split:", region.includes('reason === "vin-not-found"'));
