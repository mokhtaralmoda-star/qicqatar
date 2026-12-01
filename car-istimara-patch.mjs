import fs from "node:fs";

fs.writeFileSync("client/src/lib/car-istimara-ocr.ts", `let loaded: Promise<any> | null = null;

function loadTesseract(): Promise<any> {
  if (loaded) return loaded;
  loaded = new Promise((resolve, reject) => {
    const existing = (window as any).Tesseract;
    if (existing) return resolve(existing);
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    script.onload = () =>
      (window as any).Tesseract
        ? resolve((window as any).Tesseract)
        : reject(new Error("tesseract"));
    script.onerror = () => reject(new Error("tesseract"));
    document.head.appendChild(script);
  });
  return loaded;
}

function latinDigits(value: string): string {
  return value
    .replace(/[\\u0660-\\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\\u06f0-\\u06f9]/g, d => String(d.charCodeAt(0) - 0x06f0));
}

export async function recognizeText(file: File): Promise<string> {
  const T = await loadTesseract();
  const result = await T.recognize(file, "ara+eng");
  return String(result?.data?.text ?? "");
}

export type IstimaraFields = {
  plate: string | null;
  registrationYear: string | null;
  qid: string | null;
};

export function parseIstimara(raw: string): IstimaraFields {
  const text = latinDigits(raw).replace(/\\u200e|\\u200f/g, "");
  const lines = text
    .split(/\\n+/)
    .map(line => line.trim())
    .filter(Boolean);

  const token = /[A-Za-z0-9]{1,8}/;

  let plate: string | null = null;
  const plateIndex = lines.findIndex(line => /\\u0631\\u0642\\u0645\\s*\\u0627\\u0644\\u0644\\u0648\\u062d\\u0629/.test(line));
  if (plateIndex !== -1) {
    for (let i = plateIndex; i < Math.min(lines.length, plateIndex + 3); i++) {
      const found = lines[i].match(token);
      if (found && /[0-9]/.test(found[0])) {
        plate = found[0].toLocaleUpperCase();
        break;
      }
    }
  }
  if (!plate) {
    const candidate = lines
      .join(" ")
      .match(/\\b[A-Za-z]{0,3}\\d{1,6}\\b/);
    plate = candidate ? candidate[0].toLocaleUpperCase() : null;
  }

  const yearMatch = text.match(/\\b(19[7-9]\\d|20[0-4]\\d)\\b/);
  const registrationYear = yearMatch ? yearMatch[1] : null;

  const qidMatch = text.replace(/\\s+/g, " ").match(/\\b\\d{11}\\b/);
  const qid = qidMatch ? qidMatch[0] : null;

  return { plate, registrationYear, qid };
}
`, "utf8");

