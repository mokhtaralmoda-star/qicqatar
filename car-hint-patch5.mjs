import fs from "node:fs";

const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
if (!s.includes("onHintClick")) {
  const anchor = `  hintObserver.observe(scope, { childList: true, subtree: true });`;
  if (!s.includes(anchor)) throw new Error("ANCHOR obs");
  s = s.replace(
    anchor,
    `${anchor}

  const hintKinds: Array<[string, "vin" | "seats" | "cylinders"]> = [
    ["vin-input-root", "vin"],
    ["seats-input-input-root", "seats"],
    ["cylinders-input-input-root", "cylinders"],
  ];
  const onHintClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest(".question-button");
    if (!trigger || !scope.contains(trigger)) return;
    const root = trigger.closest<HTMLElement>("[data-test]");
    const kind = hintKinds.find(
      ([test]) => root?.getAttribute("data-test") === test
    )?.[1];
    if (!kind) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    if (kind === "vin") {
      const input = vinInput(scope);
      if (input) openChassisHint(input);
      return;
    }
    openCarHintPopup({ kind, locale: context.locale });
  };
  document.addEventListener("click", onHintClick, true);`
  );
}
fs.writeFileSync(p, s, "utf8");
console.log("chassis:", s.includes("document.addEventListener(\"click\", onHintClick, true);"));

const d = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(d, "utf8").replace(/\r\n/g, "\n");
if (!m.includes("onHintClick")) {
  const anchor = `  attachHint("qid-input-root", "userId");`;
  if (!m.includes(anchor)) throw new Error("ANCHOR details");
  m = m.replace(
    anchor,
    `${anchor}

  const detailHintKinds: Array<[string, "registrationDate" | "userId"]> = [
    ["first-reg-date-select-input-root", "registrationDate"],
    ["qid-input-root", "userId"],
  ];
  const onHintClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest(".question-button");
    if (!trigger || !scope.contains(trigger)) return;
    const root = trigger.closest<HTMLElement>("[data-test]");
    const kind = detailHintKinds.find(
      ([test]) => root?.getAttribute("data-test") === test
    )?.[1];
    if (!kind) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    openCarHintPopup({ kind, locale: context.locale });
  };
  document.addEventListener("click", onHintClick, true);
  listeners.push(() =>
    document.removeEventListener("click", onHintClick, true)
  );`
  );
}
fs.writeFileSync(d, m, "utf8");
console.log("details:", m.includes("detailHintKinds"));
