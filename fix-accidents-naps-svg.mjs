import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "client/src/lib/original-flows/accidents/ar-quote.html",
  "client/src/lib/original-flows/accidents/en-quote.html",
];

const SVG =
  '<svg aria-hidden="true" height="28" width="48"><use xlink:href="/qic-product-assets/14ac500dd2ea19605c67.svg#naps"></use></svg>';

const IMG = /<img alt="" aria-hidden="true" src="\/qic-checkout-assets\/naps\.svg"[^>]*>/g;

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const hits = (html.match(IMG) || []).length;
  html = html.replace(IMG, SVG);
  writeFileSync(file, html);
  console.log(file + " replaced=" + hits);
}