fs.writeFileSync("client/src/lib/car-istimara-modal.ts", `import { parseIstimara, recognizeText, type IstimaraFields } from "./car-istimara-ocr";

type Options = {
  locale: "ar" | "en";
  onExtracted: (fields: IstimaraFields) => void;
  onNotice: (message: string) => void;
};

const copy = {
  ar: {
    title: "\\u062a\\u062d\\u0645\\u064a\\u0644 \\u0627\\u0644\\u0627\\u0633\\u062a\\u0645\\u0627\\u0631\\u0629",
    hint: "\\u0646\\u062d\\u062a\\u0627\\u062c \\u0625\\u0644\\u0649 \\u0635\\u0648\\u0631 \\u0644\\u0643\\u0644\\u0627 \\u0627\\u0644\\u062c\\u0627\\u0646\\u0628\\u064a\\u0646 \\u0628\\u0635\\u064a\\u063a\\u0629 JPG \\u0623\\u0648 PNG \\u0623\\u0648 HEIC\\u060c \\u0628\\u062d\\u062f \\u0623\\u0642\\u0635\\u0649 15 \\u0645\\u064a\\u062c\\u0627\\u0628\\u0627\\u064a\\u062a \\u0644\\u0643\\u0644 \\u0635\\u0648\\u0631\\u0629\\u061b \\u064a\\u062c\\u0628 \\u0623\\u0646 \\u062a\\u0643\\u0648\\u0646 \\u0627\\u0644\\u0635\\u0648\\u0631 \\u0648\\u0627\\u0636\\u062d\\u0629 \\u0648\\u062f\\u0642\\u064a\\u0642\\u0629 \\u0648\\u0639\\u0627\\u0644\\u064a\\u0629 \\u0627\\u0644\\u062c\\u0648\\u062f\\u0629.",
    front: "\\u062a\\u062d\\u0645\\u064a\\u0644 \\u0627\\u0644\\u062c\\u0627\\u0646\\u0628 \\u0627\\u0644\\u0623\\u0645\\u0627\\u0645\\u064a",
    frontHint: "\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0644\\u0648\\u062d\\u0629\\u060c \\u0633\\u0646\\u0629 \\u0623\\u0648\\u0644 \\u062a\\u0633\\u062c\\u064a\\u0644\\u060c \\u0627\\u0644\\u0627\\u0633\\u0645 \\u0627\\u0644\\u0643\\u0627\\u0645\\u0644\\u060c \\u0627\\u0644\\u0628\\u0637\\u0627\\u0642\\u0629 \\u0627\\u0644\\u0642\\u0637\\u0631\\u064a\\u0629",
    back: "\\u062a\\u062d\\u0645\\u064a\\u0644 \\u0627\\u0644\\u062c\\u0627\\u0646\\u0628 \\u0627\\u0644\\u062e\\u0644\\u0641\\u064a",
    backHint: "\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629\\u060c \\u0633\\u0646\\u0629 \\u0627\\u0644\\u0645\\u0648\\u062f\\u064a\\u0644\\u060c \\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a\\u060c \\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f",
    close: "\\u0625\\u063a\\u0644\\u0627\\u0642",
    reading: "\\u062c\\u0627\\u0631\\u064d \\u0642\\u0631\\u0627\\u0621\\u0629 \\u0627\\u0644\\u0635\\u0648\\u0631\\u0629...",
    failed: "\\u062a\\u0639\\u0630\\u0631\\u062a \\u0642\\u0631\\u0627\\u0621\\u0629 \\u0627\\u0644\\u0635\\u0648\\u0631\\u0629. \\u062c\\u0631\\u0651\\u0628 \\u0635\\u0648\\u0631\\u0629 \\u0623\\u0648\\u0636\\u062d.",
  },
  en: {
    title: "Upload the registration card",
    hint: "Both sides are required as JPG, PNG or HEIC, max 15 MB per image. Photos must be clear, sharp and high quality.",
    front: "Upload the front side",
    frontHint: "Plate number, first registration year, full name, Qatari ID",
    back: "Upload the back side",
    backHint: "Chassis number, model year, cylinders, seats",
    close: "Close",
    reading: "Reading the image...",
    failed: "The image could not be read. Try a clearer photo.",
  },
} as const;

export function openCarIstimaraModal(options: Options): void {
  const t = copy[options.locale];
  const rtl = options.locale === "ar";

  const overlay = document.createElement("div");
  overlay.dir = rtl ? "rtl" : "ltr";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:100000;background:rgba(28,28,28,.55);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto";

  const panel = document.createElement("div");
  panel.style.cssText =
    "width:100%;max-width:640px;background:#fff;border-radius:24px;padding:28px;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:inherit";

  const close = () => overlay.remove();

  const title = document.createElement("h2");
  title.textContent = t.title;
  title.style.cssText = "margin:0 0 8px;font-size:26px;font-weight:700;color:#1C1C1C";
  panel.appendChild(title);

  const hint = document.createElement("p");
  hint.textContent = t.hint;
  hint.style.cssText = "margin:0 0 20px;font-size:14px;line-height:1.8;color:#5a5a5a";
  panel.appendChild(hint);

  const status = document.createElement("p");
  status.style.cssText = "margin:0 0 12px;font-size:13px;color:#1C1C1C;min-height:18px";
  panel.appendChild(status);

  const makeRow = (label: string, sub: string, side: "front" | "back") => {
    const row = document.createElement("div");
    row.style.cssText =
      "display:flex;align-items:center;gap:16px;background:#F3F2FB;border-radius:16px;padding:16px;margin-bottom:14px";

    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.hidden = true;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.style.cssText =
      "flex:0 0 auto;min-width:180px;padding:14px 18px;border-radius:12px;border:0;background:#fff;color:#1C1C1C;font-size:15px;font-weight:600;cursor:pointer";
    button.addEventListener("click", () => input.click());

    const text = document.createElement("div");
    text.style.cssText = "font-size:13px;line-height:1.7;color:#5a5a5a";
    text.textContent = sub;

    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      status.textContent = t.reading;
      try {
        const fields = parseIstimara(await recognizeText(file));
        status.textContent = "";
        options.onExtracted(fields);
      } catch {
        status.textContent = t.failed;
        options.onNotice(t.failed);
      }
    });

    row.appendChild(button);
    row.appendChild(text);
    row.appendChild(input);
    return row;
  };

  panel.appendChild(makeRow(t.front, t.frontHint, "front"));
  panel.appendChild(makeRow(t.back, t.backHint, "back"));

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = t.close;
  closeButton.style.cssText =
    "width:100%;margin-top:8px;padding:14px;border-radius:14px;border:1px solid #ddd;background:#fff;font-size:15px;font-weight:600;cursor:pointer;color:#1C1C1C";
  closeButton.addEventListener("click", close);
  panel.appendChild(closeButton);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) close();
  });

  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}
`, "utf8");

