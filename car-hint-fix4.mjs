import fs from "node:fs";

for (const p of [
  "client/src/lib/car-vehicle-controls.ts",
  "client/src/lib/car-more-details-controls.ts",
]) {
  let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
  if (s.includes('from "./car-hint-popup"')) {
    console.log(p, "already imported");
    continue;
  }
  const anchor = `} from "./car-vehicle-extras";`;
  if (!s.includes(anchor)) throw new Error("ANCHOR " + p);
  s = s.replace(
    anchor,
    `} from "./car-vehicle-extras";\nimport { openCarHintPopup } from "./car-hint-popup";`
  );
  fs.writeFileSync(p, s, "utf8");
  console.log(p, "import added");
}
