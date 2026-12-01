import fs from "node:fs";
const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");

const anchor = `    (side === "front" ? frontFields : backFields).hidden = false;`;
if (!t.includes(anchor)) throw new Error("ANCHOR reveal");
if (!t.includes("    setProgress(3);")) {
  t = t.replace(anchor, `${anchor}\n    setProgress(3);`);
}

t = t.replace("const limit = 1200;", "const limit = 1000;");
t = t.replace("if (file.size <= 700 * 1024) {", "if (file.size <= 400 * 1024) {");
t = t.replace(`        "image/jpeg",
        0.72
      );`, `        "image/jpeg",
        0.68
      );`);

fs.writeFileSync(m, t, "utf8");
console.log("progress kick:", t.includes("    setProgress(3);"));
console.log("limit:", t.includes("const limit = 1000;"));
console.log("threshold:", t.includes("400 * 1024"));
