import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "client/src/lib/original-flows/accidents/ar-quote.html",
  "client/src/lib/original-flows/accidents/en-quote.html",
];

const NAPS =
  '<img alt="" aria-hidden="true" src="/qic-checkout-assets/naps.svg" style="display:inline-block;width:40px;height:24px;min-width:40px;min-height:24px;object-fit:contain" />';

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const before = html.length;
  const log = [];

  // remove the Qatari debit row completely
  const row = /\s*<div class="quote__method-item" data-local-payment="naps">[\s\S]*?<\/label>\s*<\/div>/;
  if (!row.test(html)) log.push("MISSING naps row");
  else {
    html = html.replace(row, "");
    log.push("naps row removed");
  }

  // NAPS logo next to the card brands inside the credit card label
  const cardIdx = html.indexOf('data-local-payment="credit-card"');
  if (cardIdx < 0) log.push("MISSING credit card row");
  else {
    const labelEnd = html.indexOf("</label>", cardIdx);
    const svgEnd = html.lastIndexOf("</svg>", labelEnd);
    if (svgEnd < 0 || svgEnd > labelEnd) log.push("MISSING icons svg");
    else if (html.slice(cardIdx, labelEnd).includes("naps.svg")) log.push("naps already there");
    else {
      html = html.slice(0, svgEnd + 6) + NAPS + html.slice(svgEnd + 6);
      log.push("naps icon added");
    }
  }

  writeFileSync(file, html);
  console.log(file + " -> " + log.join(", ") + "  " + before + "->" + html.length);
}