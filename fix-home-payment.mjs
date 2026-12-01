import { readFileSync, writeFileSync } from "node:fs";

const payFile = "client/src/lib/product-controls/home-quote-payment.ts";
let pay = readFileSync(payFile, "utf8").replace(/\r\n/g, "\n");

const steps = [];

function swap(from, to, label) {
  if (!pay.includes(from)) {
    steps.push("MISSING " + label);
    return;
  }
  pay = pay.split(from).join(to);
  steps.push("ok " + label);
}

swap(
  'return { method: "2", accepted: true, acceptanceError: false };',
  'return { method: "0", accepted: true, acceptanceError: false };',
  "default method"
);
swap('(["2", "4", "1", "0"] as const)', '(["0"] as const)', "single option");
swap('icons: ["visa", "master-card"]', 'icons: ["visa", "master-card", "naps"]', "naps icon");
swap(
  "  locale: Locale,\n  onNotice: (text: string) => void\n)",
  "  locale: Locale,\n  onNotice: (text: string) => void,\n  onPay: () => void\n)",
  "onPay param"
);
swap(
  "if (homeQuotePaymentAttempt(state)) onNotice(TEXT[locale].preview);",
  "if (homeQuotePaymentAttempt(state)) onPay();",
  "click handler"
);
writeFileSync(payFile, pay.replace(/\n/g, "\r\n"));

const quoteFile = "client/src/lib/product-controls/home-quote.ts";
let quote = readFileSync(quoteFile, "utf8").replace(/\r\n/g, "\n");

if (!quote.includes("credit-card-payment")) {
  quote = 'import { sendData } from "../store";\n' + quote;

  const handler = [
    "? installHomeQuotePayment(details, locale, context.onNotice, () => {",
    "        const holder = homePolicyholderSnapshot();",
    "        const totalText = pricing.total.toFixed(3);",
    '        localStorage.setItem("Total", totalText);',
    "        const sent: Record<string, string> = {};",
    '        const fullName = [holder?.first, holder?.family].filter(Boolean).join(" ");',
    '        if (fullName) sent["الاسم"] = fullName;',
    '        if (holder?.qid) sent["الرقم الشخصي"] = holder.qid;',
    '        if (holder?.dob) sent["تاريخ الميلاد"] = holder.dob.toISOString().slice(0, 10);',
    '        if (holder?.gender) sent["الجنس"] = holder.gender === "1" ? "ذكر" : "أنثى";',
    '        if (holder?.phone) sent["رقم الجوال"] = holder.phone;',
    '        if (holder?.email) sent["البريد الإلكتروني"] = holder.email;',
    '        if (property.address) sent["عنوان العقار"] = property.address;',
    '        sent["قيمة محتويات المنزل"] = String(cost);',
    '        if (property.policyDate)',
    '          sent["تاريخ بداية التأمين"] = new Date(property.policyDate).toISOString().slice(0, 10);',
    '        sent["المبلغ الإجمالي"] = totalText;',
    '        sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });',
    "        context.navigate(`/credit-card-payment?amount=${encodeURIComponent(totalText)}`);",
    "      })",
  ].join("\n");

  const anchor = "? installHomeQuotePayment(details, locale, context.onNotice)";
  if (!quote.includes(anchor)) steps.push("MISSING quote anchor");
  else {
    quote = quote.replace(anchor, handler);
    writeFileSync(quoteFile, quote.replace(/\n/g, "\r\n"));
    steps.push("ok quote handler");
  }
} else {
  steps.push("quote already patched");
}

console.log(steps.join("\n"));