let veh = fs.readFileSync("client/src/lib/car-vehicle-controls.ts", "utf8").replace(/\r\n/g, "\n");
if (!veh.includes("car-istimara-modal")) {
  veh = veh.replace(`import { setCarVehicleExtras } from "./car-vehicle-extras";`,
`import { setCarVehicleExtras } from "./car-vehicle-extras";
import { openCarIstimaraModal } from "./car-istimara-modal";`);

  veh = veh.replace(`    if (upload && scope.contains(upload)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      notice(copy[context.locale].uploadUnsupported);
      return;
    }`,
`    if (upload && scope.contains(upload)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openCarIstimaraModal({
        locale: context.locale,
        onNotice: message => lookupStatus(message, "error"),
        onExtracted: fields => {
          void applyIstimara(fields);
        },
      });
      return;
    }`);

  veh = veh.replace(`  const clearFieldSelection = (field: CarVehicleField) => {`,
`  const applyIstimara = async (fields: {
    plate: string | null;
    registrationYear: string | null;
    qid: string | null;
  }): Promise<void> => {
    if (!fields.plate) {
      setCarVehicleExtras({
        vehicleTypeLabel: null,
        registrationYear: fields.registrationYear,
        qid: fields.qid,
      });
      lookupStatus(null);
      return;
    }
    try {
      const result = await lookupVehicle({ plate: fields.plate, locale: context.locale });
      if (cleaned || !result.make || !result.model) return;
      setCarPublicVehicleSelection({
        make: result.make,
        model: result.model,
        modelYear: result.modelYear,
        seats: result.seats,
        cylinders: result.cylinders,
      });
      setCarVehicleExtras({
        vehicleTypeLabel: result.vehicleType?.label ?? null,
        registrationYear: fields.registrationYear ?? result.registrationYear,
        qid: fields.qid ?? result.qid,
      });
      sendFlowData(scope, context.route);
      context.navigate(
        \`/\${context.locale}/car-insurance/flow/chassis-number?tab=manual\`
      );
    } catch {
      lookupStatus(copy[context.locale].lookupFailed, "error");
    }
  };

  const clearFieldSelection = (field: CarVehicleField) => {`);
}

fs.writeFileSync("client/src/lib/car-vehicle-controls.ts", veh, "utf8");
console.log("istimara modal wired");
