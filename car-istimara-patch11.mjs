import fs from "node:fs";

const file = "client/src/lib/car-istimara-modal.ts";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

// 1) strings
s = s.replace(
  '  proceed: "\\u0645\\u062a\\u0627\\u0628\\u0639\\u0629",',
  '  proceed: "\\u0645\\u062a\\u0627\\u0628\\u0639\\u0629",\n' +
  '  country: "\\u0642\\u0637\\u0631",\n' +
  '  qidError:\n    "\\u064a\\u062c\\u0628 \\u0623\\u0646 \\u064a\\u0628\\u062f\\u0623 \\u0628\\u0627\\u0644\\u0631\\u0642\\u0645 2 \\u0623\\u0648 3",'
);

// 2) CSS
const start = s.indexOf("const CSS: string[] = [");
const end = s.indexOf("\n];\n", start);
if (start === -1 || end === -1) throw new Error("ANCHOR CSS");

const css = [
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-Regular.woff2) format('woff2');font-weight:400;font-style:normal;font-display:swap}",
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-Medium.woff2) format('woff2');font-weight:500;font-style:normal;font-display:swap}",
  "@font-face{font-family:'PP Neue Montreal Arabic';src:url(https://webcdn.static.qic.online/qic-connect/assets/fonts/PP-Neue-Montreal/ar/woff2/PPNeueMontrealArabic-SemiBold.woff2) format('woff2');font-weight:600;font-style:normal;font-display:swap}",
  ".qic-ocr-overlay{position:fixed;inset:0;z-index:100000;display:flex;align-items:flex-start;justify-content:center;padding:32px 16px;overflow:auto;background:rgba(28,28,28,.6)}",
  ".qic-ocr-popup{--colorBgSrfSecondary:#f5f5ff;--colorBgSrfTertiary:#f1effa;--colorBgSrfTertiaryAlpha:#6568f414;--colorTxtSrfPrimary:#1c1c1c;--colorTxtSrfSecondary:#53555c;--colorTxtSrfTertiary:#636570;--colorBrdrSrfPrimary:#c5c1db;--colorBrdrSrfSecondary:#dedaf1;--colorBrdrInputDefault:#dedaf1;--colorBrdrInputHover:#d5ddff;--colorBrdrInputFocus:#6568f4;--colorBrdrInputError:#e01f18;--colorBgInputDefault:#f9f8fc;--colorBgInputHover:#f1effa;--colorBgInputDefaultError:#f9f8fc;--colorTxtInputValueDisabled:#a2a5b2;--colorBgSrfAccentBrand:#6568f4;--colorBgSrfBrandPurple:#e3e8ff;--colorTxtSrfErrorRed:#c11414;--spacing-5:16px;--font-family-main:'PP Neue Montreal',sans-serif;--font-family-rtl:'PP Neue Montreal Arabic',sans-serif;font-family:var(--font-family-rtl);color:var(--colorTxtSrfPrimary)}",
  ".qic-ocr-popup *,.qic-ocr-popup *:before,.qic-ocr-popup *:after{box-sizing:border-box}",
  ".qic-ocr-popup [hidden]{display:none!important}",
  ".qic-ocr-modal{position:relative;width:100%;max-width:600px;max-height:calc(100vh - 64px);overflow-y:auto;background:#fff;border-radius:24px;padding:28px 24px 24px;box-shadow:0 24px 60px rgba(0,0,0,.28)}",
  ".qic-ocr-title{font-family:var(--font-family-main);font-weight:600;font-size:24px;line-height:32px;margin:0 0 8px;color:var(--colorTxtSrfPrimary)}",
  ".qic-ocr-close{position:absolute;top:14px;inset-inline-end:14px;width:32px;height:32px;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:transparent;color:var(--colorTxtSrfSecondary);cursor:pointer}",
  ".qic-ocr-close:hover{color:var(--colorTxtSrfPrimary);background:var(--colorBgSrfTertiaryAlpha)}",
  ".car-ocr-popup__desc{font-family:var(--font-family-main);font-weight:500;font-size:14px;line-height:20px;color:var(--colorTxtSrfSecondary);margin:0}",
  ".car-ocr-popup__scan{display:grid;gap:16px;margin-block:32px 16px}",
  ".istimara-fields{display:grid;gap:24px}",
  ".istimara-fields:not([hidden]){margin-block-start:32px}",
  ".car-ocr-popup__input-title{font-family:var(--font-family-main);font-weight:600;font-size:18px;line-height:22px;color:var(--colorTxtSrfPrimary);margin:0}",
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
  ".qic-ocr-label{position:absolute;top:10px;inset-inline-start:16px;font-family:var(--font-family-main);font-weight:400;font-size:12px;line-height:14px;color:var(--colorTxtSrfTertiary);pointer-events:none}",
  ".qic-ocr-input{width:100%;height:64px;min-height:64px;padding:30px 16px 10px;border:1px solid var(--colorBrdrInputDefault);border-radius:12px;background-color:var(--colorBgInputDefault);box-shadow:0 1px 0.5px 0 rgba(0,0,0,.04);font-family:var(--font-family-main);font-weight:400;font-size:16px;line-height:24px;color:var(--colorTxtSrfPrimary);text-align:start;direction:rtl;outline:none;transition:all .2s ease}",
  ".qic-ocr-input::placeholder{color:var(--colorTxtInputValueDisabled)}",
  ".qic-ocr-input:hover{background-color:var(--colorBgInputHover);border-color:var(--colorBrdrInputHover)}",
  ".qic-ocr-input:focus{background-color:#fff;border-color:var(--colorBrdrInputFocus);box-shadow:0 1px 1px 0 rgba(0,0,0,.05),0 0 0 2px var(--colorBgSrfTertiaryAlpha)}",
  ".qic-ocr-input--error{border-color:var(--colorBrdrInputError)!important;background-color:var(--colorBgInputDefaultError)}",
  ".qic-ocr-field--error .qic-ocr-label{color:var(--colorTxtSrfErrorRed)}",
  ".qic-ocr-error{font-family:var(--font-family-main);font-weight:500;font-size:12px;line-height:14px;color:var(--colorTxtSrfErrorRed);margin:8px 0 0;text-align:start}",
  ".qic-ocr-icon{position:absolute;top:50%;inset-inline-end:16px;transform:translateY(-50%);display:flex;align-items:center;pointer-events:none;color:var(--colorTxtSrfSecondary)}",
  ".qic-ocr-inputwrap:has(.qic-ocr-icon) .qic-ocr-input{padding-inline-end:48px}",
  ".qic-ocr-prefix{position:absolute;top:50%;inset-inline-end:16px;transform:translateY(-50%);display:flex;align-items:center;gap:8px;pointer-events:none}",
  ".qic-ocr-prefix em{font-style:normal;font-family:var(--font-family-main);font-weight:400;font-size:16px;line-height:24px;color:var(--colorTxtSrfPrimary)}",
  ".qic-ocr-inputwrap:has(.qic-ocr-prefix) .qic-ocr-input{padding-inline-end:104px}",
  ".qic-ocr-flag{width:38px;height:24px;border-radius:2px;box-shadow:0 0 0 1px rgba(0,0,0,.08);object-fit:cover}",
  ".ocr-popup__button{margin-block-end:8px}",
  ".qic-ocr-proceed{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:56px;margin-top:24px;border:0;border-radius:16px;background:var(--colorBgSrfAccentBrand);color:#fff;font-family:var(--font-family-main);font-weight:500;font-size:16px;line-height:24px;cursor:pointer}",
  ".qic-ocr-proceed:hover{background:#494bb5}",
  "@media(max-width:544px){.upload-istimara{flex-direction:column-reverse;min-height:auto;border-radius:16px}.upload-istimara__action{width:100%}.upload-istimara__img{margin-inline:auto}.car-ocr-popup__scan{margin-block-start:24px}.qic-ocr-modal{padding:24px 16px 20px}}",
];

