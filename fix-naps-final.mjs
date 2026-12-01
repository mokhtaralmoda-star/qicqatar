import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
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

const ICONS =
  '<svg aria-hidden="true" height="20" width="127"><use xlink:href="/qic-product-assets/14ac500dd2ea19605c67.svg#classic"></use></svg>';

let bg = "";
const naps = find("client/public", /naps\.(png|svg|webp|jpe?g)$/i);
if (naps) {
  bg = "url('/" + naps.replace(/\\/g, "/").replace(/^client\/public\//, "") + "')";
  console.log("naps asset: " + naps);
} else {
  const sprite = find("client/public", /14ac500dd2ea19605c67\.svg$/);
  const text = sprite ? readFileSync(sprite, "utf8") : "";
  const symbol = text.match(/<symbol[^>]*id="naps"[\s\S]*?<\/symbol>/);
  const view = text.match(/<view[^>]*id="naps"[^>]*>/);
  let body = "";
  let viewBox = "";
  if (symbol) {
    viewBox = (symbol[0].match(/viewBox="([^"]+)"/) || [])[1] || "";
    body = symbol[0].replace(/^<symbol[^>]*>/, "").replace(/<\/symbol>$/, "");
  } else if (view) {
    viewBox = (view[0].match(/viewBox="([^"]+)"/) || [])[1] || "";
    const inner = text.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
    body = inner ? inner[1] : "";
  }
  if (body && viewBox) {
    mkdirSync("client/public/qic-checkout-assets", { recursive: true });
    writeFileSync(
      "client/public/qic-checkout-assets/naps.svg",
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`
    );
    bg = "url('/qic-checkout-assets/naps.svg')";
    console.log("built from sprite, viewBox=" + viewBox);
  } else console.log("NO NAPS SOURCE");
}

if (!bg) process.exit(0);

const SPAN =
  `<span aria-hidden="true" style="display:inline-block;position:static;flex:0 0 auto;width:34px;height:20px;vertical-align:middle;margin-inline-start:6px;background:${bg} center/contain no-repeat"></span>`;

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const spanRe = /<span aria-hidden="true" style="display:inline-block;position:static[^"]*"><\/span>/g;
  html = html.replace(spanRe, "");
  const cardIdx = html.indexOf('data-local-payment="credit-card"');
  if (cardIdx < 0) {
    console.log(file + " MISSING row");
    continue;
  }
  const labelEnd = html.indexOf("</label", cardIdx);
  const hasIcons = html.slice(cardIdx, labelEnd).includes("#classic");
  html =
    html.slice(0, labelEnd) +
    (hasIcons ? "" : ICONS) +
    SPAN +
    html.slice(labelEnd);
  writeFileSync(file, html);
  console.log(file + " icons=" + (hasIcons ? "kept" : "restored") + " naps=added");
}