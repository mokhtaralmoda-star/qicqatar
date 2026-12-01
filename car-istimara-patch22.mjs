import fs from "node:fs";
const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");

const runAt = t.indexOf("const run = async (");
if (runAt < 0) throw new Error("ANCHOR run");
const bodyAt = t.indexOf(") => {", runAt);
if (bodyAt < 0) throw new Error("ANCHOR body");
const insertAt = bodyAt + ") => {".length;

if (t.slice(insertAt, insertAt + 200).includes("reveals[side]()")) {
  console.log("already revealed early");
} else {
  t = t.slice(0, insertAt) + "\n    reveals[side]();" + t.slice(insertAt);
}

t = t.replace("const limit = 1400;", "const limit = 1200;");
t = t.replace(`        "image/jpeg",
        0.8
      );`, `        "image/jpeg",
        0.72
      );`);

fs.writeFileSync(m, t, "utf8");
const region = t.slice(runAt, runAt + 260);
console.log("early reveal:", region.includes("reveals[side]();"));
console.log("limit:", t.includes("const limit = 1200;"));