const block =
  "const CSS: string[] = [\n" + css.map(l => "  " + JSON.stringify(l)).join(",\n") + ",\n];";
s = s.slice(0, start) + block + s.slice(end + 3);

// 3) field builder
const fStart = s.indexOf("  const field = (");
const fEnd = s.indexOf("  const sectionTitle = (");
if (fStart === -1 || fEnd === -1) throw new Error("ANCHOR FIELD");

const fieldFn = `  const field = (
    parent: HTMLElement,
    label: string,
    key: string,
    icon?: string,
    numeric?: boolean,
    placeholder?: string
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
    if (placeholder) input.placeholder = placeholder;
    if (numeric) input.inputMode = "numeric";

    let errorNode: HTMLParagraphElement | null = null;
    input.addEventListener("input", () => {
      values[key] = input.value.trim();
      if (key !== "qid") return;
      const bad = values[key].length > 0 && !/^[23]/.test(values[key]);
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

    if (icon === ICON_FLAG) {
      const prefix = document.createElement("span");
      prefix.className = "qic-ocr-prefix";
      prefix.innerHTML = ICON_FLAG + "<em>" + T.country + "</em>";
      inputWrap.appendChild(prefix);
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

`;
s = s.slice(0, fStart) + fieldFn + s.slice(fEnd);

// 4) proceed button arrow
s = s.replace(
  "  proceed.textContent = T.proceed;",
  '  proceed.innerHTML =\n    "<span>" + T.proceed + "</span>" +\n    "<svg width=\\"24\\" height=\\"24\\" viewBox=\\"0 0 24 24\\" fill=\\"none\\" aria-hidden=\\"true\\"><path d=\\"M11.29 4.29 4.29 11.29c-.39.39-.39 1.02 0 1.41l7 7c.39.39 1.02.39 1.41 0 .39-.39.39-1.02 0-1.41L7.41 13H19c.55 0 1-.45 1-1s-.45-1-1-1H7.41l5.3-5.29c.39-.4.39-1.03-.01-1.42-.39-.39-1.02-.39-1.41 0Z\\" fill=\\"currentColor\\"/></svg>";'
);

fs.writeFileSync(file, s, "utf8");
console.log("floating-label fields applied: " + s.length + " chars");
