import fs from "node:fs";
const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");

const cssAt = t.indexOf("const CSS");
if (cssAt < 0) throw new Error("ANCHOR css");
const endAt = t.indexOf("\n];", cssAt);
if (endAt < 0) throw new Error("ANCHOR end");

const overrides = `
  ".qic-ocr-flag{display:none!important}",
  ".qic-ocr-inputwrap{overflow:hidden!important;border-radius:12px!important}",
  ".qic-ocr-prefix{top:0!important;inset-inline-end:0!important;transform:none!important;height:100%!important;min-height:100%!important;padding-inline-start:16px!important;background:#7b1230!important;gap:0!important;clip-path:polygon(0 0,72% 0,100% 12.5%,72% 25%,100% 37.5%,72% 50%,100% 62.5%,72% 75%,100% 87.5%,72% 100%,0 100%)!important}",
  ".qic-ocr-prefix em{color:#fff!important;font-weight:500!important;margin-inline-start:10px!important}",
  ".qic-ocr-inputwrap:has(.qic-ocr-prefix) .qic-ocr-input{padding-inline-end:100px!important}",`;

t = t.slice(0, endAt) + overrides + t.slice(endAt);
fs.writeFileSync(m, t, "utf8");
console.log("overrides:", t.includes("100% 12.5%"));
console.log("padding:", t.includes("padding-inline-end:100px"));
