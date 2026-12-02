import fs from "node:fs";

const h = "client/src/lib/car-hint-popup.ts";
let t = fs.readFileSync(h, "utf8").replace(/\r\n/g, "\n");

t = t.replace(
  `type Kind = "vin" | "registrationDate" | "userId";`,
  `type Kind = "vin" | "registrationDate" | "userId" | "seats" | "cylinders";`
);

const extra = `  seats: {
    title: "\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f",
    description:
      "\\u064a\\u0645\\u0643\\u0646 \\u0627\\u0644\\u0639\\u062b\\u0648\\u0631 \\u0639\\u0644\\u0649 \\u0639\\u062f\\u062f \\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0648\\u062c\\u0647 \\u0627\\u0644\\u062e\\u0644\\u0641\\u064a \\u0645\\u0646 \\u0627\\u0644\\u0627\\u0633\\u062a\\u0645\\u0627\\u0631\\u0629 (\\u0628\\u0637\\u0627\\u0642\\u0629 \\u062a\\u0633\\u062c\\u064a\\u0644 \\u0627\\u0644\\u0633\\u064a\\u0627\\u0631\\u0629)",
    image: "seats.png",
  },
  cylinders: {
    title: "\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a",
    description:
      "\\u064a\\u0645\\u0643\\u0646 \\u0627\\u0644\\u0639\\u062b\\u0648\\u0631 \\u0639\\u0644\\u0649 \\u0639\\u062f\\u062f \\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0648\\u062c\\u0647 \\u0627\\u0644\\u062e\\u0644\\u0641\\u064a \\u0645\\u0646 \\u0627\\u0644\\u0627\\u0633\\u062a\\u0645\\u0627\\u0631\\u0629 (\\u0628\\u0637\\u0627\\u0642\\u0629 \\u062a\\u0633\\u062c\\u064a\\u0644 \\u0627\\u0644\\u0633\\u064a\\u0627\\u0631\\u0629)",
    image: "cylinders.png",
  },
};`;

t = t.replace(/\n\};\n\nconst CSS/, `\n${extra}\n\nconst CSS`);
if (!t.includes("cylinders.png")) throw new Error("ANCHOR copy");
fs.writeFileSync(h, t, "utf8");
console.log("kinds:", t.includes('"seats" | "cylinders"'));

const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const fnAt = s.indexOf("  const attachChassisHint = (input: HTMLInputElement) => {");
if (fnAt < 0) throw new Error("ANCHOR attach");
let depth = 0;
let end = -1;
for (let i = s.indexOf("{", fnAt) + 1; i < s.length; i += 1) {
  const ch = s[i];
  if (ch === "{") depth += 1;
  else if (ch === "}") {
    if (depth === 0) {
      end = i;
      break;
    }
    depth -= 1;
  }
}
if (end < 0) throw new Error("ANCHOR end");

const newFn = `  const attachHint = (rootTest: string, kind: "vin" | "seats" | "cylinders") => {
    const host = scope.querySelector<HTMLElement>(\`[data-test="\${rootTest}"]\`);
    const trigger = host?.querySelector<HTMLElement>(".question-button");
    if (!host || !trigger || trigger.dataset.localHint === "1") return;
    trigger.dataset.localHint = "1";
    trigger.style.cursor = "pointer";
    trigger.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      if (kind === "vin") {
        const input = vinInput(scope);
        if (input) openChassisHint(input);
        return;
      }
      openCarHintPopup({ kind, locale: context.locale });
    });
  };`;

s = s.slice(0, fnAt) + newFn + s.slice(end + 1);

const early = `  const hintInput = vinInput(scope);\n  if (hintInput) attachChassisHint(hintInput);\n`;
if (s.includes(early)) s = s.replace(early, "");

const init = `  }\n  syncFields();`;
if (!s.includes(init)) throw new Error("ANCHOR init");
s = s.replace(
  init,
  `  }
  attachHint("vin-input-root", "vin");
  attachHint("seats-input-input-root", "seats");
  attachHint("cylinders-input-input-root", "cylinders");
  syncFields();`
);

fs.writeFileSync(p, s, "utf8");
console.log("attach:", s.includes('attachHint("seats-input-input-root", "seats");'));
