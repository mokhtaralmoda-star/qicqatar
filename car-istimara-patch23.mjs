import fs from "node:fs";
const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");

const early = `    reveals[side]();
    if (file.size > MAX_BYTES) {`;
if (!t.includes(early)) throw new Error("ANCHOR early");
t = t.replace(
  early,
  `    (side === "front" ? frontFields : backFields).hidden = false;
    if (file.size > MAX_BYTES) {`
);

const before = (t.match(/reveals\[side\]\(\);/g) || []).length;
t = t.replace(/reveals\[side\]\(\);/g, "reveals[side]?.();");
console.log("guarded reveals:", before);

const append = `body.append("image", file, "istimara.jpg");`;
if (!t.includes(append)) throw new Error("ANCHOR append");
t = t.replace(append, `body.append("image", file, (file as File).name || "istimara.jpg");`);

fs.writeFileSync(m, t, "utf8");
console.log("direct reveal:", t.includes(`(side === "front" ? frontFields : backFields).hidden = false;`));
