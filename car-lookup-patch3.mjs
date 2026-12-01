import fs from "node:fs";
const veh = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(veh, "utf8").replace(/\r\n/g, "\n");

const from = `      if (!replaceWithFrame("manual")) return;
      await restoreRememberedSelection();
      if (cleaned) return;
      sendFlowData(scope, context.route);`;

const to = `      sendFlowData(scope, context.route);
      context.navigate(
        \`/\${context.locale}/car-insurance/flow/more-details\`
      );`;

if (!s.includes(from)) throw new Error("ANCHOR MISSING");
s = s.replace(from, to);

fs.writeFileSync(veh, s, "utf8");
console.log("navigate wired:", s.includes("flow/more-details"));
