import fs from "node:fs";

fs.writeFileSync("client/src/lib/car-istimara-modal.ts", `import { parseIstimara, recognizeText, type IstimaraFields } from "./car-istimara-ocr";

type Options = {
  locale: "ar" | "en";
  onSubmit: (fields: IstimaraFields) => void;
};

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
    cylinders: "\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a",
    seats: "\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f",
    next: "\\u0645\\u062a\\u0627\\u0628\\u0639\\u0629",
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
    cylinders: "Cylinders",
    seats: "Seats",
    next: "Continue",
    reading: "Reading the image...",
    failed: "The image could not be read; you can type the values.",
  },
} as const;

export function openCarIstimaraModal(options: Options): void {
  const t = copy[options.locale];

  const overlay = document.createElement("div");
  overlay.dir = options.locale === "ar" ? "rtl" : "ltr";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:100000;background:rgba(28,28,28,.55);display:flex;align-items:flex-start;justify-content:center;padding:32px 16px;overflow:auto";

  const panel = document.createElement("div");
  panel.style.cssText =
    "position:relative;width:100%;max-width:620px;background:#fff;border-radius:28px;padding:28px 26px;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:inherit;color:#1C1C1C";

  const close = () => overlay.remove();

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.textContent = "\\u00d7";
  closeButton.style.cssText =
    "position:absolute;top:18px;inset-inline-start:18px;width:34px;height:34px;border:0;background:transparent;font-size:26px;line-height:1;color:#8a8a8a;cursor:pointer";
  closeButton.addEventListener("click", close);
  panel.appendChild(closeButton);

  const title = document.createElement("h2");
  title.textContent = t.title;
  title.style.cssText = "margin:0 0 10px;font-size:26px;font-weight:700;text-align:center";
  panel.appendChild(title);

  const hint = document.createElement("p");
  hint.textContent = t.hint;
  hint.style.cssText =
    "margin:0 auto 18px;max-width:430px;font-size:13px;line-height:1.8;color:#6b6b6b;text-align:center";
  panel.appendChild(hint);

  const status = document.createElement("p");
  status.style.cssText = "margin:0 0 10px;font-size:13px;color:#1C1C1C;min-height:18px;text-align:center";
  panel.appendChild(status);

  const values: Record<string, string> = {};

  const field = (key: string, label: string) => {
    const row = document.createElement("label");
    row.style.cssText =
      "display:block;background:#F5F4FB;border:1px solid #EDEBF7;border-radius:14px;padding:10px 14px;margin-bottom:10px;text-align:start";

    const caption = document.createElement("span");
    caption.textContent = label;
    caption.style.cssText = "display:block;font-size:11px;color:#7c7c8a;margin-bottom:2px";
    row.appendChild(caption);

    const input = document.createElement("input");
    input.type = "text";
    input.autocomplete = "off";
    input.style.cssText =
      "display:block;width:100%;border:0;background:transparent;font-size:17px;font-weight:600;color:#1C1C1C;outline:none;padding:0";
    input.addEventListener("input", () => {
      values[key] = input.value.trim();
    });
    row.appendChild(input);

    panel.appendChild(row);
    return input;
  };

  const heading = (text: string) => {
    const node = document.createElement("h3");
    node.textContent = text;
    node.style.cssText = "margin:18px 0 10px;font-size:18px;font-weight:700;text-align:start";
    panel.appendChild(node);
  };

  const uploadRow = (label: string, side: "front" | "back") => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.hidden = true;
    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      status.textContent = t.reading;
      try {
        const parsed = parseIstimara(await recognizeText(file));
        status.textContent = "";
        const fill = (key: string, value: string | null) => {
          if (!value) return;
          values[key] = value;
          const target = inputs[key];
          if (target) target.value = value;
        };
        if (side === "front") {
          fill("plate", parsed.plate);
          fill("regYear", parsed.registrationYear);
          fill("qid", parsed.qid);
        } else {
          fill("plate", parsed.plate);
          fill("regYear", parsed.registrationYear);
        }
      } catch {
        status.textContent = t.failed;
      }
    });

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.style.cssText =
      "display:block;width:100%;padding:14px;border-radius:14px;border:1px dashed #C9C5E6;background:#fff;font-size:15px;font-weight:600;color:#4B3F8F;cursor:pointer;margin-bottom:12px";
    button.addEventListener("click", () => input.click());

    panel.appendChild(button);
    panel.appendChild(input);
  };

  heading(t.front);
  uploadRow(t.front, "front");
  const inputs: Record<string, HTMLInputElement> = {
    plate: field("plate", t.plate),
    regYear: field("regYear", t.regYear),
    company: field("company", t.company),
    qid: field("qid", t.qid),
  };

  heading(t.back);
  uploadRow(t.back, "back");
  inputs.modelYear = field("modelYear", t.modelYear);
  inputs.cylinders = field("cylinders", t.cylinders);
  inputs.seats = field("seats", t.seats);

  const next = document.createElement("button");
  next.type = "button";
  next.textContent = t.next;
  next.style.cssText =
    "display:block;width:100%;margin-top:16px;padding:16px;border-radius:16px;border:0;background:#5B4BE0;color:#fff;font-size:16px;font-weight:700;cursor:pointer";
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

  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}
`, "utf8");

let veh = fs.readFileSync("client/src/lib/car-vehicle-controls.ts", "utf8").replace(/\r\n/g, "\n");
veh = veh.replace(`      openCarIstimaraModal({
        locale: context.locale,
        onNotice: message => lookupStatus(message, "error"),
        onExtracted: fields => {
          void applyIstimara(fields);
        },
      });`,
`      openCarIstimaraModal({
        locale: context.locale,
        onSubmit: fields => {
          void applyIstimara(fields);
        },
      });`);
fs.writeFileSync("client/src/lib/car-vehicle-controls.ts", veh, "utf8");
console.log("modal rebuilt");
