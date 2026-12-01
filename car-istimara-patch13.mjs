import fs from "node:fs";

const file = "client/src/lib/car-istimara-modal.ts";

const ts = `import { parseIstimara, recognizeText } from "./car-istimara-ocr";

type IstimaraSubmit = {
  plate: string | null;
  registrationYear: string | null;
  qid: string | null;
};

type Options = {
  locale: "ar" | "en";
  onSubmit: (fields: IstimaraSubmit) => void;
};

const FRONT_IMG =
  "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/FrontSide-CAe3fRvr.png";
const BACK_IMG =
  "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/assets/BackSide-D6S4-9SJ.png";
const FLAG_SRC =
  "https://webcdn.static.qic.online/qic-connect/assets/images/flags/Country=qa.svg";
const ACCEPT = "image/png,image/jpeg,image/heic,image/heif,.heic,.heif";
const MAX_BYTES = 10 * 1024 * 1024;
const STYLE_ID = "qic-ocr-popup-style";

const T = {
  title: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u0627\u0633\u062a\u0645\u0627\u0631\u0629",
  subtitle:
    "\u0646\u062d\u062a\u0627\u062c \u0625\u0644\u0649 \u0635\u0648\u0631 \u0644\u0643\u0644\u0627 \u0627\u0644\u062c\u0627\u0646\u0628\u064a\u0646 \u0628\u0635\u064a\u063a JPG \u0623\u0648 PNG \u0623\u0648 HEIC\u060c \u0628\u062d\u062f \u0623\u0642\u0635\u0649 15 \u0645\u064a\u062c\u0627\u0628\u0627\u064a\u062a \u0644\u0643\u0644 \u0635\u0648\u0631\u0629. \u064a\u062c\u0628 \u0623\u0646 \u062a\u0643\u0648\u0646 \u0627\u0644\u0635\u0648\u0631 \u0648\u0627\u0636\u062d\u0629 \u0648\u062f\u0642\u064a\u0642\u0629 \u0648\u0639\u0627\u0644\u064a\u0629 \u0627\u0644\u062c\u0648\u062f\u0629",
  frontTitle: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062c\u0627\u0646\u0628 \u0627\u0644\u0623\u0645\u0627\u0645\u064a",
  frontDesc:
    "\u0631\u0642\u0645 \u0627\u0644\u0644\u0648\u062d\u0629\u060c \u0633\u0646\u0629 \u0623\u0648\u0644 \u062a\u0633\u062c\u064a\u0644\u060c \u0627\u0644\u0625\u0633\u0645 \u0627\u0644\u0643\u0627\u0645\u0644\u060c \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0642\u0637\u0631\u064a\u0629",
  backTitle: "\u062a\u062d\u0645\u064a\u0644 \u0627\u0644\u062c\u0627\u0646\u0628 \u0627\u0644\u062e\u0644\u0641\u064a",
  backDesc:
    "\u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0639\u062f\u0629\u060c \u0633\u0646\u0629 \u0627\u0644\u0645\u0648\u062f\u064a\u0644\u060c \u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a\u060c \u0627\u0644\u0645\u0642\u0627\u0639\u062f",
  backSuccessTitle: "\u0627\u0644\u062c\u0627\u0646\u0628 \u0627\u0644\u062e\u0644\u0641\u064a \u0644\u0644\u0627\u0633\u062a\u0645\u0627\u0631\u0629",
  chassisTitle: "\u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0639\u062f\u0629",
  qualityError:
    "\u062a\u062d\u0642\u0642 \u0645\u0646 \u062c\u0648\u062f\u0629 \u0627\u0644\u0635\u0648\u0631\u0629 \u0648\u0642\u0645 \u0628\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u0645\u062d\u0627\u0648\u0644\u0629",
  plate: "\u0631\u0642\u0645 \u0627\u0644\u0644\u0648\u062d\u0629",
  regYear: "\u062a\u0627\u0631\u064a\u062e \u062a\u0633\u062c\u064a\u0644 \u0627\u0644\u0633\u064a\u0627\u0631\u0629",
  company: "\u0627\u0644\u0634\u0631\u0643\u0629",
  qid: "\u0631\u0642\u0645 \u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0634\u0631\u0643\u0629",
  modelYear: "\u0633\u0646\u0629 \u0627\u0644\u0645\u0648\u062f\u064a\u0644",
  seats: "\u0627\u0644\u0645\u0642\u0627\u0639\u062f",
  cylinders: "\u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a",
  proceed: "\u0645\u062a\u0627\u0628\u0639\u0629",
  country: "\u0642\u0637\u0631",
  qidError:
    "\u064a\u062c\u0628 \u0623\u0646 \u064a\u0628\u062f\u0623 \u0628\u0627\u0644\u0631\u0642\u0645 2 \u0623\u0648 3",
};

const CSS: string[] = [
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-Regular.woff2) format('woff2');font-weight:400;font-style:normal;font-display:swap}",
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-Medium.woff2) format('woff2');font-weight:500;font-style:normal;font-display:swap}",
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-SemiBold.woff2) format('woff2');font-weight:600;font-style:normal;font-display:swap}",
  ".qic-ocr-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:24px 16px;overflow:auto;background:rgba(28,28,28,.6)}",
  ".qic-ocr-popup{--colorBgSrfSecondary:#f5f5ff;--colorBgSrfTertiary:#f1effa;--colorBgSrfTertiaryAlpha:#6568f414;--colorTxtSrfPrimary:#1c1c1c;--colorTxtSrfSecondary:#53555c;--colorTxtSrfTertiary:#636570;--colorBrdrSrfPrimary:#c5c1db;--colorBrdrSrfSecondary:#dedaf1;--colorBrdrInputDefault:#dedaf1;--colorBrdrInputHover:#d5ddff;--colorBrdrInputFocus:#6568f4;--colorBrdrInputError:#e01f18;--colorBgInputDefault:#f5f5ff;--colorBgInputHover:#f1effa;--colorTxtInputValueDisabled:#a2a5b2;--colorBgSrfAccentBrand:#6c5cf7;--colorBgSrfBrandPurple:#e3e8ff;--colorTxtSrfErrorRed:#e01f18;--font-family-main:'PP Neue Montreal',sans-serif;--font-family-rtl:'PP Neue Montreal Arabic',sans-serif;font-family:var(--font-family-rtl);color:var(--colorTxtSrfPrimary)}",
  ".qic-ocr-popup *,.qic-ocr-popup *:before,.qic-ocr-popup *:after{box-sizing:border-box}",
  ".qic-ocr-popup [hidden]{display:none!important}",
  ".qic-ocr-modal{position:relative;width:100%;max-width:600px;max-height:calc(100vh - 48px);overflow-y:auto;background:#fff;border-radius:24px;padding:32px 32px 40px;box-shadow:0 24px 60px rgba(0,0,0,.28)}",
  ".qic-ocr-title{font-family:var(--font-family-main);font-weight:600;font-size:28px;line-height:36px;margin:0 0 14px;color:var(--colorTxtSrfPrimary);text-align:start}",
  ".qic-ocr-close{position:absolute;top:26px;inset-inline-end:26px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:#867fac;cursor:pointer}",
  ".qic-ocr-close:hover{color:var(--colorTxtSrfPrimary)}",
  ".car-ocr-popup__desc{font-family:var(--font-family-main);font-weight:400;font-size:16px;line-height:24px;color:var(--colorTxtSrfSecondary);margin:0;text-align:start}",
  ".car-ocr-popup__scan{display:grid;gap:16px;margin-block:48px 0}",
  ".istimara-fields{display:grid;gap:40px;margin-block-start:40px}",
  ".car-ocr-popup__input-title{font-family:var(--font-family-main);font-weight:600;font-size:18px;line-height:22px;color:var(--colorTxtSrfPrimary);margin:0;text-align:start}",
  ".upload-istimara{display:flex;align-items:center;gap:16px;min-height:145px;padding:16px 24px;background-color:var(--colorBgSrfSecondary);border-radius:12px}",
  ".rtl .upload-istimara{direction:rtl}",
  ".upload-istimara__action{display:flex;flex:1;flex-direction:column;align-items:center;gap:8px;min-width:0;padding-inline:24px}",
  ".upload-istimara__label{width:100%}",
  ".upload-istimara__input{display:none}",
  ".upload-istimara__button{white-space:nowrap;display:flex;align-items:center;justify-content:center;width:100%;height:44px;padding:12px 16px;border:1px solid var(--colorBrdrSrfSecondary);border-radius:8px;background:#fff;font-family:var(--font-family-main);font-weight:500;font-size:14px;line-height:20px;color:var(--colorTxtSrfPrimary);cursor:pointer;transition:.2s}",
  ".upload-istimara__button:hover{background:var(--colorBgSrfTertiaryAlpha);border-color:var(--colorBrdrSrfPrimary)}",
  ".upload-istimara__progress{width:100%}",
  ".upload-istimara__error{font-family:var(--font-family-main);font-weight:400;font-size:12px;line-height:14px;color:var(--colorTxtSrfErrorRed);text-align:center;margin:0}",
  ".upload-istimara__desc{font-family:var(--font-family-main);font-weight:400;font-size:12px;line-height:14px;color:var(--colorTxtSrfTertiary);text-align:center;margin:0}",
  ".upload-istimara__img{display:block;width:160px;height:auto;border-radius:4px;filter:drop-shadow(0 4px 4px rgba(0,0,0,.04));cursor:pointer}",
  ".car-ocr-popup__item-progress{background:var(--colorBgSrfTertiary);height:8px;border-radius:15px;overflow:hidden}",
  ".car-ocr-popup__item-progress i{background:#57c863;border-radius:15px;height:8px;display:block;transition:1s ease}",
  ".qic-ocr-field{display:grid}",
  ".qic-ocr-inputwrap{position:relative}",
  ".qic-ocr-label{position:absolute;top:50%;transform:translateY(-50%);inset-inline-start:16px;font-family:var(--font-family-main);font-weight:400;font-size:12px;line-height:14px;color:var(--colorTxtSrfTertiary);pointer-events:none}",
  ".qic-ocr-inputwrap:has(.qic-ocr-input--filled) .qic-ocr-label{top:16px;transform:none}",
  ".qic-ocr-input{width:100%;height:64px;min-height:64px;padding:28px 16px 12px;border:1px solid var(--colorBrdrInputDefault);border-radius:12px;background-color:var(--colorBgInputDefault);box-shadow:0 1px 0.5px 0 rgba(0,0,0,.04);font-family:var(--font-family-main);font-weight:400;font-size:16px;line-height:24px;color:var(--colorTxtSrfPrimary);text-align:start;direction:rtl;outline:none;transition:all .2s ease}",
  ".qic-ocr-input:hover{background-color:var(--colorBgInputHover);border-color:var(--colorBrdrInputHover)}",
  ".qic-ocr-input:focus{background-color:#fff;border-color:var(--colorBrdrInputFocus);box-shadow:0 1px 1px 0 rgba(0,0,0,.05),0 0 0 2px var(--colorBgSrfTertiaryAlpha)}",
  ".qic-ocr-input--error{border-color:var(--colorBrdrInputError)!important}",
  ".qic-ocr-field--error .qic-ocr-label{color:var(--colorTxtSrfErrorRed)}",
  ".qic-ocr-error{font-family:var(--font-family-main);font-weight:400;font-size:14px;line-height:20px;color:var(--colorTxtSrfErrorRed);margin:10px 0 0;text-align:start}",
  ".qic-ocr-icon{position:absolute;top:50%;inset-inline-end:16px;transform:translateY(-50%);display:flex;align-items:center;pointer-events:none;color:#867fac}",
  ".qic-ocr-inputwrap:has(.qic-ocr-icon) .qic-ocr-input{padding-inline-end:52px}",
  ".qic-ocr-prefix{position:absolute;top:0;bottom:0;inset-inline-end:0;width:44px;overflow:hidden;background:#7b1230;border-start-end-radius:12px;border-end-end-radius:12px}",
  ".qic-ocr-flag{display:block;width:100%;height:100%;object-fit:fill}",
  ".qic-ocr-country{position:absolute;top:50%;inset-inline-end:60px;transform:translateY(-50%);font-family:var(--font-family-main);font-weight:400;font-size:16px;line-height:24px;color:var(--colorTxtSrfPrimary);pointer-events:none}",
  ".qic-ocr-inputwrap:has(.qic-ocr-prefix) .qic-ocr-input{padding-inline-end:112px}",
  ".qic-ocr-proceed{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:64px;margin-top:32px;border:0;border-radius:16px;background:var(--colorBgSrfAccentBrand);color:#fff;font-family:var(--font-family-main);font-weight:500;font-size:16px;line-height:24px;cursor:pointer}",
  ".qic-ocr-proceed:hover{background:#5b4be0}",
  "@media(max-width:544px){.upload-istimara{flex-direction:column-reverse;min-height:auto;border-radius:16px}.upload-istimara__action{width:100%}.upload-istimara__img{margin-inline:auto}.car-ocr-popup__scan{margin-block-start:32px}.qic-ocr-modal{padding:24px 16px 28px}}",
];

const ICON_CLOSE =
  "<svg width='24' height='24' viewBox='0 0 24 24' fill='none' aria-hidden='true'><path d='M6 6l12 12M18 6L6 18' stroke='currentColor' stroke-width='2' stroke-linecap='round'/></svg>";
const ICON_CHEVRON =
  "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' aria-hidden='true'><path d='M5.3 8.3 12 15l6.7-6.7' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>";
const ICON_ARROW =
  "<svg width='24' height='24' viewBox='0 0 24 24' fill='none' aria-hidden='true'><path d='M11.29 4.29 4.29 11.29c-.39.39-.39 1.02 0 1.41l7 7c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.41 13H19c.55 0 1-.45 1-1s-.45-1-1-1H7.41l5.3-5.29c.39-.4.39-1.03-.01-1.42-.39-.39-1.02-.39-1.41 0Z' fill='currentColor'/></svg>";

function injectStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS.join("");
  document.head.appendChild(style);
}

function postOcr(
  side: "front" | "back",
  file: File,
  onProgress: (pct: number) => void
): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("image", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/v3/ocr-istimara-" + side + "-side");
    xhr.upload.onprogress = event => {
      if (event.total) onProgress(Math.round((event.loaded * 100) / event.total));
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          resolve(JSON.parse(xhr.responseText) as Record<string, unknown>);
        } catch {
          reject(new Error("ocr"));
        }
        return;
      }
      reject(new Error("ocr"));
    };
    xhr.onerror = () => reject(new Error("ocr"));
    xhr.send(body);
  });
}

export function openCarIstimaraModal(options: Options): void {
  injectStyle();

  const rtl = options.locale === "ar";
  const values: Record<string, string> = {};
  const inputs: Record<string, HTMLInputElement> = {};
  const rows: Record<string, HTMLElement> = {};

  const overlay = document.createElement("div");
  overlay.className = "qic-ocr-overlay";
  overlay.dir = rtl ? "rtl" : "ltr";
  if (rtl) overlay.classList.add("rtl");

  const modal = document.createElement("div");
  modal.className = "qic-ocr-popup qic-ocr-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");

  const close = () => {
    overlay.remove();
    document.body.style.overflow = "";
  };

  const closeButton = document.createElement("button");
  closeButton.type = "button";
  closeButton.className = "qic-ocr-close";
  closeButton.setAttribute("aria-label", T.title);
  closeButton.innerHTML = ICON_CLOSE;
  closeButton.addEventListener("click", close);
  modal.appendChild(closeButton);

  const title = document.createElement("h2");
  title.className = "qic-ocr-title";
  title.textContent = T.title;
  modal.appendChild(title);

  const desc = document.createElement("p");
  desc.className = "car-ocr-popup__desc";
  desc.textContent = T.subtitle;
  modal.appendChild(desc);

  const scan = document.createElement("div");
  scan.className = "car-ocr-popup__scan";
  modal.appendChild(scan);

  const frontFields = document.createElement("div");
  frontFields.className = "istimara-fields";
  frontFields.hidden = true;
  modal.appendChild(frontFields);

  const backFields = document.createElement("div");
  backFields.className = "istimara-fields";
  backFields.hidden = true;
  modal.appendChild(backFields);

  const field = (
    parent: HTMLElement,
    label: string,
    key: string,
    icon?: string,
    numeric?: boolean
  ): HTMLInputElement => {
    const wrap = document.createElement("div");
    wrap.className = "qic-ocr-field";

    const inputWrap = document.createElement("div");
    inputWrap.className = "qic-ocr-inputwrap";

    const labelNode = document.createElement("span");
    labelNode.className = "qic-ocr-label";
    labelNode.textContent = label;

    const input = document.createElement("input");
    input.className = "qic-ocr-input";
    input.type = "text";
    input.autocomplete = "off";
    if (numeric) input.inputMode = "numeric";

    let errorNode: HTMLParagraphElement | null = null;
    input.addEventListener("input", () => {
      const raw = input.value.trim();
      values[key] = raw;
      input.classList.toggle("qic-ocr-input--filled", raw.length > 0);
      if (key !== "qid") return;
      const bad = raw.length > 0 && !/^[23]/.test(raw);
      input.classList.toggle("qic-ocr-input--error", bad);
      wrap.classList.toggle("qic-ocr-field--error", bad);
      if (!errorNode) {
        errorNode = document.createElement("p");
        errorNode.className = "qic-ocr-error";
        errorNode.textContent = T.qidError;
        wrap.appendChild(errorNode);
      }
      errorNode.hidden = !bad;
    });
    inputs[key] = input;

    inputWrap.appendChild(labelNode);
    inputWrap.appendChild(input);

    if (icon === "flag") {
      const prefix = document.createElement("span");
      prefix.className = "qic-ocr-prefix";
      const flag = document.createElement("img");
      flag.className = "qic-ocr-flag";
      flag.src = FLAG_SRC;
      flag.alt = "";
      prefix.appendChild(flag);
      const country = document.createElement("span");
      country.className = "qic-ocr-country";
      country.textContent = T.country;
      inputWrap.appendChild(prefix);
      inputWrap.appendChild(country);
    } else if (icon) {
      const iconNode = document.createElement("span");
      iconNode.className = "qic-ocr-icon";
      iconNode.innerHTML = icon;
      inputWrap.appendChild(iconNode);
    }

    wrap.appendChild(inputWrap);
    parent.appendChild(wrap);
    return input;
  };

  const sectionTitle = (parent: HTMLElement, text: string) => {
    const node = document.createElement("p");
    node.className = "car-ocr-popup__input-title";
    node.textContent = text;
    parent.appendChild(node);
  };

  sectionTitle(frontFields, T.frontTitle);
  field(frontFields, T.plate, "plate", "flag", true);
  field(frontFields, T.regYear, "regYear", ICON_CHEVRON, true);
  field(frontFields, T.company, "fullName");
  field(frontFields, T.qid, "qid", undefined, true);

  sectionTitle(backFields, T.backSuccessTitle);
  field(backFields, T.modelYear, "modelYear", ICON_CHEVRON, true);
  field(backFields, T.seats, "seats", ICON_CHEVRON, true);
  field(backFields, T.cylinders, "cylinders", ICON_CHEVRON, true);
  sectionTitle(backFields, T.chassisTitle);
  field(backFields, T.chassisTitle, "vin", undefined, true);

  const put = (key: string, raw: unknown) => {
    if (raw === null || raw === undefined) return;
    const text = String(raw).trim();
    if (!text) return;
    values[key] = text;
    const target = inputs[key];
    if (!target) return;
    target.value = text;
    target.classList.add("qic-ocr-input--filled");
  };

  const fillFront = (data: Record<string, unknown>) => {
    put("plate", data.plateNumber);
    put("regYear", data.registrationYear);
    put("fullName", [data.name, data.lastName].filter(Boolean).join(" "));
    put("qid", data.userId);
  };

  const fillBack = (data: Record<string, unknown>) => {
    put("vin", data.vin);
    put("modelYear", data.modelYear);
    put("seats", data.seats);
    put("cylinders", data.cylinders);
  };

  const reveal = (side: "front" | "back") => {
    const target = side === "front" ? frontFields : backFields;
    target.hidden = false;
    const row = rows[side];
    if (row) row.hidden = true;
    const stillOpen = Array.from(scan.children).some(
      child => !(child as HTMLElement).hidden
    );
    if (!stillOpen) scan.hidden = true;
  };

  const run = async (
    side: "front" | "back",
    file: File,
    setProgress: (pct: number) => void,
    error: HTMLElement
  ) => {
    if (file.size > MAX_BYTES) {
      error.hidden = false;
      return;
    }
    try {
      const data = await postOcr(side, file, setProgress);
      setProgress(100);
      if (side === "front") fillFront(data);
      else fillBack(data);
      reveal(side);
    } catch {
      try {
        const parsed = parseIstimara(await recognizeText(file));
        if (side === "front") {
          fillFront({
            plateNumber: parsed.plate,
            registrationYear: parsed.registrationYear,
            userId: parsed.qid,
          });
        }
        reveal(side);
      } catch {
        error.hidden = false;
      }
    }
  };

  const uploadBlock = (
    side: "front" | "back",
    label: string,
    sub: string,
    img: string
  ) => {
    const row = document.createElement("div");
    row.className = "upload-istimara";
    rows[side] = row;

    const action = document.createElement("div");
    action.className = "upload-istimara__action";

    const labelNode = document.createElement("label");
    labelNode.className = "upload-istimara__label";
    labelNode.htmlFor = "qic-ocr-" + side + "-input";
    labelNode.setAttribute("data-test", "label-istimara");

    const input = document.createElement("input");
    input.id = "qic-ocr-" + side + "-input";
    input.className = "upload-istimara__input";
    input.type = "file";
    input.name = "file";
    input.accept = ACCEPT;
    input.setAttribute("data-test", "upload-istimara");

    const button = document.createElement("button");
    button.type = "button";
    button.className = "upload-istimara__button";
    button.textContent = label;
    button.addEventListener("click", () => input.click());

    labelNode.appendChild(input);
    labelNode.appendChild(button);
    action.appendChild(labelNode);

    const progress = document.createElement("div");
    progress.className = "upload-istimara__progress car-ocr-popup__item-progress";
    progress.style.display = "none";
    const bar = document.createElement("i");
    bar.style.width = "100%";
    bar.style.maxWidth = "0%";
    progress.appendChild(bar);
    action.appendChild(progress);

    const error = document.createElement("p");
    error.className = "upload-istimara__error";
    error.textContent = T.qualityError;
    error.hidden = true;
    action.appendChild(error);

    const subNode = document.createElement("p");
    subNode.className = "upload-istimara__desc";
    subNode.textContent = sub;
    action.appendChild(subNode);

    const image = document.createElement("img");
    image.className = "upload-istimara__img";
    image.src = img;
    image.alt = "istimaraHint";

    row.appendChild(action);
    row.appendChild(image);

    const setProgress = (pct: number) => {
      progress.style.display = pct <= 0 ? "none" : "block";
      bar.style.maxWidth = pct + "%";
    };

    input.addEventListener("change", () => {
      const picked = input.files && input.files[0];
      if (!picked) return;
      error.hidden = true;
      setProgress(0);
      void run(side, picked, setProgress, error);
    });

    scan.appendChild(row);
  };

  uploadBlock("front", T.frontTitle, T.frontDesc, FRONT_IMG);
  uploadBlock("back", T.backTitle, T.backDesc, BACK_IMG);

  const proceed = document.createElement("button");
  proceed.type = "button";
  proceed.className = "qic-ocr-proceed";
  proceed.innerHTML = "<span>" + T.proceed + "</span>" + ICON_ARROW;
  proceed.addEventListener("click", () => {
    const plate =
      (values.plate || "").replace(/\s+/g, "").toLocaleUpperCase() || null;
    close();
    options.onSubmit({
      plate,
      registrationYear: values.regYear || null,
      qid: values.qid || null,
    });
  });
  modal.appendChild(proceed);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) close();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && document.body.contains(overlay)) close();
  });

  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  document.body.style.overflow = "hidden";
}
`;

fs.writeFileSync(file, ts, "utf8");
console.log("written: " + ts.length);
