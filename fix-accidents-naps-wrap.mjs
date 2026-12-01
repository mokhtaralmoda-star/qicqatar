import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "client/src/lib/original-flows/accidents/ar-quote.html",
  "client/src/lib/original-flows/accidents/en-quote.html",
];

const NAPS =
  '<svg aria-hidden="true" height="20" width="34"><use xlink:href="/qic-product-assets/14ac500dd2ea19605c67.svg#naps"></use></svg>';

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const log = [];

  // drop the previously inserted standalone logo
  const old = html.split(NAPS).length - 1;
  html = html.split(NAPS).join("");
  log.push("removed=" + old);

  const cardIdx = html.indexOf('data-local-payment="credit-card"');
  if (cardIdx < 0) log.push("MISSING card row");
  else {
    const labelEnd = html.indexOf("</label>", cardIdx);
    const svgStart = html.indexOf("<svg", cardIdx);
    const svgEnd = html.indexOf("</svg>", svgStart) + 6;
    if (svgStart < 0 || svgEnd < 6 || svgEnd > labelEnd) log.push("MISSING icons svg");
    else {
      const svg = html.slice(svgStart, svgEnd);
      const wrapped =
        '<span class="quote__method-logos" style="display:inline-flex;align-items:center;gap:6px;white-space:nowrap">' +
        svg +
        NAPS +
        "</span>";
      html = html.slice(0, svgStart) + wrapped + html.slice(svgEnd);
      log.push("wrapped");
    }
  }

  writeFileSync(file, html);
  console.log(file + " -> " + log.join(", "));
}