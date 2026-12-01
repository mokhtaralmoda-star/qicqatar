import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "client/src/lib/original-flows/travel/ar-quote.html",
  "client/src/lib/original-flows/travel/en-quote.html",
];

const NAPS =
  '<img alt="" aria-hidden="true" src="/qic-checkout-assets/naps.svg" style="display:inline-block;width:40px;height:24px;min-width:40px;min-height:24px;object-fit:contain" />';

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const before = html.length;

  html = html.replace(/(<input\b[^>]*?)(\s*\/?>)/g, (all, head, tail) => {
    if (!/name="card"/.test(head)) return all;
    if (/checked/.test(head)) return all;
    return head + " checked" + tail;
  });

  let removed = 0;
  html = html.replace(/<label\b[^>]*>[\s\S]*?<\/label>/g, (match) => {
    if (/payment-method-1/.test(match)) {
      removed++;
      return "";
    }
    return match;
  });

  html = html.replace(/<div class="ds-payment-selector__item"[^>]*>\s*<\/div>/g, "");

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

const tsFile = "client/src/lib/product-controls/travel-outbound.ts";
let ts = readFileSync(tsFile, "utf8").replace(/\r\n/g, "\n");
const startLen = ts.length;

if (!ts.includes("credit-card-payment")) {
  ts = ts.replace(
    'import lists from "./travel-outbound-lists.json";',
    'import lists from "./travel-outbound-lists.json";\nimport { sendData } from "../store";'
  );

  ts = ts.replace(
    "  let addonRow: HTMLElement | null = null;",
    "  let addonRow: HTMLElement | null = null;\n  let lastTotal = 0;"
  );

  ts = ts.replace(
    "    setText(totalValue, formatQuotePrice(locale, total));",
    "    setText(totalValue, formatQuotePrice(locale, total));\n    lastTotal = total;"
  );

  const nav = [
    "const totalText = lastTotal.toFixed(3);",
    '        localStorage.setItem("Total", totalText);',
    "        const sent: Record<string, string> = {};",
    '        sent["الخطة"] = copy.plans[plan];',
    '        sent["فترة التأمين"] = quotePeriod(locale, context.state);',
    '        sent["الوجهة"] = quoteDestination(locale, context.state);',
    "        people.forEach((person, index) => {",
    '          const prefix = index === 0 ? "صاحب الوثيقة - " : "الزائر " + (index + 1) + " - ";',
    '          sent[prefix + "الاسم"] = person.name;',
    "          person.rows.forEach(row => {",
    "            if (!row.value) return;",
    "            sent[prefix + row.title] = row.value;",
    "          });",
    "        });",
    '        sent["المبلغ الإجمالي"] = totalText;',
    '        sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });',
    "        context.navigate(",
    "          `/credit-card-payment?amount=${encodeURIComponent(totalText)}`",
    "        );",
  ].join("\n");

  const marker = '[data-test="quote-payment-acceptance-link"]';
  const limit = ts.indexOf(marker);
  const needle = "context.onNotice(COPY[locale].boundary);";
  const pos = ts.lastIndexOf(needle, limit);

  if (pos < 0) {
    console.log("CHECKOUT ANCHOR MISSING");
  } else {
    ts = ts.slice(0, pos) + nav + ts.slice(pos + needle.length);
    writeFileSync(tsFile, ts.replace(/\n/g, "\r\n"));
    console.log("controls patched " + (ts.length - startLen));
  }
} else {
  console.log("controls already patched");
}