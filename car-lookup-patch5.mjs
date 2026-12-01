import fs from "node:fs";
const veh = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(veh, "utf8").replace(/\r\n/g, "\n");

const from = `  return (
    scope.querySelector<HTMLInputElement>('[data-test="vin-input-input"]') ??
    scope.querySelector<HTMLInputElement>('[data-test="vin-input"] input') ??`;
const to = `  return (
    scope.querySelector<HTMLInputElement>('[data-test="vin-input-input"]') ??
    scope.querySelector<HTMLInputElement>('[data-test="vin-input"] input') ??
    scope.querySelector<HTMLInputElement>('input[data-test="vin-input"]') ??
    scope.querySelector<HTMLInputElement>('[data-test="vin-input-root"] input') ??`;
if (!s.includes(from)) throw new Error("ANCHOR vinInput");
s = s.replace(from, to);

// never fail silently
const from2 = `    const input = vinInput(scope);
    if (!input) return;
    const vin = normalizeVin(input.value);`;
const to2 = `    const input = vinInput(scope);
    if (!input) {
      lookupStatus(copy[context.locale].lookupFailed, "error");
      return;
    }
    const vin = normalizeVin(input.value);`;
if (!s.includes(from2)) throw new Error("ANCHOR guard");
s = s.replace(from2, to2);

fs.writeFileSync(veh, s, "utf8");
console.log("vinInput fixed:", s.includes('input[data-test="vin-input"]'));
