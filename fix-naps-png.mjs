import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

function find(dir, re) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = find(p, re);
      if (hit) return hit;
    } else if (re.test(entry.name)) return p;
  }
  return null;
}

const FILES = [
  "client/src/lib/original-flows/accidents/ar-quote.html",
  "client/src/lib/original-flows/accidents/en-quote.html",
];

const png = find("client/public", /naps\.(png|webp|jpe?g)$/i);
const src = png
  ? "/" + png.replace(/\\/g, "/").replace(/^client\/public\//, "")
  : "";
console.log("png: " + (src || "NONE"));

const IMG = src
  ? `<img alt="" aria-hidden="true" src="${src}" style="display:inline-block;position:static;flex:0 0 auto;width:34px;height:20px;object-fit:contain;vertical-align:middle;margin-inline-start:6px" />`
  : "";

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const spanRe = /<span aria-hidden="true" style="display:inline-block;position:static[^"]*"><\/span>/g;
  const imgRe = /<img alt="" aria-hidden="true" src="[^"]*naps[^"]*"[^>]*>/gi;
  html = html.replace(spanRe, "").replace(imgRe, "");
  const cardIdx = html.indexOf('data-local-payment="credit-card"');
  if (cardIdx < 0) {
    console.log(file + " MISSING row");
    continue;
  }
  const labelEnd = html.indexOf("</label", cardIdx);
  html = html.slice(0, labelEnd) + IMG + html.slice(labelEnd);
  writeFileSync(file, html);
  console.log(file + " spanRemoved naps=" + (src ? "png" : "none"));
}