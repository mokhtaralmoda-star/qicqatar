import fs from "node:fs";

function replaceFn(source, marker, next) {
  const at = source.indexOf(marker);
  if (at < 0) throw new Error("ANCHOR " + marker);
  let depth = 0;
  let end = -1;
  for (let i = source.indexOf("{", at) + 1; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === "{") depth += 1;
    else if (ch === "}") {
      if (depth === 0) { end = i; break; }
      depth -= 1;
    }
  }
  if (end < 0) throw new Error("ANCHOR end");
  return source.slice(0, at) + next + source.slice(end + 1);
}

const generic = `  const attachHint = (
    _rootTest?: string,
    _kind?: string
  ) => {
    scope.querySelectorAll<HTMLElement>(".question-button").forEach(icon => {
      if (icon.dataset.localHint) return;
      const fieldRoot = icon.closest<HTMLElement>(".ds-base-input");
      const label =
        fieldRoot?.querySelector<HTMLElement>(".ds-base-input__label")
          ?.textContent ?? "";
      const kind = LABELS.find(([pattern]) => pattern.test(label))?.[1];
      if (!kind) return;
      icon.dataset.localHint = kind;
      icon.style.pointerEvents = "auto";
      icon.style.cursor = "pointer";
    });
  };`;

const a = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(a, "utf8").replace(/\r\n/g, "\n");
s = s.replace(
  `  const attachHint = (`,
  `  const LABELS: Array<[RegExp, string]> = [
    [/\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f/, "seats"],
    [/\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a/, "cylinders"],
  ];
${generic}`
);
s = replaceFn(s, `  const attachHint = (\n    _rootTest?: string,`, generic.slice(0));
s = s.replace(
  `      const root = icon.closest<HTMLElement>("[data-test]");
      const kind = hintKinds.find(
        ([test]) => root?.getAttribute("data-test") === test
      )?.[1];
      if (kind) return kind;`,
  `      const kind = icon.getAttribute("data-local-hint");
      if (kind) return kind;`
);
fs.writeFileSync(a, s, "utf8");
console.log("controls:", s.includes("LABELS"), s.includes('icon.getAttribute("data-local-hint")'));

const b = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(b, "utf8").replace(/\r\n/g, "\n");
m = m.replace(
  `  const attachHint = (`,
  `  const LABELS: Array<[RegExp, string]> = [
    [/\\u062a\\u0627\\u0631\\u064a\\u062e \\u062a\\u0633\\u062c\\u064a\\u0644/, "registrationDate"],
    [/\\u0627\\u0644\\u0628\\u0637\\u0627\\u0642\\u0629/, "userId"],
  ];
${generic}`
);
m = replaceFn(m, `  const attachHint = (\n    _rootTest?: string,`, generic.slice(0));
m = m.replace(
  `      const root = icon.closest<HTMLElement>("[data-test]");
      const kind = detailHintKinds.find(
        ([test]) => root?.getAttribute("data-test") === test
      )?.[1];
      if (kind) return kind;`,
  `      const kind = icon.getAttribute("data-local-hint");
      if (kind) return kind;`
);
fs.writeFileSync(b, m, "utf8");
console.log("details:", m.includes("LABELS"), m.includes('icon.getAttribute("data-local-hint")'));
