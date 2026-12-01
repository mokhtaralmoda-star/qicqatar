import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "client/src/lib/original-flows/accidents/ar-quote.html",
  "client/src/lib/original-flows/accidents/en-quote.html",
];

const NAPS =
  '<svg aria-hidden="true" width="34" height="20" style="position:static;display:inline-block;vertical-align:middle;margin-inline-start:6px;width:34px;height:20px"><use xlink:href="/qic-product-assets/14ac500dd2ea19605c67.svg#naps"></use></svg>';

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const cardIdx = html.indexOf('data-local-payment="credit-card"');
  if (cardIdx < 0) {
    console.log(file + " MISSING row");
    continue;
  }
  if (html.slice(cardIdx, cardIdx + 3000).includes("#naps")) {
    console.log(file + " already there");
    continue;
  }
  const labelEnd = html.indexOf("</label", cardIdx);
  if (labelEnd < 0) {
    console.log(file + " MISSING label end");
    continue;
  }
  html = html.slice(0, labelEnd) + NAPS + html.slice(labelEnd);
  writeFileSync(file, html);
  console.log(file + " inserted");
}