import { readFileSync, writeFileSync, existsSync } from "node:fs";

const FILES = [
  "client/src/lib/original-flows/accidents/ar-quote.html",
  "client/src/lib/original-flows/accidents/en-quote.html",
];

const OLD =
  '<svg aria-hidden="true" width="34" height="20" style="position:static;display:inline-block;vertical-align:middle;margin-inline-start:6px;width:34px;height:20px"><use xlink:href="/qic-product-assets/14ac500dd2ea19605c67.svg#naps"></use></svg>';

const bg = existsSync("client/public/qic-checkout-assets/naps.svg")
  ? "url('/qic-checkout-assets/naps.svg')"
  : "url('/qic-product-assets/14ac500dd2ea19605c67.svg#naps')";

const SPAN =
  `<span aria-hidden="true" style="display:inline-block;position:static;flex:0 0 auto;width:34px;height:20px;vertical-align:middle;margin-inline-start:6px;background:${bg} center/contain no-repeat"></span>`;

console.log("background: " + bg);

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const removed = html.split(OLD).length - 1;
  html = html.split(OLD).join("");
  const cardIdx = html.indexOf('data-local-payment="credit-card"');
  if (cardIdx < 0) {
    console.log(file + " MISSING row");
    continue;
  }
  const labelEnd = html.indexOf("</label", cardIdx);
  html = html.slice(0, labelEnd) + SPAN + html.slice(labelEnd);
  writeFileSync(file, html);
  console.log(file + " removedSvg=" + removed + " spanAdded");
}