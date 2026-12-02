import fs from "node:fs";
const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");

const cssAt = t.indexOf("const CSS");
const endAt = t.indexOf("\n];", cssAt);
if (cssAt < 0 || endAt < 0) throw new Error("ANCHOR css");

const add = `
  ".qic-ocr-prefix{width:48px!important;min-width:48px!important;padding-inline-start:0!important;justify-content:flex-start!important;background:none!important;clip-path:none!important}",
  ".qic-ocr-prefix::before{content:'';position:absolute;top:0;left:0;width:100%;height:100%;background:#7b1230;clip-path:polygon(0 0,62% 0,100% 10%,62% 20%,100% 30%,62% 40%,100% 50%,62% 60%,100% 70%,62% 80%,100% 90%,62% 100%,0 100%)}",
  ".qic-ocr-country{inset-inline-end:62px!important;color:#1C1C1C!important}",`;

t = t.slice(0, endAt) + add + t.slice(endAt);
fs.writeFileSync(m, t, "utf8");
console.log("width:", t.includes("width:48px!important"));
console.log("before:", t.includes(".qic-ocr-prefix::before"));
