import fs from "node:fs";
for (const p of [
  "client/src/lib/car-vehicle-controls.ts",
  "client/src/lib/car-more-details-controls.ts",
]) {
  let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  if (!s.includes("let hintAt = 0;")) {
    s = s.replace(
      "  const onHintClick = (event: MouseEvent) => {",
      "  let hintAt = 0;\n  const onHintClick = (event: MouseEvent) => {"
    );
  }
  if (!s.includes("Date.now() - hintAt")) {
    s = s.replace(
      "    if (!(target instanceof Element)) return;",
      "    if (!(target instanceof Element)) return;\n    if (Date.now() - hintAt < 400) return;"
    );
  }
  s = s.replace(
    "    event.preventDefault();\n    event.stopPropagation();\n    event.stopImmediatePropagation();",
    "    hintAt = Date.now();\n    event.preventDefault();\n    event.stopPropagation();\n    event.stopImmediatePropagation();"
  );
  s = s.replace(
    `window.addEventListener("click", onHintClick, true);`,
    `window.addEventListener("pointerdown", onHintClick, true);`
  );
  s = s.replace(
    `window.removeEventListener("click", onHintClick, true)`,
    `window.removeEventListener("pointerdown", onHintClick, true)`
  );
  fs.writeFileSync(p, s, "utf8");
  console.log(p, s.includes('pointerdown", onHintClick'), s.includes("hintAt = Date.now();"));
}
