import fs from "node:fs";

const hint = `const BASE = "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/istimara/";
const STYLE_ID = "qic-hint-popup-style";

type Kind = "vin" | "registrationDate" | "userId";

type Copy = { title: string; description: string; image: string };

const COPY: Record<Kind, Copy> = {
  vin: {
    title: "\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629",
    description:
      "\\u064a\\u0645\\u0643\\u0646 \\u0627\\u0644\\u0639\\u062b\\u0648\\u0631 \\u0639\\u0644\\u0649 \\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629 \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0648\\u062c\\u0647 \\u0627\\u0644\\u062e\\u0644\\u0641\\u064a \\u0644\\u0628\\u0637\\u0627\\u0642\\u0629 \\u062a\\u0633\\u062c\\u064a\\u0644 \\u0627\\u0644\\u0633\\u064a\\u0627\\u0631\\u0629) \\u0648\\u0647\\u0648 \\u0645\\u0643\\u0648\\u0651\\u0646 \\u0645\\u0646 17 \\u0631\\u0642\\u0645 \\u0648\\u062d\\u0631\\u0641)",
    image: "vin.png",
  },
  registrationDate: {
    title: "\\u0633\\u0646\\u0629 \\u0623\\u0648\\u0644 \\u062a\\u0633\\u062c\\u064a\\u0644",
    description:
      "\\u064a\\u0645\\u0643\\u0646 \\u0627\\u0644\\u0639\\u062b\\u0648\\u0631 \\u0639\\u0644\\u0649 \\u0633\\u0646\\u0629 \\u0623\\u0648\\u0644 \\u062a\\u0633\\u062c\\u064a\\u0644 \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0648\\u062c\\u0647 \\u0627\\u0644\\u0623\\u0645\\u0627\\u0645\\u064a \\u0645\\u0646 \\u0627\\u0644\\u0627\\u0633\\u062a\\u0645\\u0627\\u0631\\u0629 (\\u0628\\u0637\\u0627\\u0642\\u0629 \\u062a\\u0633\\u062c\\u064a\\u0644 \\u0627\\u0644\\u0633\\u064a\\u0627\\u0631\\u0629)",
    image: "reg-date.png",
  },
  userId: {
    title: "\\u0627\\u0644\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0634\\u062e\\u0635\\u064a",
    description:
      "\\u064a\\u0645\\u0643\\u0646 \\u0627\\u0644\\u0639\\u062b\\u0648\\u0631 \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0634\\u062e\\u0635\\u064a \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0648\\u062c\\u0647 \\u0627\\u0644\\u0623\\u0645\\u0627\\u0645\\u064a \\u0645\\u0646 \\u0627\\u0644\\u0627\\u0633\\u062a\\u0645\\u0627\\u0631\\u0629 (\\u0628\\u0637\\u0627\\u0642\\u0629 \\u062a\\u0633\\u062c\\u064a\\u0644 \\u0627\\u0644\\u0633\\u064a\\u0627\\u0631\\u0629)",
    image: "qid-number.png",
  },
};

const CSS = [
  ".qic-hint-overlay{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;padding:24px 16px;overflow:auto;background:rgba(28,28,28,.55)}",
  ".qic-hint-popup{position:relative;width:100%;max-width:520px;background:#fff;border-radius:20px;padding:56px 32px 32px;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:'PP Neue Montreal Arabic',sans-serif;text-align:start}",
  ".qic-hint-close{position:absolute;top:20px;inset-inline-start:20px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:#6f6a8a;font-size:26px;line-height:1;cursor:pointer}",
  ".qic-hint-title{margin:0 0 12px;font-size:24px;line-height:32px;font-weight:600;color:#1c1c1c;text-align:start}",
  ".qic-hint-desc{margin:0 0 20px;font-size:16px;line-height:26px;color:#53555c;text-align:start}",
  ".qic-hint-img{display:block;width:100%;height:auto;border-radius:12px;background:#f1effa}",
];

function inject(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS.join("");
  document.head.appendChild(style);
}

export function openCarHintPopup(input: {
  kind: Kind;
  locale: "ar" | "en";
  onImageClick?: () => void;
}): () => void {
  inject();
  const copy = COPY[input.kind];

  const overlay = document.createElement("div");
  overlay.className = "qic-hint-overlay";
  overlay.dir = input.locale === "ar" ? "rtl" : "ltr";

  const popup = document.createElement("div");
  popup.className = "qic-hint-popup";
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-modal", "true");

  const close = document.createElement("button");
  close.type = "button";
  close.className = "qic-hint-close";
  close.setAttribute("aria-label", "close");
  close.textContent = "\\u00d7";

  const title = document.createElement("h2");
  title.className = "qic-hint-title";
  title.textContent = copy.title;

  const desc = document.createElement("p");
  desc.className = "qic-hint-desc";
  desc.textContent = copy.description;

  const image = document.createElement("img");
  image.className = "qic-hint-img";
  image.src = BASE + copy.image;
  image.alt = "";
  if (input.onImageClick) {
    image.style.cursor = "pointer";
    image.addEventListener("click", () => input.onImageClick?.());
  }

  const dispose = () => overlay.remove();
  close.addEventListener("click", dispose);
  overlay.addEventListener("click", event => {
    if (event.target === overlay) dispose();
  });

  popup.appendChild(close);
  popup.appendChild(title);
  popup.appendChild(desc);
  popup.appendChild(image);
  overlay.appendChild(popup);
  document.body.appendChild(overlay);
  return dispose;
}
`;
fs.writeFileSync("client/src/lib/car-hint-popup.ts", hint, "utf8");
console.log("module:", hint.includes("openCarHintPopup"));

