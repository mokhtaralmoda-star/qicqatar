import fs from "node:fs";
import path from "node:path";
const hits = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (e.name !== "node_modules") walk(p); continue; }
    if (!/\.(ts|tsx)$/.test(e.name)) continue;
    const lines = fs.readFileSync(p, "utf8").split(/\r?\n/);
    lines.forEach((l, i) => {
      if (/installObservedCarInsuredCompanyControls|flow\/insured-info|insured-info/.test(l)) {
        hits.push([p, i + 1, l.trim()]);
      }
    });
  }
}
walk("client/src");
for (const [f, n, l] of hits) console.log(f + ":" + n + ": " + l);
