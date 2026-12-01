import fs from "node:fs";

fs.writeFileSync("client/src/lib/car-istimara-modal.ts", `import { parseIstimara, recognizeText, type IstimaraFields } from "./car-istimara-ocr";

type Options = {
  locale: "ar" | "en";
  onSubmit: (fields: IstimaraFields) => void;
};

const FRONT_IMG =
  "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/FrontSide-CAe3fRvr.png";
const BACK_IMG =
  "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/BackSide-D6S4-9SJ.png";

const copy = {
  ar: {
    title: "\\u062a\\u062d\\u0645\\u064a\\u0644 \\u0627\\u0644\\u0627\\u0633\\u062a\\u0645\\u0627\\u0631\\u0629",
    hint: "\\u0646\\u062d\\u062a\\u0627\\u062c \\u0625\\u0644\\u0649 \\u0635\\u0648\\u0631 \\u0644\\u0643\\u0644\\u0627 \\u0627\\u0644\\u062c\\u0627\\u0646\\u0628\\u064a\\u0646 \\u0628\\u0635\\u064a\\u063a\\u0629 JPG \\u0623\\u0648 PNG \\u0623\\u0648 HEIC\\u060c \\u0628\\u062d\\u062f \\u0623\\u0642\\u0635\\u0649 15 \\u0645\\u064a\\u062c\\u0627\\u0628\\u0627\\u064a\\u062a \\u0644\\u0643\\u0644 \\u0635\\u0648\\u0631\\u0629\\u061b \\u064a\\u062c\\u0628 \\u0623\\u0646 \\u062a\\u0643\\u0648\\u0646 \\u0627\\u0644\\u0635\\u0648\\u0631 \\u0648\\u0627\\u0636\\u062d\\u0629 \\u0648\\u062f\\u0642\\u064a\\u0642\\u0629 \\u0648\\u0639\\u0627\\u0644\\u064a\\u0629 \\u0627\\u0644\\u062c\\u0648\\u062f\\u0629.",
    front: "\\u062a\\u062d\\u0645\\u064a\\u0644 \\u0627\\u0644\\u062c\\u0627\\u0646\\u0628 \\u0627\\u0644\\u0623\\u0645\\u0627\\u0645\\u064a",
    back: "\\u0627\\u0644\\u062c\\u0627\\u0646\\u0628 \\u0627\\u0644\\u062e\\u0644\\u0641\\u064a \\u0644\\u0644\\u0627\\u0633\\u062a\\u0645\\u0627\\u0631\\u0629",
    plate: "\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0644\\u0648\\u062d\\u0629",
    regYear: "\\u062a\\u0627\\u0631\\u064a\\u062e \\u062a\\u0633\\u062c\\u064a\\u0644 \\u0627\\u0644\\u0633\\u064a\\u0627\\u0631\\u0629",
    company: "\\u0627\\u0644\\u0634\\u0631\\u0643\\u0629",
    qid: "\\u0631\\u0642\\u0645 \\u0628\\u0637\\u0627\\u0642\\u0629 \\u0627\\u0644\\u0634\\u0631\\u0643\\u0629",
    modelYear: "\\u0633\\u0646\\u0629 \\u0627\\u0644\\u0645\\u0648\\u062f\\u064a\\u0644",
    seats: "\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f",
    cylinders: "\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a",
    vin: "\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629",
    next: "\\u0645\\u062a\\u0627\\u0628\\u0639\\u0629",
    close: "\\u0625\\u063a\\u0644\\u0627\\u0642",
    reading: "\\u062c\\u0627\\u0631\\u064d \\u0642\\u0631\\u0627\\u0621\\u0629 \\u0627\\u0644\\u0635\\u0648\\u0631\\u0629...",
    failed: "\\u062a\\u0639\\u0630\\u0631\\u062a \\u0642\\u0631\\u0627\\u0621\\u0629 \\u0627\\u0644\\u0635\\u0648\\u0631\\u0629\\u061b \\u064a\\u0645\\u0643\\u0646\\u0643 \\u0643\\u062a\\u0627\\u0628\\u0629 \\u0627\\u0644\\u0628\\u064a\\u0627\\u0646\\u0627\\u062a \\u064a\\u062f\\u0648\\u064a\\u064b\\u0627.",
  },
  en: {
    title: "Upload the registration card",
    hint: "Both sides are required as JPG, PNG or HEIC, max 15 MB per image. Photos must be clear, sharp and high quality.",
    front: "Upload the front side",
    back: "Back side of the card",
    plate: "Plate number",
    regYear: "Registration year",
    company: "Company",
    qid: "Company card number",
    modelYear: "Model year",
    seats: "Seats",
    cylinders: "Cylinders",
    vin: "Chassis number",
    next: "Continue",
    close: "Close",
    reading: "Reading the image...",
    failed: "The image could not be read; you can type the values.",
  },
} as const;

const flagSvg =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 2h2v20H3z" fill="#8A1538"/><path d="M5 2h13l-3 5 3 5H5z" fill="#8A1538"/><path d="M7 4h6L11 6.5 13 9H7z" fill="#fff"/></svg>';
const chevronSvg =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5.3 8.3 12 15l6.7-6.7" fill="none" stroke="#6b6b7b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const questionSvg =
  '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#6b6b7b" stroke-width="1.8"/><text x="12" y="16" text-anchor="middle" font-size="11" fill="#6b6b7b">?</text></svg>';

export function openCarIstimaraModal(options: Options): void {
  const t = copy[options.locale];
  const rtl = options.locale === "ar";

  const overlay = document.createElement("div");
  overlay.dir = rtl ? "rtl" : "ltr";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:100000;background:rgba(28,28,28,.55);display:flex;align-items:flex-start;justify-content:center;padding:28px 16px;overflow:auto";

  const panel = document.createElement("div");
  panel.style.cssText =
    "position:relative;width:100%;max-width:520px;background:#fff;border-radius:28px;padding:24px 20px 22px;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:inherit;color:#1C1C1C";

  const close = () => overlay.remove();

  const x = document.createElement("button");
  x.type = "button";
  x.textContent = "\\u00d7";
  x.style.cssText =
    "position:absolute;top:14px;inset-inline-start:16px;width:34px;height:34px;border:0;background:transparent;font-size:26px;line-height:1;color:#9a9a9a;cursor:pointer";
  x.addEventListener("click", close);
  panel.appendChild(x);

  const title = document.createElement("h2");
  title.textContent = t.title;
  title.style.cssText = "margin:0 0 10px;font-size:25px;font-weight:700;text-align:center";
  panel.appendChild(title);

  const hint = document.createElement("p");
  hint.textContent = t.hint;
  hint.style.cssText =
    "margin:0 auto 16px;max-width:380px;font-size:12px;line-height:1.9;color:#6b6b6b;text-align:center";
  panel.appendChild(hint);

  const status = document.createElement("p");
  status.style.cssText = "margin:0 0 8px;font-size:12px;color:#1C1C1C;min-height:14px;text-align:center";
  panel.appendChild(status);

  const values: Record<string, string> = {};
  const inputs: Record<string, HTMLInputElement> = {};

  const heading = (text: string) => {
    const node = document.createElement("h3");
    node.textContent = text;
    node.style.cssText = "margin:16px 0 8px;font-size:17px;font-weight:700;text-align:start";
    panel.appendChild(node);
  };

  const field = (
    key: string,
    label: string,
    container: HTMLElement,
    icon?: "flag" | "chevron" | "question"
  ) => {
    const row = document.createElement("label");
    row.style.cssText =
      "position:relative;display:block;background:#F5F4FB;border:1px solid #EDEBF7;border-radius:14px;padding:9px 14px;margin-bottom:9px;text-align:start";
    if (icon === "flag") row.style.paddingInlineStart = "46px";
    if (icon === "chevron" || icon === "question") row.style.paddingInlineEnd = "40px";

    const caption = document.createElement("span");
    caption.textContent = label;
    caption.style.cssText = "display:block;font-size:11px;color:#8b8b99;margin-bottom:2px";
    row.appendChild(caption);

    const input = document.createElement("input");
    input.type = "text";
    input.autocomplete = "off";
    input.style.cssText =
      "display:block;width:100%;border:0;background:transparent;font-size:17px;font-weight:600;outline:none;padding:0";
    input.addEventListener("input", () => {
      values[key] = input.value.trim();
    });
    row.appendChild(input);

    if (icon) {
      const mark = document.createElement("span");
      mark.style.cssText =
        icon === "flag"
          ? "position:absolute;inset-inline-start:14px;top:50%;transform:translateY(-50%);display:flex"
          : "position:absolute;inset-inline-end:12px;top:50%;transform:translateY(-50%);display:flex;opacity:.75";
      mark.innerHTML = icon === "flag" ? flagSvg : icon === "chevron" ? chevronSvg : questionSvg;
      row.appendChild(mark);
    }

    container.appendChild(row);
    inputs[key] = input;
  };

  const uploadCard = (
    label: string,
    preview: string,
    host: HTMLElement,
    side: "front" | "back"
  ) => {
    const card = document.createElement("div");
    card.style.cssText =
      "display:flex;align-items:center;gap:12px;background:#F5F4FB;border-radius:16px;padding:10px;margin-bottom:10px";

    const thumb = document.createElement("div");
    thumb.style.cssText = "flex:0 0 128px;height:72px;border-radius:10px;overflow:hidden;background:#fff";
    const img = document.createElement("img");
    img.src = preview;
    img.alt = label;
    img.style.cssText = "width:100%;height:100%;object-fit:cover";
    thumb.appendChild(img);

    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.hidden = true;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.style.cssText =
      "display:block;width:100%;padding:14px;border-radius:12px;border:1px solid #E2DFF0;background:#fff;font-size:15px;font-weight:600;color:#1C1C1C;cursor:pointer";
    button.addEventListener("click", () => input.click());

    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      thumb.replaceChildren();
      const previewImage = document.createElement("img");
      previewImage.src = URL.createObjectURL(file);
      previewImage.style.cssText = "width:100%;height:100%;object-fit:cover";
      thumb.appendChild(previewImage);
      host.style.display = "block";
      status.textContent = t.reading;
      try {
        const parsed = parseIstimara(await recognizeText(file));
        status.textContent = "";
        const fill = (key: string, value: string | null) => {
          if (!value) return;
          values[key] = value;
          if (inputs[key]) inputs[key].value = value;
        };
        fill("plate", parsed.plate);
        fill("regYear", parsed.registrationYear);
        fill("vin", parsed.vin);
        if (side === "front") fill("qid", parsed.qid);
      } catch {
        status.textContent = t.failed;
      }
    });

    card.appendChild(button);
    card.appendChild(thumb);
    card.appendChild(input);
    panel.appendChild(card);
    panel.appendChild(host);
  };

  const frontFields = document.createElement("div");
  frontFields.style.cssText = "display:none";
  const backFields = document.createElement("div");
  backFields.style.cssText = "display:none";

  heading(t.front);
  uploadCard(t.front, FRONT_IMG, frontFields, "front");
  field("plate", t.plate, frontFields, "flag");
  field("regYear", t.regYear, frontFields, "chevron");
  field("company", t.company, frontFields);
  field("qid", t.qid, frontFields);

  heading(t.back);
  uploadCard(t.back, BACK_IMG, backFields, "back");
  field("modelYear", t.modelYear, backFields, "chevron");
  field("seats", t.seats, backFields, "chevron");
  field("cylinders", t.cylinders, backFields, "chevron");

  heading(t.vin);
  const vinHolder = document.createElement("div");
  panel.appendChild(vinHolder);
  field("vin", t.vin, vinHolder, "question");

  const next = document.createElement("button");
  next.type = "button";
  next.textContent = "\\u2190 " + t.next;
  next.style.cssText =
    "display:block;width:100%;margin-top:14px;padding:16px;border-radius:14px;border:0;background:#5B4BE0;color:#fff;font-size:16px;font-weight:700;cursor:pointer";
  next.addEventListener("click", () => {
    const plate = (values.plate ?? "").replace(/\\s+/g, "").toLocaleUpperCase() || null;
    close();
    options.onSubmit({
      plate,
      registrationYear: values.regYear ?? null,
      qid: values.qid ?? null,
    });
  });
  panel.appendChild(next);

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = t.close;
  closeButton.style.cssText =
    "display:block;width:100%;margin-top:9px;padding:15px;border-radius:14px;border:1px solid #E2DFF0;background:#fff;font-size:15px;font-weight:600;color:#1C1C1C;cursor:pointer";
  closeButton.addEventListener("click", close);
  panel.appendChild(closeButton);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) close();
  });

  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}
`, "utf8");

