import { parseIstimara, recognizeText, type IstimaraFields } from "./car-istimara-ocr";

type Options = {
  locale: "ar" | "en";
  onExtracted: (fields: IstimaraFields) => void;
  onNotice: (message: string) => void;
};

const copy = {
  ar: {
    title: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0631\u0629",
    hint: "\u0646\u062d\u062a\u0627\u062c \u0625\u0644\u0649 \u0635\u0648\u0631 \u0644\u0643\u0644\u0627 \u0627\u0644\u062c\u0627\u0646\u0628\u064a\u0646 \u0628\u0635\u064a\u063a\u0629 JPG \u0623\u0648 PNG \u0623\u0648 HEIC\u060c \u0628\u062d\u062f \u0623\u0642\u0635\u0649 15 \u0645\u064a\u062c\u0627\u0628\u0627\u064a\u062a \u0644\u0643\u0644 \u0635\u0648\u0631\u0629\u061b \u064a\u062c\u0628 \u0623\u0646 \u062a\u0643\u0648\u0646 \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0636\u062d\u0629 \u0648\u062f\u0642\u064a\u0642\u0629 \u0648\u0639\u0627\u0644\u064a\u0629 \u0627\u0644\u062c\u0648\u062f\u0629.",
    front: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062c\u0627\u0646\u0628 \u0627\u0644\u0623\u0645\u0627\u0645\u064a",
    frontHint: "\u0631\u0642\u0645 \u0627\u0644\u0644\u0648\u062d\u0629\u060c \u0633\u0646\u0629 \u0623\u0648\u0644 \u062a\u0633\u062c\u064a\u0644\u060c \u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644\u060c \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0642\u0637\u0631\u064a\u0629",
    back: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062c\u0627\u0646\u0628 \u0627\u0644\u062e\u0644\u0641\u064a",
    backHint: "\u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0639\u062f\u0629\u060c \u0633\u0646\u0629 \u0627\u0644\u0645\u0648\u062f\u064a\u0644\u060c \u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a\u060c \u0627\u0644\u0645\u0642\u0627\u0639\u062f",
    close: "\u0625\u063a\u0644\u0627\u0642",
    reading: "\u062c\u0627\u0631\u064d \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629...",
    failed: "\u062a\u0639\u0630\u0631\u062a \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629. \u062c\u0631\u0651\u0628 \u0635\u0648\u0631\u0629 \u0623\u0648\u0636\u062d.",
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
