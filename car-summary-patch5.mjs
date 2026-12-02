import fs from "node:fs";

const c = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(c, "utf8").replace(/\r\n/g, "\n");
const old = `        setCarVehicleExtras({
          vehicleTypeLabel: result.vehicleType?.label ?? null,
          registrationYear: fields.registrationYear ?? result.registrationYear,
          qid: fields.qid ?? result.qid,
          plate,
          vin,
        });`;
if (!s.includes(old)) throw new Error("ANCHOR second extras");
s = s.replace(
  old,
  `        setCarVehicleExtras({
          vehicleTypeLabel: result.vehicleType?.label ?? null,
          registrationYear: fields.registrationYear ?? result.registrationYear,
          qid: fields.qid ?? result.qid,
          plate,
          vin,
          seats: fields.seats ?? result.seats?.label ?? null,
          cylinders: fields.cylinders ?? result.cylinders?.label ?? null,
        });`
);
fs.writeFileSync(c, s, "utf8");
console.log("controls:", s.includes("seats: fields.seats ?? result.seats?.label"));

const d = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(d, "utf8").replace(/\r\n/g, "\n");
m = m.replace(
  `    currentSeats = extras.seats ?? null;\n    currentCylinders = extras.cylinders ?? null;`,
  `    currentSeats = extras.seats ?? currentSeats;\n    currentCylinders = extras.cylinders ?? currentCylinders;`
);
fs.writeFileSync(d, m, "utf8");
console.log("details:", m.includes("extras.seats ?? currentSeats"));
