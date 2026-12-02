import fs from "node:fs";

const a = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(a, "utf8").replace(/\r\n/g, "\n");
const anchor = `    if (!(target instanceof Element) || !root.contains(target)) return;`;
if (!s.includes(anchor)) throw new Error("ANCHOR controls");
if (!s.includes("const hintTrigger")) {
  s = s.replace(
    anchor,
    `${anchor}

    const hintTrigger = target.closest<HTMLElement>(".question-button");
    if (hintTrigger && scope.contains(hintTrigger)) {
      const hintRoot = hintTrigger.closest<HTMLElement>("[data-test]");
      const hintKind = hintKinds.find(
        ([test]) => hintRoot?.getAttribute("data-test") === test
      )?.[1];
      if (hintKind) {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (hintKind === "vin") {
          const hintInput = vinInput(scope);
          if (hintInput) openChassisHint(hintInput);
        } else {
          openCarHintPopup({ kind: hintKind, locale: context.locale });
        }
        return;
      }
    }`
  );
}
fs.writeFileSync(a, s, "utf8");
console.log("controls:", s.includes("const hintTrigger"));

const b = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(b, "utf8").replace(/\r\n/g, "\n");
const anchor2 = `    if (!(target instanceof Element) || !scope.contains(target)) return;`;
if (!m.includes(anchor2)) throw new Error("ANCHOR details");
if (!m.includes("const hintTrigger")) {
  m = m.replace(
    anchor2,
    `${anchor2}

    const hintTrigger = target.closest<HTMLElement>(".question-button");
    if (hintTrigger && scope.contains(hintTrigger)) {
      const hintRoot = hintTrigger.closest<HTMLElement>("[data-test]");
      const hintKind = detailHintKinds.find(
        ([test]) => hintRoot?.getAttribute("data-test") === test
      )?.[1];
      if (hintKind) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openCarHintPopup({ kind: hintKind, locale: context.locale });
        return;
      }
    }`
  );
}
fs.writeFileSync(b, m, "utf8");
console.log("details:", m.includes("const hintTrigger"));
