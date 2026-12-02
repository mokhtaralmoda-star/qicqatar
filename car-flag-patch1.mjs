import fs from "node:fs";
const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");

const prefixRe = /"\.qic-ocr-prefix\{[^"]*\}"/;
const flagRe = /"\.qic-ocr-flag\{[^"]*\}"/;
if (!prefixRe.test(t)) throw new Error("ANCHOR prefix");
if (!flagRe.test(t)) throw new Error("ANCHOR flag");

t = t.replace(
  prefixRe,
  `".qic-ocr-prefix{position:absolute;top:0;inset-inline-end:0;transform:none;height:100%;display:flex;align-items:center;padding-inline-start:10px;background:#7b1230;clip-path:polygon(0 0,68% 0,100% 10%,68% 20%,100% 30%,68% 40%,100% 50%,68% 60%,100% 70%,68% 80%,100% 90%,68% 100%,0 100%);pointer-events:none}"`
);

t = t.replace(
  flagRe,
  `".qic-ocr-flag{display:none}",\n  ".qic-ocr-prefix em{font-style:normal;color:#fff;font-weight:500;margin-inline-start:6px}",\n  ".qic-ocr-inputwrap{border-radius:12px;overflow:hidden}"`
);

fs.writeFileSync(m, t, "utf8");
console.log("zigzag:", t.includes("clip-path:polygon"));
console.log("white label:", t.includes(".qic-ocr-prefix em{"));
