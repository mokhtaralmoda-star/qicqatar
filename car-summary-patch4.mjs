import fs from "node:fs";
const p = "client/src/lib/car-more-details-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const old = `  const addRow = (label: string, value: string | null) => {
    if (!value) return;
    const labelNode = description.ownerDocument.createElement("span");
    labelNode.textContent = label;
    const valueNode = description.ownerDocument.createElement("span");
    valueNode.textContent = value;
    description.appendChild(labelNode);
    description.appendChild(valueNode);
  };
  addRow(
    "\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a",
    summary.cylinders ?? currentCylinders
  );
  addRow("\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f", summary.seats ?? currentSeats);`;

if (!s.includes(old)) throw new Error("ANCHOR addRow");

s = s.replace(
  old,
  `  const addText = (text: string) => {
    if (!text) return;
    const node = description.ownerDocument.createElement("span");
    node.textContent = text;
    description.appendChild(node);
  };
  addText(
    summary.cylinders ||
      (currentCylinders
        ? \`\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a \${currentCylinders}\`
        : "")
  );
  addText(
    summary.seats ||
      (currentSeats
        ? \`\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f \${currentSeats}\`
        : "")
  );`
);

fs.writeFileSync(p, s, "utf8");
console.log("fixed:", s.includes("const addText"));
