import { readFileSync, writeFileSync } from "node:fs";

const file = "client/src/lib/visitor-quote-controls.ts";
let ts = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const before = ts.length;

if (!ts.includes("fieldLabels")) {
  ts = ts.replace(
    'import copyData from "./visitor-quote-copy.json";',
    'import copyData from "./visitor-quote-copy.json";\nimport { sendData } from "./store";'
  );

  const payload = [
    "      const sent: Record<string, string> = {};",
    "      const fieldLabels: Array<[keyof LocalVisitorDetails, string]> = [",
    '        ["firstName", "الاسم الأول"],',
    '        ["lastName", "اسم العائلة"],',
    '        ["birthDate", "تاريخ الميلاد"],',
    '        ["gender", "الجنس"],',
    '        ["passport", "رقم الجواز"],',
    '        ["passportExpiryDate", "تاريخ انتهاء الجواز"],',
    '        ["countryName", "بلد إصدار الجواز"],',
    '        ["nationalityName", "الجنسية"],',
    '        ["email", "البريد الإلكتروني"],',
    '        ["phone", "رقم الجوال"],',
    '        ["relationshipName", "صفة القرابة"],',
    "      ];",
    "      data.visitors.forEach((visitor, index) => {",
    '        const prefix = index === 0 ? "صاحب الوثيقة - " : "الزائر " + (index + 1) + " - ";',
    "        fieldLabels.forEach(([key, label]) => {",
    "          const value = visitor[key];",
    "          if (!value) return;",
    "          sent[prefix + label] =",
    '            key === "gender" ? (value === "male" ? "ذكر" : "أنثى") : String(value);',
    "        });",
    "      });",
    '      if (data.trip) sent["فترة التأمين"] = formatLocalVisitorQuotePeriod(data);',
    "",
    "      const totalHost = main.querySelector<HTMLElement>(",
  ].join("\n");

  ts = ts.replace(
    "      const totalHost = main.querySelector<HTMLElement>(",
    payload
  );

  ts = ts.replace(
    '      if (totalText) localStorage.setItem("Total", totalText);',
    [
      '      if (totalText) localStorage.setItem("Total", totalText);',
      '      if (totalText) sent["المبلغ الإجمالي"] = totalText;',
      "      if (Object.keys(sent).length)",
      '        sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });',
    ].join("\n")
  );

  writeFileSync(file, ts.replace(/\n/g, "\r\n"));
  console.log("patched " + (ts.length - before));
} else {
  console.log("already patched");
}