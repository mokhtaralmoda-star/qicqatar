import fs from "node:fs";
const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const old = `      setCarVehicleExtras({
        vehicleTypeLabel: result.vehicleType?.label ?? null,
        registrationYear: result.registrationYear,
        qid: result.qid,
      });`;
if (!s.includes(old)) throw new Error("ANCHOR manual extras");
s = s.replace(
  old,
  `      setCarVehicleExtras({
        vehicleTypeLabel: result.vehicleType?.label ?? null,
        registrationYear: result.registrationYear,
        qid: result.qid,
        vin: result.vin ?? (isVin ? vin : null),
        seats: result.seats?.label ?? null,
        cylinders: result.cylinders?.label ?? null,
      });`
);
fs.writeFileSync(p, s, "utf8");
console.log("ok:", s.includes("vin: result.vin ?? (isVin ? vin : null)"));
