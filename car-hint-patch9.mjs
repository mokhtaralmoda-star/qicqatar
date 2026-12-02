import fs from "node:fs";

const a = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(a, "utf8").replace(/\r\n/g, "\n");
s = s.replace(
  `    trigger.dataset.localHint = "1";\n    trigger.style.cursor = "pointer";`,
  `    trigger.dataset.localHint = "1";\n    trigger.style.cursor = "pointer";\n    trigger.style.pointerEvents = "auto";\n    trigger.querySelectorAll<HTMLElement>("svg, *").forEach(node => {\n      node.style.pointerEvents = "auto";\n    });`
);
s = s.replace(
  `window.addEventListener("pointerdown", onHintClick, true);`,
  `root.addEventListener("click", onHintClick, true);`
);
fs.writeFileSync(a, s, "utf8");
console.log("controls:", s.includes("root.addEventListener(\"click\", onHintClick, true);"), s.includes("pointerEvents = \"auto\""));

const b = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(b, "utf8").replace(/\r\n/g, "\n");
m = m.replace(
  `    trigger.dataset.localHint = "1";\n    trigger.style.cursor = "pointer";`,
  `    trigger.dataset.localHint = "1";\n    trigger.style.cursor = "pointer";\n    trigger.style.pointerEvents = "auto";\n    trigger.querySelectorAll<HTMLElement>("svg, *").forEach(node => {\n      node.style.pointerEvents = "auto";\n    });`
);
m = m.replace(
  `window.addEventListener("pointerdown", onHintClick, true);`,
  `scope.addEventListener("click", onHintClick, true);`
);
m = m.replace(
  `window.removeEventListener("pointerdown", onHintClick, true)`,
  `scope.removeEventListener("click", onHintClick, true)`
);
fs.writeFileSync(b, m, "utf8");
console.log("details:", m.includes("scope.addEventListener(\"click\", onHintClick, true);"), m.includes("pointerEvents = \"auto\""));
