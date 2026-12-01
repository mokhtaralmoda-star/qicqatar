import fs from "node:fs";
const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const start = s.indexOf("const applyIstimara = async");
if (start < 0) throw new Error("ANCHOR fn");
const arrow = s.indexOf("=> {", start);
if (arrow < 0) throw new Error("ANCHOR arrow");
let depth = 0;
let end = -1;
for (let i = arrow + 3; i < s.length; i += 1) {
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
if (end < 0) throw new Error("ANCHOR end");

const before = s.slice(0, start);
let body = s.slice(start, end);
const removed = (body.match(/if \(cleaned\) return;/g) || []).length;
body = body.replace(/[ \t]*if \(cleaned\) return;\n/g, "");
s = before + body + s.slice(end);
fs.writeFileSync(p, s, "utf8");
console.log("removed guards:", removed);
