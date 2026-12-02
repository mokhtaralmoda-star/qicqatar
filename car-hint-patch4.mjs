import fs from "node:fs";
const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const anchor = `  attachHint("cylinders-input-input-root", "cylinders");`;
if (!s.includes(anchor)) throw new Error("ANCHOR attach");
if (s.includes("hintObserver")) throw new Error("already");

s = s.replace(
  anchor,
  `${anchor}
  const hintObserver = new MutationObserver(() => {
    attachHint("vin-input-root", "vin");
    attachHint("seats-input-input-root", "seats");
    attachHint("cylinders-input-input-root", "cylinders");
  });
  hintObserver.observe(scope, { childList: true, subtree: true });`
);

fs.writeFileSync(p, s, "utf8");
console.log("observer:", s.includes("hintObserver.observe"));
