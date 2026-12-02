import fs from "node:fs";

const a = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(a, "utf8").replace(/\r\n/g, "\n");
if (!s.includes('window.addEventListener("pointerdown", onHintClick, true);')) {
  s = s.replace(
    `  root.addEventListener("click", onHintClick, true);`,
    `  root.addEventListener("click", onHintClick, true);\n  window.addEventListener("click", onHintClick, true);\n  window.addEventListener("pointerdown", onHintClick, true);\n  listeners.push(() =>\n    window.removeEventListener("click", onHintClick, true)\n  );\n  listeners.push(() =>\n    window.removeEventListener("pointerdown", onHintClick, true)\n  );`
  );
}
fs.writeFileSync(a, s, "utf8");
console.log("controls:", s.includes('window.addEventListener("pointerdown", onHintClick, true);'));

const b = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(b, "utf8").replace(/\r\n/g, "\n");
if (!m.includes('window.addEventListener("pointerdown", onHintClick, true);')) {
  m = m.replace(
    `  scope.addEventListener("click", onHintClick, true);`,
    `  scope.addEventListener("click", onHintClick, true);\n  window.addEventListener("click", onHintClick, true);\n  window.addEventListener("pointerdown", onHintClick, true);\n  listeners.push(() =>\n    window.removeEventListener("click", onHintClick, true)\n  );\n  listeners.push(() =>\n    window.removeEventListener("pointerdown", onHintClick, true)\n  );`
  );
}
fs.writeFileSync(b, m, "utf8");
console.log("details:", m.includes('window.addEventListener("pointerdown", onHintClick, true);'));
