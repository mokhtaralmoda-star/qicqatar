import fs from "node:fs";
const veh = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(veh, "utf8").replace(/\r\n/g, "\n");

const from = `      sendFlowData(scope, context.route);
      context.navigate(
        \`/\${context.locale}/car-insurance/flow/more-details\`
      );`;
const to = `      sendFlowData(scope, context.route);
      context.navigate(
        \`/\${context.locale}/car-insurance/flow/chassis-number?tab=manual\`
      );`;
if (!s.includes(from)) throw new Error("ANCHOR nav");
s = s.replace(from, to);

const from2 = `  syncFields();
  if (tab === "automatic") {`;
const to2 = `  if (new URLSearchParams(window.location.search).get("tab") === "manual") {
    if (tab !== "manual") replaceWithFrame("manual");
  }
  syncFields();
  if (tab === "automatic") {`;
if (!s.includes(from2)) throw new Error("ANCHOR init");
s = s.replace(from2, to2);

fs.writeFileSync(veh, s, "utf8");
console.log("ok:", s.includes("chassis-number?tab=manual"));
