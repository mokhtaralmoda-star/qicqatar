import fs from "node:fs";
const p = "client/src/lib/car-more-details-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

if (!s.includes("currentVin")) {
  s = s.replace(
    "const installedRoots = new WeakMap",
    "let currentVin: string | null = null;\n\nconst installedRoots = new WeakMap"
  );
}

s = s.replace(
  `    values[0].textContent = summary.cylinders;`,
  `    values[0].textContent = summary.cylinders\n      ? \`\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a \${summary.cylinders}\`\n      : "";`
);
s = s.replace(
  `    values[1].textContent = summary.seats;`,
  `    values[1].textContent = summary.seats\n      ? \`\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f \${summary.seats}\`\n      : "";`
);

const tail = `    values[1].dataset.localCarSummary = "seats";\n  }`;
if (!s.includes(tail)) throw new Error("ANCHOR tail");
s = s.replace(
  tail,
  `${tail}

  const content = description.parentElement;
  let chassis = content?.querySelector<HTMLElement>("[data-local-car-chassis]");
  if (currentVin) {
    if (!chassis && content) {
      chassis = content.ownerDocument.createElement("div");
      chassis.className = "details-car__content-desc";
      chassis.setAttribute("data-local-car-chassis", "");
      chassis.style.cssText = "margin-top:4px;color:#8b8b99";
      content.appendChild(chassis);
    }
    if (chassis)
      chassis.textContent = \`\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629: \${currentVin}\`;
  } else {
    chassis?.remove();
  }`
);

const apply = `  const applyExtras = (extras: CarVehicleExtras) => {`;
if (!s.includes(apply)) throw new Error("ANCHOR apply");
s = s.replace(apply, `${apply}\n    currentVin = extras.vin ?? null;`);

fs.writeFileSync(p, s, "utf8");
console.log("vin:", s.includes("currentVin = extras.vin"));
console.log("labels:", s.includes("u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f"));
