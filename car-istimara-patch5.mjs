import fs from "node:fs";
const file = "client/src/lib/car-istimara-modal.ts";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

const start = s.indexOf("function mockCard(");
const end = s.indexOf("export function openCarIstimaraModal(");
if (start === -1 || end === -1) throw new Error("ANCHOR 1");
s = s.slice(0, start) + `const FRONT_IMG =
  "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/FrontSide-CAe3fRvr.png";
const BACK_IMG =
  "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/BackSide-D6S4-9SJ.png";

` + s.slice(end);

s = s.replace(`  const uploadCard = (label: string, sub: string, side: "front" | "back") => {`,
`  const uploadCard = (
    label: string,
    sub: string,
    side: "front" | "back",
    preview: string
  ) => {`);

s = s.replace(`    thumb.appendChild(mockCard(label));`,
`    const previewImage = document.createElement("img");
    previewImage.src = preview;
    previewImage.alt = label;
    previewImage.style.cssText = "width:100%;height:100%;object-fit:cover";
    thumb.appendChild(previewImage);`);

s = s.replace(`  uploadCard(t.front, t.frontHint, "front");
  uploadCard(t.back, t.backHint, "back");`,
`  uploadCard(t.front, t.frontHint, "front", FRONT_IMG);
  uploadCard(t.back, t.backHint, "back", BACK_IMG);`);

fs.writeFileSync(file, s, "utf8");
console.log("real card images");