const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
s = s.replace(
  `import { setCarVehicleExtras } from "./car-vehicle-extras";`,
  `import { setCarVehicleExtras } from "./car-vehicle-extras";\nimport { openCarHintPopup } from "./car-hint-popup";`
);
const fnAt = s.indexOf("  const openChassisHint = (input: HTMLInputElement) => {");
if (fnAt < 0) throw new Error("ANCHOR openChassisHint");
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
const newFn = `  const openChassisHint = (input: HTMLInputElement) => {
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/*";
    picker.setAttribute("capture", "environment");
    picker.style.display = "none";
    picker.addEventListener("change", async () => {
      const file = picker.files && picker.files[0];
      picker.value = "";
      if (!file) return;
      try {
        const body = new FormData();
        body.append("image", file, file.name || "istimara.jpg");
        const response = await fetch("/api/v3/ocr-istimara-back-side", {
          method: "POST",
          body,
        });
        if (!response.ok) throw new Error("HTTP " + response.status);
        const data = (await response.json()) as { vin?: string };
        const vin =
          typeof data.vin === "string" ? data.vin.trim().toLocaleUpperCase() : "";
        if (!vin) throw new Error("no-vin");
        input.value = vin;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      } catch {
        lookupStatus(copy[context.locale].lookupFailed, "error");
      }
    });
    document.body.appendChild(picker);
    openCarHintPopup({
      kind: "vin",
      locale: context.locale,
      onImageClick: () => picker.click(),
    });
  };`;
s = s.slice(0, fnAt) + newFn + s.slice(end + 1);
fs.writeFileSync(p, s, "utf8");
console.log("controls:", s.includes('openCarHintPopup({\n      kind: "vin"'));

const d = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(d, "utf8").replace(/\r\n/g, "\n");
m = m.replace(
  `import { installCarMoreDetailsDob } from "./car-more-details-dob";`,
  `import { installCarMoreDetailsDob } from "./car-more-details-dob";\nimport { openCarHintPopup } from "./car-hint-popup";`
);
const installAnchor = `  installField("registrationYear");`;
if (!m.includes(installAnchor)) throw new Error("ANCHOR installField");
m = m.replace(
  installAnchor,
  `${installAnchor}

  const attachHint = (
    rootTest: string,
    kind: "registrationDate" | "userId"
  ) => {
    const root = scope.querySelector<HTMLElement>(
      \`[data-test="\${rootTest}"]\`
    );
    const trigger = root?.querySelector<HTMLElement>(".question-button");
    if (!root || !trigger || trigger.dataset.localHint === "1") return;
    trigger.dataset.localHint = "1";
    trigger.style.cursor = "pointer";
    trigger.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      openCarHintPopup({ kind, locale: context.locale });
    });
  };
  attachHint("first-reg-date-select-input-root", "registrationDate");
  attachHint("qid-input-root", "userId");`
);
fs.writeFileSync(d, m, "utf8");
console.log("details:", m.includes('attachHint("qid-input-root", "userId");'));
