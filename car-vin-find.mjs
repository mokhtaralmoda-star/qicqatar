import fs from "node:fs";
const p = "client/src/lib/car-insured-observed-controls.ts";
const s = fs.readFileSync(p, "utf8").split(/\r?\n/);
console.log("LINES:", s.length);
s.slice(0, 130).forEach((l, i) => console.log(String(i + 1).padStart(4) + "| " + l));
console.log("---- matches ----");
s.forEach((l, i) => {
  if (/vin|export |attach|mount|querySelector|local-field/i.test(l)) console.log(String(i + 1).padStart(4) + "| " + l);
});
