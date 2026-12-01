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
  fullName: "\u0627\u0633\u0645\u0643 \u0627\u0644\u0643\u0627\u0645\u0644",
  qid: "\u0631\u0642\u0645 \u0627\u0644\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0642\u0637\u0631\u064a\u0629",
  modelYear: "\u0633\u0646\u0629 \u0627\u0644\u0645\u0648\u062f\u064a\u0644",
  seats: "\u0627\u0644\u0645\u0642\u0627\u0639\u062f",
  cylinders: "\u0627\u0644\u0623\u0633\u0637\u0648\u0627\u0646\u0627\u062a",
  proceed: "\u0645\u062a\u0627\u0628\u0639\u0629",
};

const CSS: string[] = [
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-Regular.woff2) format('woff2');font-weight:400;font-style:normal;font-display:swap}",
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-Medium.woff2) format('woff2');font-weight:500;font-style:normal;font-display:swap}",
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-SemiBold.woff2) format('woff2');font-weight:600;font-style:normal;font-display:swap}",
  ".qic-ocr-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:flex-start;justify-content:center;padding:32px 16px;overflow:auto;background:rgba(28,28,28,.55)}",
  ".qic-ocr-popup{--colorBgSrfSecondary:#f5f5ff;--colorBgSrfTertiary:#f1effa;--colorTxtSrfPrimary:#1c1c1c;--colorTxtSrfSecondary:#53555c;--colorTxtSrfTertiary:#636570;--colorBrdrSrfPrimary:#c5c1db;--colorBgSrfAccentBrand:#6568f4;--colorBgSrfBrandPurple:#e3e8ff;--colorTxtSrfErrorRed:#d92d20;--spacing-5:16px;--font-family-main:'PP Neue Montreal',sans-serif;--font-family-rtl:'PP Neue Montreal Arabic',sans-serif;font-family:var(--font-family-rtl);color:var(--colorTxtSrfPrimary)}",
  ".qic-ocr-popup *,.qic-ocr-popup *:before,.qic-ocr-popup *:after{box-sizing:border-box}",
  ".qic-ocr-modal{position:relative;width:100%;max-width:600px;background:#fff;border-radius:24px;padding:28px 24px 24px;box-shadow:0 24px 60px rgba(0,0,0,.28)}",
  ".qic-ocr-title{font-family:var(--font-family-main);font-weight:600;font-size:24px;line-height:32px;margin:0 0 8px;color:var(--colorTxtSrfPrimary)}",
  ".qic-ocr-close{position:absolute;top:14px;inset-inline-end:14px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:#1c1c1c;cursor:pointer}",
  ".qic-ocr-close:hover{background:#f1effa}",
  ".car-ocr-popup__desc{font-family:var(--font-family-main);font-weight:500;font-size:14px;line-height:20px;color:var(--colorTxtSrfSecondary);margin:0}",
  ".car-ocr-popup__scan{display:grid;gap:16px;margin-block:32px 16px}",
  ".istimara-fields{display:grid;gap:var(--spacing-5)}",
  ".car-ocr-popup__input-title{font-family:var(--font-family-main);font-weight:600;font-size:18px;line-height:22px;color:var(--colorTxtSrfPrimary);margin:0}",
  ".upload-istimara{display:flex;align-items:center;gap:16px;min-height:145px;padding:16px 24px;background-color:var(--colorBgSrfSecondary);border-radius:12px}",
  ".rtl .upload-istimara{direction:rtl}",
  ".upload-istimara__action{display:flex;flex:1;flex-direction:column;align-items:center;gap:8px;min-width:0;padding-inline:24px}",
  ".upload-istimara__label{width:100%}",
  ".upload-istimara__input{display:none}",
  ".upload-istimara__button{white-space:nowrap;display:flex;align-items:center;justify-content:center;width:100%;height:40px;padding:0 16px;border:1px solid var(--colorTxtSrfPrimary);border-radius:12px;background:transparent;font-family:var(--font-family-main);font-weight:500;font-size:14px;line-height:20px;color:var(--colorTxtSrfPrimary);cursor:pointer}",
  ".upload-istimara__button:hover{background:rgba(28,28,28,.04)}",
  ".upload-istimara__progress{width:100%}",
  ".upload-istimara__error{font-family:var(--font-family-main);font-weight:400;font-size:12px;line-height:14px;color:var(--colorTxtSrfErrorRed);text-align:center;margin:0}",
  ".upload-istimara__desc{font-family:var(--font-family-main);font-weight:400;font-size:12px;line-height:14px;color:var(--colorTxtSrfTertiary);text-align:center;margin:0}",
  ".upload-istimara__img{display:block;width:160px;height:auto;border-radius:4px;filter:drop-shadow(0 4px 4px rgba(0,0,0,.04));cursor:pointer}",
  ".car-ocr-popup__item-progress{background:var(--colorBgSrfTertiary);height:8px;border-radius:15px;overflow:hidden}",
  ".car-ocr-popup__item-progress i{background:#57c863;border-radius:15px;height:8px;display:block;transition:1s ease}",
  ".qic-ocr-field{display:grid;gap:6px}",
  ".qic-ocr-label{font-family:var(--font-family-main);font-weight:500;font-size:14px;line-height:20px;color:var(--colorTxtSrfSecondary)}",
  ".qic-ocr-inputwrap{position:relative}",
  ".qic-ocr-icon{position:absolute;top:50%;inset-inline-start:16px;transform:translateY(-50%);display:flex;pointer-events:none;color:var(--colorTxtSrfSecondary)}",
  ".qic-ocr-icon--end{inset-inline-start:auto;inset-inline-end:16px}",
  ".qic-ocr-inputwrap .qic-ocr-input{padding-inline-start:52px}",
  ".qic-ocr-inputwrap .qic-ocr-icon--end~.qic-ocr-input{padding-inline-end:48px}",
  ".qic-ocr-input{width:100%;height:56px;padding:0 16px;border:1px solid var(--colorBrdrSrfPrimary);border-radius:12px;background:#fff;font-family:var(--font-family-main);font-size:16px;line-height:24px;color:var(--colorTxtSrfPrimary);outline:none}",
  ".qic-ocr-input:focus{border-color:var(--colorBgSrfAccentBrand);box-shadow:0 0 0 3px rgba(101,104,244,.15)}",
  ".ocr-popup__button{margin-block-end:8px}",
  ".qic-ocr-proceed{display:block;width:100%;height:56px;margin-top:16px;border:0;border-radius:16px;background:var(--colorBgSrfAccentBrand);color:#fff;font-family:var(--font-family-main);font-weight:500;font-size:16px;cursor:pointer}",
  ".qic-ocr-proceed:disabled{opacity:.45;cursor:default}",
  "@media(max-width:544px){.upload-istimara{flex-direction:column-reverse;min-height:auto;border-radius:16px}.upload-istimara__action,.upload-istimara__tooltip{width:100%}.upload-istimara__img{margin-inline:auto}.car-ocr-popup__scan{margin-block-start:24px}.qic-ocr-modal{padding:24px 16px 20px}}",
];

