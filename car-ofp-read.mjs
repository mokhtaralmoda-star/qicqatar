import fs from "node:fs";
const p = "client/src/pages/OriginalFlowPage.tsx";
const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
const ranges = [[155, 205], [405, 450]];
for (const [a, b] of ranges) {
  console.log("==== " + a + "-" + b);
  for (let i = a - 1; i < b && i < lines.length; i++) {
    console.log(String(i + 1).padStart(4) + "| " + lines[i]);
  }
}