// parser: also return the chassis
let ocr = fs.readFileSync("client/src/lib/car-istimara-ocr.ts", "utf8").replace(/\r\n/g, "\n");
ocr = ocr.replace(`export type IstimaraFields = {
  plate: string | null;
  registrationYear: string | null;
  qid: string | null;
};`, `export type IstimaraFields = {
  plate: string | null;
  registrationYear: string | null;
  qid: string | null;
  vin: string | null;
};`);
ocr = ocr.replace(`  return {
    plate: plate ? plate.toLocaleUpperCase() : null,
    registrationYear,
    qid,
  };`, `  const vin =
    afterLabel(/\\u0631\\u0642\\u0645\\s*\\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629/, /[A-Z0-9]{11,17}/i) ??
    text.match(/\\b[A-HJ-NPR-Z0-9]{17}\\b/i)?.[0] ??
    null;

  return {
    plate: plate ? plate.toLocaleUpperCase() : null,
    registrationYear,
    qid,
    vin: vin ? vin.toLocaleUpperCase() : null,
  };`);
fs.writeFileSync("client/src/lib/car-istimara-ocr.ts", ocr, "utf8");

let veh = fs.readFileSync("client/src/lib/car-vehicle-controls.ts", "utf8").replace(/\r\n/g, "\n");
veh = veh.replace(`  const applyIstimara = async (fields: {
    plate: string | null;
    registrationYear: string | null;
    qid: string | null;
  }): Promise<void> => {`, `  const applyIstimara = async (fields: {
    plate: string | null;
    registrationYear: string | null;
    qid: string | null;
    vin?: string | null;
  }): Promise<void> => {`);
fs.writeFileSync("client/src/lib/car-vehicle-controls.ts", veh, "utf8");

console.log("modal matched to source");
