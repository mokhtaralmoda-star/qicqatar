import fs from "node:fs";
const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const statusAnchor = `    const raw = (fields.plate ?? "").replace(/\\s+/g, "").toLocaleUpperCase();`;
if (!s.includes(statusAnchor)) throw new Error("ANCHOR status");
s = s.replace(statusAnchor, `    lookupStatus(copy[context.locale].looking);
${statusAnchor}`);

const call = `      const result = await lookupVehicle({
        vin,
        plate,
        userId: fields.qid,
        locale: context.locale,
      });`;
if (!s.includes(call)) throw new Error("ANCHOR call");
s = s.replace(
  call,
  `      const result = await Promise.race([
        lookupVehicle({
          vin,
          plate,
          userId: fields.qid,
          locale: context.locale,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("timeout")), 12000)
        ),
      ]);`
);
fs.writeFileSync(p, s, "utf8");
console.log("status:", s.includes("lookupStatus(copy[context.locale].looking);\n    const raw"));
console.log("timeout:", s.includes("reject(new Error(\"timeout\"))"));
