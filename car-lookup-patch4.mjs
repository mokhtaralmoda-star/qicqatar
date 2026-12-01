import fs from "node:fs";
const veh = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(veh, "utf8").replace(/\r\n/g, "\n");

// 1) robust status host
const oldHost = `    const host = vinInput(scope)?.closest<HTMLElement>(".ds-base-input");
    if (!host) return;`;
const newHost = `    const input = vinInput(scope);
    const host =
      input?.closest<HTMLElement>(".ds-base-input") ??
      input?.parentElement ??
      scope.querySelector<HTMLElement>("[data-original-flow-form], form") ??
      scope;`;
if (!s.includes(oldHost)) throw new Error("ANCHOR 1");
s = s.replace(oldHost, newHost);

const oldInsert = `      host.insertAdjacentElement("afterend", element);`;
const newInsert = `      if (host === scope) scope.appendChild(element);
      else host.insertAdjacentElement("afterend", element);`;
if (!s.includes(oldInsert)) throw new Error("ANCHOR 2");
s = s.replace(oldInsert, newInsert);

// 2) isContinueButton helper
if (!s.includes("const isContinueButton")) {
  const anchor = `  const handleAutomaticContinue = async () => {`;
  if (!s.includes(anchor)) throw new Error("ANCHOR 3");
  s = s.replace(anchor, `  const isContinueButton = (button: Element): boolean => {
    if (button.matches('[data-test$="-chevron"], [data-test$="-clear"]'))
      return false;
    const text = normalizedText(button.textContent ?? "");
    return text === "continue" || text === "\u0645\u062a\u0627\u0628\u0639\u0629";
  };

${anchor}`);
}

// 3) accept the gate button on the automatic tab
const oldBtn = `    const button = target.closest("button");
    if (button && scope.contains(button)) {
      const continueTrigger = continueButton(scope, button);
      if (continueTrigger) {`;
const newBtn = `    const button = target.closest("button");
    if (button && scope.contains(button)) {
      const continueTrigger =
        continueButton(scope, button) ??
        (tab === "automatic" && isContinueButton(button) ? button : null);
      if (continueTrigger) {`;
if (!s.includes(oldBtn)) throw new Error("ANCHOR 4");
s = s.replace(oldBtn, newBtn);

fs.writeFileSync(veh, s, "utf8");
console.log("wired:", s.includes("isContinueButton(button)"));
