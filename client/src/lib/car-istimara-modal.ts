import { parseIstimara, recognizeText, type IstimaraFields } from "./car-istimara-ocr";

type Options = {
  locale: "ar" | "en";
  onSubmit: (fields: IstimaraFields) => void;
};

const copy = {
  ar: {
    title: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0631\u0629",
    hint: "\u0646\u062d\u062a\u0627\u062c \u0625\u0644\u0649 \u0635\u0648\u0631 \u0644\u0643\u0644\u0627 \u0627\u0644\u062c\u0627\u0646\u0628\u064a\u0646 \u0628\u0635\u064a\u063a\u0629 JPG \u0623\u0648 PNG \u0623\u0648 HEIC\u060c \u0628\u062d\u062f \u0623\u0642\u0635\u0649 15 \u0645\u064a\u062c\u0627\u0628\u0627\u064a\u062a \u0644\u0643\u0644 \u0635\u0648\u0631\u0629\u061b \u064a\u062c\u0628 \u0623\u0646 \u062a\u0643\u0648\u0646 \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0636\u062d\u0629 \u0648\u062f\u0642\u064a\u0642\u0629 \u0648\u0639\u0627\u0644\u064a\u0629 \u0627\u0644\u062c\u0648\u062f\u0629.",
    front: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062c\u0627\u0646\u0628 \u0627\u0644\u0623\u0645\u0627\u0645\u064a",
    frontHint: "\u0631\u0642\u0645 \u0627\u0644\u0644\u0648\u062d\u0629\u060c \u0633\u0646\u0629 \u0623\u0648\u0644 \u062a\u0633\u062c\u064a\u0644\u060c \u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644\u060c \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0642\u0637\u0631\u064a\u0629",
    back: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062c\u0627\u0646\u0628 \u0627\u0644\u062e\u0644\u0641\u064a",
    backHint: "\u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0639\u062f\u0629\u060c \u0633\u0646\u0629 \u0627\u0644\u0645\u0648\u062f\u064a\u0644\u060c \u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a\u060c \u0627\u0644\u0645\u0642\u0627\u0639\u062f",
    plate: "\u0631\u0642\u0645 \u0627\u0644\u0644\u0648\u062d\u0629",
    regYear: "\u062a\u0627\u0631\u064a\u062e \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u0633\u064a\u0627\u0631\u0629",
    qid: "\u0631\u0642\u0645 \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0642\u0637\u0631\u064a\u0629",
    fullName: "\u0627\u0644\u0627\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644",
    modelYear: "\u0633\u0646\u0629 \u0627\u0644\u0645\u0648\u062f\u064a\u0644",
    seats: "\u0627\u0644\u0645\u0642\u0627\u0639\u062f",
    cylinders: "\u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a",
    vin: "\u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0639\u062f\u0629",
    next: "\u0645\u062a\u0627\u0628\u0639\u0629",
    close: "\u0625\u063a\u0644\u0627\u0642",
    reading: "\u062c\u0627\u0631\u064d \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629...",
    failed: "\u062a\u0639\u0630\u0631\u062a \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0635\u0648\u0631\u0629\u061b \u064a\u0645\u0643\u0646\u0643 \u0643\u062a\u0627\u0628\u0629 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u064a\u062f\u0648\u064a\u064b\u0627.",
  },
  en: {
    title: "Upload the registration card",
    hint: "Both sides are required as JPG, PNG or HEIC, max 15 MB per image. Photos must be clear, sharp and high quality.",
    front: "Upload the front side",
    frontHint: "Plate number, first registration year, full name, Qatari ID",
    back: "Upload the back side",
    backHint: "Chassis number, model year, cylinders, seats",
    plate: "Plate number",
    regYear: "Registration year",
    qid: "Qatari ID",
    fullName: "Full name",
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

const FRONT_IMG =
  "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/FrontSide-CAe3fRvr.png";
const BACK_IMG =
  "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/BackSide-D6S4-9SJ.png";

export function openCarIstimaraModal(options: Options): void {
  const t = copy[options.locale];
  const rtl = options.locale === "ar";

  const overlay = document.createElement("div");
  overlay.dir = rtl ? "rtl" : "ltr";
  overlay.style.cssText =
    "position:fixed;inset:0;z-index:100000;background:rgba(28,28,28,.55);display:flex;align-items:center;justify-content:center;padding:32px 16px;overflow:auto";

  const panel = document.createElement("div");
  panel.style.cssText =
    "position:relative;width:100%;max-width:600px;background:#fff;border-radius:28px;padding:26px;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:inherit;color:#1C1C1C";

  const close = () => overlay.remove();

  const x = document.createElement("button");
  x.type = "button";
  x.textContent = "\u00d7";
  x.style.cssText =
    "position:absolute;top:16px;inset-inline-start:16px;width:34px;height:34px;border:0;background:transparent;font-size:26px;line-height:1;color:#9a9a9a;cursor:pointer";
  x.addEventListener("click", close);
  panel.appendChild(x);

  const title = document.createElement("h2");
  title.textContent = t.title;
  title.style.cssText = "margin:0 0 10px;font-size:27px;font-weight:700;text-align:center";
  panel.appendChild(title);

  const hint = document.createElement("p");
  hint.textContent = t.hint;
  hint.style.cssText =
    "margin:0 auto 20px;max-width:400px;font-size:13px;line-height:1.9;color:#6b6b6b;text-align:center";
  panel.appendChild(hint);

  const status = document.createElement("p");
  status.style.cssText = "margin:0 0 10px;font-size:13px;color:#1C1C1C;min-height:16px;text-align:center";
  panel.appendChild(status);

  const values: Record<string, string> = {};
  const inputs: Record<string, HTMLInputElement> = {};

  const frontFields = document.createElement("div");
  frontFields.style.cssText = "display:none;margin:-4px 0 14px";
  const backFields = document.createElement("div");
  backFields.style.cssText = "display:none;margin:-4px 0 14px";

  const field = (
    key: string,
    label: string,
    container: HTMLElement
  ) => {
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
      "display:block;width:100%;border:0;background:transparent;font-size:17px;font-weight:600;outline:none;padding:0";
    input.addEventListener("input", () => {
      values[key] = input.value.trim();
    });
    row.appendChild(input);
    container.appendChild(row);
    inputs[key] = input;
  };

  field("plate", t.plate, frontFields);
  field("regYear", t.regYear, frontFields);
  field("fullName", t.fullName, frontFields);
  field("qid", t.qid, frontFields);
  field("modelYear", t.modelYear, backFields);
  field("seats", t.seats, backFields);
  field("cylinders", t.cylinders, backFields);
  field("vin", t.vin, backFields);

  const uploadCard = (
    label: string,
    sub: string,
    side: "front" | "back",
    preview: string,
    host: HTMLElement
  ) => {
    const card = document.createElement("div");
    card.style.cssText =
      "display:flex;align-items:center;gap:14px;background:#F5F4FB;border-radius:16px;padding:12px;margin-bottom:14px";

    const thumb = document.createElement("div");
    thumb.style.cssText =
      "flex:0 0 152px;height:84px;border-radius:10px;overflow:hidden;background:#fff";
    const previewImage = document.createElement("img");
    previewImage.src = preview;
    previewImage.alt = label;
    previewImage.style.cssText = "width:100%;height:100%;object-fit:cover";
    thumb.appendChild(previewImage);

    const right = document.createElement("div");
    right.style.cssText = "flex:1;text-align:start";

    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.hidden = true;

    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.style.cssText =
      "display:block;width:100%;padding:12px;border-radius:12px;border:1px solid #E2DFF0;background:#fff;font-size:14px;font-weight:600;color:#1C1C1C;cursor:pointer";
    button.addEventListener("click", () => input.click());

    const note = document.createElement("p");
    note.textContent = sub;
    note.style.cssText = "margin:8px 0 0;font-size:12px;line-height:1.7;color:#7c7c8a";

    input.addEventListener("change", async () => {
      const file = input.files?.[0];
      if (!file) return;
      thumb.replaceChildren();
      const img = document.createElement("img");
      img.src = URL.createObjectURL(file);
      img.style.cssText = "width:100%;height:100%;object-fit:cover";
      thumb.appendChild(img);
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
        if (side === "front") fill("qid", parsed.qid);
        host.style.display = "block";
      } catch {
        status.textContent = t.failed;
        host.style.display = "block";
      }
    });

    right.appendChild(button);
    right.appendChild(note);
    card.appendChild(thumb);
    card.appendChild(right);
    card.appendChild(input);
    panel.appendChild(card);
    panel.appendChild(host);
  };

  uploadCard(t.front, t.frontHint, "front", FRONT_IMG, frontFields);
  uploadCard(t.back, t.backHint, "back", BACK_IMG, backFields);

  const next = document.createElement("button");
  next.type = "button";
  next.textContent = t.next;
  next.style.cssText =
    "display:block;width:100%;margin-top:8px;padding:15px;border-radius:14px;border:0;background:#5B4BE0;color:#fff;font-size:15px;font-weight:700;cursor:pointer";
  next.addEventListener("click", () => {
    const plate = (values.plate ?? "").replace(/\s+/g, "").toLocaleUpperCase() || null;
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
    "display:block;width:100%;margin-top:10px;padding:15px;border-radius:14px;border:1px solid #E2DFF0;background:#fff;font-size:15px;font-weight:600;color:#1C1C1C;cursor:pointer";
  closeButton.addEventListener("click", close);
  panel.appendChild(closeButton);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) close();
  });

  overlay.appendChild(panel);
  document.body.appendChild(overlay);
}
