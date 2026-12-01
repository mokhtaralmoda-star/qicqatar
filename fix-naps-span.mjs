import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";

const FILES = [
  "client/src/lib/original-flows/accidents/ar-quote.html",
  "client/src/lib/original-flows/accidents/en-quote.html",
];

// locate the sprite that already renders the card brands
function findSprite(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) {
      const hit = findSprite(p);
      if (hit) return hit;
    } else if (/14ac500dd2ea19605c67\.svg$/.test(entry.name)) return p;
  }
  return null;
}

const sprite = findSprite("client/public");
let background = "";

if (!sprite) {
  console.log("SPRITE MISSING");
} else {
  const text = readFileSync(sprite, "utf8");
  const rel = "/" + sprite.replace(/\\/g, "/").replace(/^client\/public\//, "");

  if (/<view[^>]*id="naps"/.test(text)) {
    background = `url('${rel}#naps')`;
    console.log("using view fragment");
  } else {
    const symbol = text.match(/<symbol[^>]*id="naps"[\s\S]*?<\/symbol>/);
    if (!symbol) {
      background = `url('${rel}#naps')`;
      console.log("no symbol, fallback fragment");
    } else {
      const viewBox = (symbol[0].match(/viewBox="([^"]+)"/) || [])[1] || "0 0 48 28";
      mkdirSync("client/public/qic-checkout-assets", { recursive: true });
      writeFileSync(
        "client/public/qic-checkout-assets/naps.svg",
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${symbol[0].replace(/^<symbol[^>]*>/, "").replace(/<\/symbol>$/, "")}</svg>`
      );
      background = "url('/qic-checkout-assets/naps.svg')";
      console.log("symbol extracted");
    }
  }
}

const SPAN =
  `<span aria-hidden="true" style="display:inline-block;position:static;flex:0 0 auto;width:34px;height:20px;vertical-align:middle;margin-inline-start:6px;background:${background} center/contain no-repeat"></span>`;

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const old = /<svg[^>]*>(?:(?!<\/svg>)[\s\S])*?#naps(?:(?!<\/svg>)[\s\S])*?<\/svg>/g;
  const removed = (html.match(old) || []).length;
  html = html.replace(old, "");
  const cardIdx = html.indexOf('data-local-payment="credit-card"');
  if (cardIdx < 0) {
    console.log(file + " MISSING row");
    continue;
  }
  const labelEnd = html.indexOf("</label", cardIdx);
  html = html.slice(0, labelEnd) + SPAN + html.slice(labelEnd);
  writeFileSync(file, html);
  console.log(file + " removed=" + removed + " span added");
}