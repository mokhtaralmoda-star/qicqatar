import fs from "node:fs";
import path from "node:path";
const found = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.(ts|tsx|js|html)$/.test(e.name)) {
      if (fs.readFileSync(p, "utf8").includes("1ABCD23EFG456789")) found.push(p);
    }
  }
}
walk("client/src");
console.log("FILES:", found);
for (const f of found) {
  const lines = fs.readFileSync(f, "utf8").split(/\r?\n/);
  lines.forEach((l, i) => {
    if (!l.includes("1ABCD23EFG456789")) return;
    console.log("=== " + f + ":" + (i + 1));
    const a = Math.max(0, i - 30), b = Math.min(lines.length - 1, i + 30);
    for (let k = a; k <= b; k++) console.log(String(k + 1).padStart(4) + "| " + lines[k]);
  });
}
