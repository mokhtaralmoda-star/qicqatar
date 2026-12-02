import fs from "node:fs";
for (const p of [
  "client/src/lib/car-vehicle-controls.ts",
  "client/src/lib/car-more-details-controls.ts",
]) {
  let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  s = s.replace(
    `document.addEventListener("click", onHintClick, true);`,
    `window.addEventListener("click", onHintClick, true);`
  );
  s = s.replace(
    `document.removeEventListener("click", onHintClick, true)`,
    `window.removeEventListener("click", onHintClick, true)`
  );
  fs.writeFileSync(p, s, "utf8");
  console.log(p, s.includes('window.addEventListener("click", onHintClick, true);'));
}
