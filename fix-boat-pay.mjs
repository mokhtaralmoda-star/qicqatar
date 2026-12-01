import { readFileSync, writeFileSync } from "node:fs";

const FILES = [
  "client/src/lib/original-flows/boat/ar-tpl-quote.html",
  "client/src/lib/original-flows/boat/en-tpl-quote.html",
];

for (const file of FILES) {
  let html = readFileSync(file, "utf8");
  const before = html.length;
  const row = /\s*<div class="quote__method-item" data-local-payment="naps">[\s\S]*?<\/label>\s*<\/div>/;
  if (!row.test(html)) console.log(file + " MISSING naps row");
  else {
    html = html.replace(row, "");
    writeFileSync(file, html);
    console.log(file + " naps removed " + before + "->" + html.length);
  }
}

const tsFile = "client/src/lib/product-controls/boat-tpl-quote.ts";
let ts = readFileSync(tsFile, "utf8").replace(/\r\n/g, "\n");

if (!ts.includes("credit-card-payment")) {
  ts = ts.replace(
    'import type { BoatTplQuoteLocale, BoatTplQuoteValues } from "./boat-tpl-quote";',
    'import type { BoatTplQuoteLocale, BoatTplQuoteValues } from "./boat-tpl-quote";'
  );
  ts = 'import { sendData } from "../store";\n' + ts;

  const body = [
    "const totalText = BOAT_TPL_QUOTE_PRICE.toFixed(3);",
    '      localStorage.setItem("Total", totalText);',
    "      const sent: Record<string, string> = {};",
    "      for (const definition of BOAT_VALUE_DEFS) {",
    "        const raw = valueFor(values, definition.valueKey);",
    "        if (!raw) continue;",
    '        const suffix = "suffix" in definition ? definition.suffix : "";',
    "        sent[SOURCE_FIELD_LABELS[locale][definition.sourceKey]] = raw + suffix;",
    "      }",
    "      for (const entry of boatTplQuoteOwnerValues(values))",
    "        sent[OWNER_FIELD_LABELS[locale][entry.key]] = entry.value;",
    "      const periodText = boatTplQuotePeriod(values.startDate, locale);",
    '      if (periodText !== "No date") sent["فترة التأمين"] = periodText;',
    '      sent["المبلغ الإجمالي"] = totalText;',
    '      sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });',
    "      const cardPath = `/credit-card-payment?amount=${encodeURIComponent(totalText)}`;",
    "      if (context.navigate) context.navigate(cardPath);",
    "      else window.location.assign(cardPath);",
  ].join("\n");

  const anchor = "      notice(COPY[locale].paymentBoundary);";
  if (!ts.includes(anchor)) console.log("PAY ANCHOR MISSING");
  else {
    ts = ts.replace(anchor, body);
    writeFileSync(tsFile, ts.replace(/\n/g, "\r\n"));
    console.log("pay handler patched");
  }
} else console.log("already patched");