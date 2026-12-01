import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "client/src/lib/original-flows/visitors/ar-quote.html",
  "client/src/lib/original-flows/visitors/en-quote.html",
];

const NAPS =
  '<img alt="" aria-hidden="true" src="/qic-checkout-assets/naps.svg" style="display:inline-block;width:40px;height:24px;min-width:40px;min-height:24px;object-fit:contain" />';

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const before = html.length;

  // card option stays checked
  html = html.replace(/(<input\b[^>]*?)(\s*\/?>)/g, (all, head, tail) => {
    if (!/name="card"/.test(head)) return all;
    if (/checked/.test(head)) return all;
    return head + " checked" + tail;
  });

  // keep only the credit card option
  let removed = 0;
  html = html.replace(/<label\b[^>]*>[\s\S]*?<\/label>/g, (match) => {
    if (/payment-method-(1|2|3)/.test(match)) {
      removed++;
      return "";
    }
    return match;
  });

  // NAPS logo beside the card brands
  let added = 0;
  html = html.replace(/<label\b[^>]*>[\s\S]*?<\/label>/g, (match) => {
    if (!/payment-method-0/.test(match)) return match;
    if (match.includes("naps.svg")) return match;
    return match.replace(
      /(ds-payment-selector__radio-icons"[^>]*>)([\s\S]*?)(<\/div>)/,
      (all, open, inner, close) => {
        added++;
        return open + inner + NAPS + close;
      }
    );
  });

  writeFileSync(file, html);
  console.log(file + "  removed=" + removed + " naps=" + added + "  " + before + "->" + html.length);
}

// the pay button goes to the card page with the total
const controls = "client/src/lib/visitor-quote-controls.ts";
let ts = readFileSync(controls, "utf8");
const nav = [
  'const totalHost = main.querySelector<HTMLElement>(',
  '        \'[data-local-price-kind="total-premium"] [data-local-quote-price]\'',
  "      );",
  '      const totalText = (totalHost?.textContent || "").replace(/[^\\d.]/g, "");',
  '      if (totalText) localStorage.setItem("Total", totalText);',
  "      context.navigate(",
  '        "/credit-card-payment" + (totalText ? "?amount=" + encodeURIComponent(totalText) : "")',
  "      );",
].join("\n");

if (!ts.includes("credit-card-payment")) {
  ts = ts.replace("context.onNotice(PAYMENT_NOTICE[locale]);", nav);
  writeFileSync(controls, ts);
  console.log("controls: patched");
} else {
  console.log("controls: already patched");
}