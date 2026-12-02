import fs from "node:fs";
const p = "client/src/lib/car-more-details-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const re = /  const values = Array\.from\(description\.querySelectorAll<HTMLElement>\("span"\)\);\n  if \(values\[0\]\) \{[\s\S]*?\n  \}\n  if \(values\[1\]\) \{[\s\S]*?\n  \}/;
if (!re.test(s)) throw new Error("ANCHOR values");

s = s.replace(
  re,
  `  description.replaceChildren();
  const addRow = (label: string, value: string | null) => {
    if (!value) return;
    const labelNode = description.ownerDocument.createElement("span");
    labelNode.textContent = label;
    const valueNode = description.ownerDocument.createElement("span");
    valueNode.textContent = value;
    description.appendChild(labelNode);
    description.appendChild(valueNode);
  };
  addRow("\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a", summary.cylinders);
  addRow("\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f", summary.seats);`
);

fs.writeFileSync(p, s, "utf8");
console.log("rebuilt:", s.includes("addRow("));
