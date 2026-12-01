import { readFileSync, writeFileSync } from "node:fs";

const file = "client/src/lib/product-controls/school-quote-page.ts";
let ts = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const log = [];

if (ts.includes("credit-card-payment")) {
  console.log("already patched");
} else {
  ts = 'import { sendData } from "../store";\n' + ts;

  const hideAnchor = [
    "  labels.forEach(label => {",
    "    rememberState(label, restores);",
    '    const input = label.querySelector<HTMLInputElement>("input");',
    "    if (input) {",
    "      const checked = input.checked;",
    "      restores.push(() => {",
    "        input.checked = checked;",
    "      });",
    "    }",
    "  });",
  ].join("\n");

  const hideAdd = [
    hideAnchor,
    "",
    "  // Card is the only method: hide the wallet and Qatari debit rows.",
    "  labels",
    "    .filter(label => {",
    '      const value = label.querySelector<HTMLInputElement>("input")?.value;',
    '      return value === "AP" || value === "GP" || value === "DC";',
    "    })",
    "    .forEach(label => setDisplay(label, false));",
  ].join("\n");

  if (!ts.includes(hideAnchor)) log.push("MISSING labels block");
  else {
    ts = ts.replace(hideAnchor, hideAdd);
    log.push("rows hidden");
  }

  const selOld = [
    "  let selected =",
    "    labels",
    '      .map(label => label.querySelector<HTMLInputElement>("input"))',
    "      .find(input => input?.checked)?.value ??",
  ].join("\n");
  const selNew = [
    "  let selected =",
    "    labels",
    '      .map(label => label.querySelector<HTMLInputElement>("input"))',
    '      .find(input => input?.value === "CC")?.value ??',
    "    labels",
    '      .map(label => label.querySelector<HTMLInputElement>("input"))',
    "      .find(input => input?.checked)?.value ??",
  ].join("\n");
  if (!ts.includes(selOld)) log.push("MISSING selected init");
  else {
    ts = ts.replace(selOld, selNew);
    log.push("card preselected");
  }

  const purchaseOld = [
    "  const purchase = () => {",
    "    if (!validate()) return;",
    "    notice();",
    "  };",
  ].join("\n");
  const purchaseNew = [
    "  const purchase = () => {",
    "    if (!validate()) return;",
    "    const quoteContext = schoolQuoteContextFromQuery(context.query);",
    '    const amountText = (total ?? "").replace(/[^\\d.]/g, "");',
    '    if (amountText) localStorage.setItem("Total", amountText);',
    "    const sent: Record<string, string> = {};",
    '    if (details.parentName) sent["الاسم"] = details.parentName;',
    '    if (details.parentDob) sent["تاريخ الميلاد"] = values.parentDob;',
    '    if (details.qid) sent["الرقم الشخصي"] = details.qid;',
    '    if (details.qidExpiry) sent["تاريخ انتهاء الهوية"] = values.qidExpiry;',
    '    if (details.childName) sent["اسم الطالب"] = details.childName;',
    '    if (details.childDob) sent["تاريخ ميلاد الطالب"] = values.childDob;',
    '    if (details.phone) sent["رقم الجوال"] = values.phone;',
    '    if (details.email) sent["البريد الإلكتروني"] = details.email;',
    '    if (quoteContext?.instituteName)',
    '      sent["المنشأة التعليمية"] = quoteContext.instituteName;',
    '    if (quoteContext) sent["الرسوم السنوية"] = String(quoteContext.annualFee);',
    '    if (amountText) sent["المبلغ الإجمالي"] = amountText;',
    '    sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });',
    '    const path =',
    '      "/credit-card-payment" + (amountText ? "?amount=" + encodeURIComponent(amountText) : "");',
    "    if (window) window.location.assign(path);",
    "    else location.assign(path);",
    "  };",
  ].join("\n");

  if (!ts.includes(purchaseOld)) log.push("MISSING purchase");
  else {
    ts = ts.replace(purchaseOld, purchaseNew);
    log.push("purchase patched");
  }

  writeFileSync(file, ts.replace(/\n/g, "\r\n"));
  console.log(log.join(", "));
}