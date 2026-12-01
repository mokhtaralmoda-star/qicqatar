import { readFileSync, writeFileSync } from "node:fs";

const file = "client/src/lib/product-controls/school-quote-page.ts";
let ts = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const log = [];

const oldBlock = [
  "  labels",
  "    .filter(label => {",
  '      const value = label.querySelector<HTMLInputElement>("input")?.value;',
  '      return value === "AP" || value === "GP" || value === "DC";',
  "    })",
  "    .forEach(label => setDisplay(label, false));",
].join("\n");

const newBlock = [
  "  labels",
  "    .filter(label => {",
  '      const value = label.querySelector<HTMLInputElement>("input")?.value;',
  '      return value === "AP" || value === "GP" || value === "DC";',
  "    })",
  "    .forEach(label => {",
  '      const host = label.closest<HTMLElement>("li") ?? label;',
  "      const previous = host.style.display;",
  "      restores.push(() => {",
  "        host.style.display = previous;",
  "      });",
  '      host.style.display = "none";',
  "    });",
].join("\n");

if (!ts.includes(oldBlock)) log.push("MISSING hide block");
else {
  ts = ts.replace(oldBlock, newBlock);
  log.push("rows (label+logo) hidden");
}

if (ts.includes("let changedOption = false;")) {
  ts = ts.replace("let changedOption = false;", "let changedOption = true;");
  log.push("buy enabled by default");
} else log.push("changedOption already set");

writeFileSync(file, ts.replace(/\n/g, "\r\n"));
console.log(log.join(", "));