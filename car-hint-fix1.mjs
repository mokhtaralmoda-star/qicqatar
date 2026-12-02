import fs from "node:fs";

function fix(path, kindLine) {
  let s = fs.readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  const marker = `    _rootTest?: string,\n    kind: ${kindLine}\n  ) => {`;
  const at = s.indexOf(marker);
  if (at < 0) {
    console.log(path, "no orphan");
    return;
  }
  let depth = 0;
  let end = -1;
  for (let i = at + marker.length - 1; i < s.length; i += 1) {
    const ch = s[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end < 0) throw new Error("no end");
  let stop = end + 1;
  if (s[stop] === ";") stop += 1;
  let begin = at;
  while (begin > 0 && (s[begin - 1] === " " || s[begin - 1] === "\n")) begin -= 1;
  s = s.slice(0, begin) + s.slice(stop);
  fs.writeFileSync(path, s, "utf8");
  console.log(path, "fixed");
}

fix("client/src/lib/car-vehicle-controls.ts", '"seats" | "cylinders"');
fix("client/src/lib/car-more-details-controls.ts", '"registrationDate" | "userId"');
