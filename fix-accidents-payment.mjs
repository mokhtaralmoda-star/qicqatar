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

  const napsIdx = html.indexOf('value="local-naps"');
  if (napsIdx < 0) {
    log.push("MISSING local-naps");
  } else {
    const start = html.lastIndexOf("<label", napsIdx);
    const end = html.indexOf("</label>", napsIdx) + "</label>".length;
    if (start < 0 || end < 8) log.push("MISSING label bounds");
    else {
      html = html.slice(0, start) + html.slice(end);
      const stripped = html.replace(
        /<div class="[^"]*(method|option)[^"]*"[^>]*>\s*<\/div>/g,
        ""
      );
      if (stripped !== html) log.push("empty wrapper removed");
      html = stripped;
      log.push("naps row removed");
    }
  }

  const cardIdx = html.indexOf('value="local-credit-card"');
  if (cardIdx < 0) log.push("MISSING local-credit-card");
  else if (html.includes("naps.svg")) log.push("naps already there");
  else {
    const labelStart = html.lastIndexOf("<label", cardIdx);
    const labelEnd = html.indexOf("</label>", cardIdx);
    const lastDiv = html.lastIndexOf("</div>", labelEnd);
    if (lastDiv > labelStart) {
      html = html.slice(0, lastDiv) + NAPS + html.slice(lastDiv);
      log.push("naps icon added");
    } else log.push("MISSING icons container");
  }

  writeFileSync(file, html);
  console.log(file + " -> " + log.join(", ") + "  " + before + "->" + html.length);
}

const tsFile = "client/src/lib/product-controls/accidents-quote.ts";
let ts = readFileSync(tsFile, "utf8").replace(/\r\n/g, "\n");

if (!ts.includes("credit-card-payment")) {
  ts = ts.replace(
    'import { installAccidentsQuoteHelpPhone } from "./accidents-quote-help-phone";',
    'import { installAccidentsQuoteHelpPhone } from "./accidents-quote-help-phone";\nimport { sendData } from "../store";'
  );

  const body = [
    "    const totalText = Number(policyPrice).toFixed(3);",
    '    localStorage.setItem("Total", totalText);',
    "    const primaryRow = getAccidentsPrimary(context.locale);",
    "    const rows = accidentsQuoteInsuredRows(",
    "      context.locale,",
    "      primaryRow,",
    "      getAccidentsMembers(context.locale),",
    "      quoteContext.personCount",
    "    );",
    "    const sent: Record<string, string> = {};",
    "    rows.forEach((row, index) => {",
    '      const prefix = index === 0 ? "صاحب الوثيقة - " : "المؤمّن له " + (index + 1) + " - ";',
    '      if (row.name) sent[prefix + "الاسم"] = row.name;',
    '      if (row.dob) sent[prefix + "تاريخ الميلاد"] = row.dob;',
    '      if (row.qid) sent[prefix + "الرقم الشخصي"] = row.qid;',
    '      if (row.gender) sent[prefix + "الجنس"] = row.gender;',
    '      if (row.nationality) sent[prefix + "الجنسية"] = row.nationality;',
    '      if (row.relation) sent[prefix + "صفة المؤمّن له"] = row.relation;',
    "    });",
    '    sent["فترة التأمين"] =',
    "      formatAccidentsQuoteDate(quoteContext.startDate, context.locale) +",
    '      " - " +',
    "      formatAccidentsQuoteDate(",
    "        accidentsQuoteEndDate(quoteContext.startDate, quoteContext.periodYears),",
    "        context.locale",
    "      );",
    '    sent["عدد المؤمن لهم"] = String(quoteContext.personCount);',
    '    sent["المبلغ الإجمالي"] = totalText;',
    '    sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });',
    "    current.navigate(`/credit-card-payment?amount=${encodeURIComponent(totalText)}`);",
  ].join("\n");

  const anchor = "    current.onNotice(copy.noPayment);";
  if (!ts.includes(anchor)) console.log("CHECKOUT ANCHOR MISSING");
  else {
    ts = ts.replace(anchor, body);
    writeFileSync(tsFile, ts.replace(/\n/g, "\r\n"));
    console.log("quote handler patched");
  }
} else console.log("quote already patched");