const ICON_CLOSE =
  "<svg width='24' height='24' viewBox='0 0 24 24' fill='none' aria-hidden='true'><path d='M6 6l12 12M18 6L6 18' stroke='currentColor' stroke-width='2' stroke-linecap='round'/></svg>";
const ICON_CHEVRON =
  "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' aria-hidden='true'><path d='M5.3 8.3 12 15l6.7-6.7' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/></svg>";
const ICON_FLAG =
  "<svg width='20' height='20' viewBox='0 0 24 24' aria-hidden='true'><path d='M3 2h2v20H3z' fill='#8A1538'/><path d='M5 2h13l-3 5 3 5H5z' fill='#8A1538'/><path d='M7 4h6L11 6.5 13 9H7z' fill='#fff'/></svg>";
const ICON_QUESTION =
  "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' aria-hidden='true'><circle cx='12' cy='12' r='9' stroke='currentColor' stroke-width='1.8'/><text x='12' y='16' text-anchor='middle' font-size='11' fill='currentColor'>?</text></svg>";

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
  const reveals: Record<string, () => void> = {};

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
    numeric?: boolean,
    placeholder?: string
  ): HTMLInputElement => {
    const wrap = document.createElement("div");
    wrap.className = "qic-ocr-field";

    const labelNode = document.createElement("span");
    labelNode.className = "qic-ocr-label";
    labelNode.textContent = label;

    const inputWrap = document.createElement("div");
    inputWrap.className = "qic-ocr-inputwrap";

    const input = document.createElement("input");
    input.className = "qic-ocr-input";
    input.type = "text";
    input.autocomplete = "off";
    if (placeholder) input.placeholder = placeholder;
    if (numeric) {
      input.dir = "ltr";
      input.inputMode = "numeric";
    }
    input.addEventListener("input", () => {
      values[key] = input.value.trim();
    });
    inputs[key] = input;

    inputWrap.appendChild(input);
    if (icon) {
      const iconNode = document.createElement("span");
      iconNode.className =
        "qic-ocr-icon" + (icon === ICON_CHEVRON ? " qic-ocr-icon--end" : "");
      iconNode.innerHTML = icon;
      inputWrap.appendChild(iconNode);
    }

    wrap.appendChild(labelNode);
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
  field(frontFields, T.plate, "plate", ICON_FLAG, true);
  field(frontFields, T.regYear, "regYear", ICON_CHEVRON, true);
  field(frontFields, T.fullName, "fullName");
  field(frontFields, T.qid, "qid", undefined, true);

  sectionTitle(backFields, T.backSuccessTitle);
  field(backFields, T.modelYear, "modelYear", ICON_CHEVRON, true);
  field(backFields, T.seats, "seats", ICON_CHEVRON, true);
  field(backFields, T.cylinders, "cylinders", ICON_CHEVRON, true);
  sectionTitle(backFields, T.chassisTitle);
  field(backFields, "", "vin", ICON_QUESTION, true, T.chassisTitle);

  const fillFront = (data: Record<string, unknown>) => {
    const put = (key: string, raw: unknown) => {
      if (raw === null || raw === undefined) return;
      const text = String(raw).trim();
      if (!text) return;
      values[key] = text;
      const target = inputs[key];
      if (target) target.value = text;
    };
    put("plate", data.plateNumber);
    put("regYear", data.registrationYear);
    put("fullName", [data.name, data.lastName].filter(Boolean).join(" "));
    put("qid", data.userId);
  };

  const fillBack = (data: Record<string, unknown>) => {
    const put = (key: string, raw: unknown) => {
      if (raw === null || raw === undefined) return;
      const text = String(raw).trim();
      if (!text) return;
      values[key] = text;
      const target = inputs[key];
      if (target) target.value = text;
    };
    put("vin", data.vin);
    put("modelYear", data.modelYear);
    put("seats", data.seats);
    put("cylinders", data.cylinders);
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
      reveals[side]();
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
        reveals[side]();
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
    progress.className =
      "upload-istimara__progress car-ocr-popup__item-progress";
    progress.hidden = true;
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
      progress.hidden = pct <= 0;
      bar.style.maxWidth = pct + "%";
    };

    input.addEventListener("change", () => {
      const picked = input.files && input.files[0];
      if (!picked) return;
      error.hidden = true;
      setProgress(0);
      void run(side, picked, setProgress, error);
    });

    reveals[side] = () => {
      const target = side === "front" ? frontFields : backFields;
      target.hidden = false;
    };

    scan.appendChild(row);
  };

  uploadBlock("front", T.frontTitle, T.frontDesc, FRONT_IMG);
  uploadBlock("back", T.backTitle, T.backDesc, BACK_IMG);

  const proceed = document.createElement("button");
  proceed.type = "button";
  proceed.className = "ocr-popup__button qic-ocr-proceed";
  proceed.textContent = T.proceed;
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
  inputs.plate?.focus();
}
`;

fs.writeFileSync(file, ts, "utf8");
console.log("modal copied from original: " + ts.length + " chars");
