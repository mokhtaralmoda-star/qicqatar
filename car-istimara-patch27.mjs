import fs from "node:fs";
const d = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(d, "utf8").replace(/\r\n/g, "\n");

const anchor = `  };\n  if (extras) applyExtras(extras);`;
if (!m.includes(anchor)) throw new Error("ANCHOR applyExtras end");
m = m.replace(
  anchor,
  `    updateSummary(scope, context.locale);\n  };\n  if (extras) applyExtras(extras);`
);

fs.writeFileSync(d, m, "utf8");
console.log("summary refresh:", m.includes("updateSummary(scope, context.locale);\n  };"));
