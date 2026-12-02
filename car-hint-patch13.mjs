import fs from "node:fs";

const a = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(a, "utf8").replace(/\r\n/g, "\n");

const helper = `  const hintAtPoint = (event: MouseEvent): string | null => {
    const icons = Array.from(
      scope.querySelectorAll<HTMLElement>(".question-button")
    );
    for (const icon of icons) {
      const box = icon.getBoundingClientRect();
      if (box.width === 0 && box.height === 0) continue;
      if (
        event.clientX < box.left ||
        event.clientX > box.right ||
        event.clientY < box.top ||
        event.clientY > box.bottom
      )
        continue;
      const root = icon.closest<HTMLElement>("[data-test]");
      const kind = hintKinds.find(
        ([test]) => root?.getAttribute("data-test") === test
      )?.[1];
      if (kind) return kind;
    }
    return null;
  };

`;
if (!s.includes("hintAtPoint")) {
  const at = s.indexOf("  const onClick = (event: MouseEvent) => {");
  if (at < 0) throw new Error("ANCHOR onClick");
  s = s.slice(0, at) + helper + s.slice(at);
}

const oldBlock = /    const hintOverlay = target\.closest<HTMLElement>\("\[data-local-hint\]"\);[\s\S]*?\n    \}\n/;
if (!oldBlock.test(s)) throw new Error("ANCHOR block");
s = s.replace(
  oldBlock,
  `    const pointKind = hintAtPoint(event);
    if (pointKind) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (pointKind === "vin") {
        const hintInput = vinInput(scope);
        if (hintInput) openChassisHint(hintInput);
      } else if (pointKind === "seats" || pointKind === "cylinders") {
        openCarHintPopup({ kind: pointKind, locale: context.locale });
      }
      return;
    }
`
);
fs.writeFileSync(a, s, "utf8");
console.log("controls:", s.includes("hintAtPoint(event)"));

const b = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(b, "utf8").replace(/\r\n/g, "\n");
const helper2 = helper.replace("hintKinds", "detailHintKinds");
if (!m.includes("hintAtPoint")) {
  const at = m.indexOf("  const onClick = (event: MouseEvent) => {");
  if (at < 0) throw new Error("ANCHOR onClick details");
  m = m.slice(0, at) + helper2 + m.slice(at);
}
if (!oldBlock.test(m)) throw new Error("ANCHOR block details");
m = m.replace(
  oldBlock,
  `    const pointKind = hintAtPoint(event);
    if (pointKind) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (pointKind === "registrationDate" || pointKind === "userId")
        openCarHintPopup({ kind: pointKind, locale: context.locale });
      return;
    }
`
);
fs.writeFileSync(b, m, "utf8");
console.log("details:", m.includes("hintAtPoint(event)"));
