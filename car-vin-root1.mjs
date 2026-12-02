import fs from "node:fs";
const p = "client/src/lib/car-insured-observed-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const anchor = "  const debugVin = (text: string) => {\n";
if (!s.includes(anchor)) throw new Error("ANCHOR debugVin");

const helper = `  const prefillRoot = (): HTMLElement | null => {
    const selector = '[data-product-id="car-flow-insured-info"]';
    if (root.matches(selector)) return root;
    return root.querySelector<HTMLElement>(selector);
  };
`;

s = s.replace(anchor, helper + anchor);
s = s.replace("    const host = mainFor(root);", "    const host = prefillRoot();");
s = s.replace("    const prefillMain = mainFor(root);", "    const prefillMain = prefillRoot();");

if (!s.includes("const host = prefillRoot();")) throw new Error("debug not rewired");
if (!s.includes("const prefillMain = prefillRoot();")) throw new Error("fill not rewired");

fs.writeFileSync(p, s, "utf8");
console.log("ok");
