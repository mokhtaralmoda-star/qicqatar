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

const overlayFn = (kindsType) => `  const attachHint = (
    rootTest: string,
    kind: ${kindsType}
  ) => {
    const host = scope.querySelector<HTMLElement>(\`[data-test="\${rootTest}"]\`);
    const trigger = host?.querySelector<HTMLElement>(".question-button");
    if (!host || !trigger || host.dataset.localHintReady === "1") return;
    host.dataset.localHintReady = "1";
    const overlay = document.createElement("button");
    overlay.type = "button";
    overlay.setAttribute("data-local-hint", kind);
    overlay.setAttribute("aria-label", "hint");
    overlay.style.cssText =
      "position:absolute;background:transparent;border:0;padding:0;margin:0;cursor:pointer;z-index:5";
    const place = () => {
      const wrap = trigger.parentElement;
      if (!wrap) return;
      if (getComputedStyle(wrap).position === "static")
        wrap.style.position = "relative";
      const box = trigger.getBoundingClientRect();
      const host2 = wrap.getBoundingClientRect();
      overlay.style.left = \`\${box.left - host2.left}px\`;
      overlay.style.top = \`\${box.top - host2.top}px\`;
      overlay.style.width = \`\${box.width}px\`;
      overlay.style.height = \`\${box.height}px\`;
      if (!wrap.contains(overlay)) wrap.appendChild(overlay);
    };
    place();
    requestAnimationFrame(place);
  };`;

const a = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(a, "utf8").replace(/\r\n/g, "\n");
s = replaceFn(s, "  const attachHint = (", overlayFn('"vin" | "seats" | "cylinders"'));

const oldBlock = /    const hintTrigger = target\.closest<HTMLElement>\("\.question-button"\);[\s\S]*?\n    \}\n/;
if (!oldBlock.test(s)) throw new Error("ANCHOR onClick controls");
s = s.replace(
  oldBlock,
  `    const hintOverlay = target.closest<HTMLElement>("[data-local-hint]");
    if (hintOverlay && scope.contains(hintOverlay)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const hintKind = hintOverlay.getAttribute("data-local-hint");
      if (hintKind === "vin") {
        const hintInput = vinInput(scope);
        if (hintInput) openChassisHint(hintInput);
      } else if (hintKind === "seats" || hintKind === "cylinders") {
        openCarHintPopup({ kind: hintKind, locale: context.locale });
      }
      return;
    }
`
);
fs.writeFileSync(a, s, "utf8");
console.log("controls:", s.includes("data-local-hint"));

const b = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(b, "utf8").replace(/\r\n/g, "\n");
m = replaceFn(m, "  const attachHint = (", overlayFn('"registrationDate" | "userId"'));
const oldBlock2 = /    const hintTrigger = target\.closest<HTMLElement>\("\.question-button"\);[\s\S]*?\n    \}\n/;
if (!oldBlock2.test(m)) throw new Error("ANCHOR onClick details");
m = m.replace(
  oldBlock2,
  `    const hintOverlay = target.closest<HTMLElement>("[data-local-hint]");
    if (hintOverlay && scope.contains(hintOverlay)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const hintKind = hintOverlay.getAttribute("data-local-hint");
      if (hintKind === "registrationDate" || hintKind === "userId")
        openCarHintPopup({ kind: hintKind, locale: context.locale });
      return;
    }
`
);
fs.writeFileSync(b, m, "utf8");
console.log("details:", m.includes("data-local-hint"));
