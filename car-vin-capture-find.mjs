import fs from "node:fs";
const p = "client/src/lib/car-more-details-controls.ts";
const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
console.log("LINES:", lines.length);
let hits = 0;
lines.forEach((l, i) => {
  if (!/vin|install|addEventListener|currentVin/i.test(l)) return;
  if (hits++ > 45) return;
  console.log("=== " + (i + 1));
  const a = Math.max(0, i - 3), b = Math.min(lines.length - 1, i + 3);
  for (let k = a; k <= b; k++) console.log(String(k + 1).padStart(4) + "| " + lines[k]);
});
