import fs from "node:fs";
const file = "client/src/lib/car-istimara-ocr.ts";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const at = s.indexOf("export function parseIstimara(raw: string): IstimaraFields {");
if (at === -1) throw new Error("ANCHOR MISSING");

const body = `export function parseIstimara(raw: string): IstimaraFields {
  let text = latinDigits(raw).replace(/[\\u200e\\u200f]/g, "");
  // "1 4 6 5 1 7" -> "146517"
  text = text.replace(/(?:\\b\\d\\b[ \\t]+){2,}\\b\\d\\b/g, m => m.replace(/[ \\t]+/g, ""));

  const lines = text
    .split(/\\n+/)
    .map(line => line.trim())
    .filter(Boolean);

  const afterLabel = (label: RegExp, digits: RegExp): string | null => {
    const index = lines.findIndex(line => label.test(line));
    if (index === -1) return null;
    for (let i = index; i < Math.min(lines.length, index + 3); i++) {
      const rest = lines[i].replace(label, " ");
      const found = rest.match(digits);
      if (found) return found[0];
    }
    return null;
  };

  let plate = afterLabel(/\\u0631\\u0642\\u0645\\s*\\u0627\\u0644\\u0644\\u0648\\u062d\\u0629/, /\\d{1,7}/);
  if (!plate) {
    const runs = text.match(/\\b\\d{3,7}\\b/g);
    if (runs && runs.length) {
      plate = runs.slice().sort((a, b) => b.length - a.length)[0];
    }
  }

  const yearMatch = text.match(/\\b(19[7-9]\\d|20[0-4]\\d)\\b/);
  const registrationYear = yearMatch ? yearMatch[1] : null;

  const qid =
    afterLabel(/\\u0628\\u0637\\u0627\\u0642\\u0629/, /\\d{8,11}/) ??
    (text.match(/\\b\\d{8,11}\\b/)?.[0] ?? null);

  return {
    plate: plate ? plate.toLocaleUpperCase() : null,
    registrationYear,
    qid,
  };
}
`;

s = s.slice(0, at) + body;
fs.writeFileSync(file, s, "utf8");
console.log("parser fixed");
