import fs from "node:fs";
const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const anchors = [
  "  const clearFieldSelection = (field: CarVehicleField) => {",
  "  const handleAutomaticContinue = ",
];
const anchor = anchors.find(item => s.includes(item));
if (!anchor) throw new Error("ANCHOR fn");

const block = `  const openChassisHint = (input: HTMLInputElement) => {
    const rtl = context.locale === "ar";
    const overlay = document.createElement("div");
    overlay.style.cssText =
      "position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:20px;z-index:99999";
    const panel = document.createElement("div");
    panel.setAttribute("dir", rtl ? "rtl" : "ltr");
    panel.style.cssText =
      "position:relative;width:100%;max-width:480px;max-height:88vh;overflow:auto;background:#fff;border-radius:24px;padding:30px 24px 24px;box-shadow:0 24px 60px rgba(0,0,0,.28);font-family:inherit;text-align:center";

    const close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "close");
    close.style.cssText =
      "position:absolute;top:14px;left:14px;width:36px;height:36px;border:0;border-radius:50%;background:#F3F2FB;color:#1C1C1C;font-size:22px;line-height:1;cursor:pointer";
    close.textContent = "\\u00d7";

    const title = document.createElement("h3");
    title.textContent = rtl ? "\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629" : "Chassis number";
    title.style.cssText =
      "margin:6px 0 12px;font-size:20px;font-weight:700;color:#1C1C1C";

    const desc = document.createElement("p");
    desc.textContent = rtl
      ? "\\u064a\\u0645\\u0643\\u0646 \\u0627\\u0644\\u0639\\u062b\\u0648\\u0631 \\u0639\\u0644\\u0649 \\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629 \\u0639\\u0644\\u0649 \\u0627\\u0644\\u0648\\u062c\\u0647 \\u0627\\u0644\\u062e\\u0644\\u0641\\u064a \\u0644\\u0628\\u0637\\u0627\\u0642\\u0629 \\u062a\\u0633\\u062c\\u064a\\u0644 \\u0627\\u0644\\u0633\\u064a\\u0627\\u0631\\u0629) \\u0648\\u0647\\u0648 \\u0645\\u0643\\u0648\\u0651\\u0646 \\u0645\\u0646 17 \\u0631\\u0642\\u0645 \\u0648\\u062d\\u0631\\u0641)"
      : "You can find the chassis number on the back of the vehicle registration card. It is 17 letters and digits.";
    desc.style.cssText =
      "margin:0 0 18px;font-size:14px;line-height:1.8;color:#6E6E7A";

    const wrap = document.createElement("div");
    wrap.style.cssText =
      "border-radius:16px;overflow:hidden;border:1px solid #EDEBF6;cursor:pointer";
    const image = document.createElement("img");
    image.src =
      "https://static.qic.online/apps/motor-qatar-car/d87c5cb9/istimara/vin.png";
    image.alt = "";
    image.style.cssText = "display:block;width:100%;height:auto";
    wrap.appendChild(image);

    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/*";
    picker.setAttribute("capture", "environment");
    picker.style.display = "none";

    const closeAll = () => overlay.remove();
    close.addEventListener("click", closeAll);
    overlay.addEventListener("click", event => {
      if (event.target === overlay) closeAll();
    });

    wrap.addEventListener("click", () => picker.click());
    picker.addEventListener("change", async () => {
      const file = picker.files && picker.files[0];
      picker.value = "";
      if (!file) return;
      wrap.style.opacity = "0.5";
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
        closeAll();
      } catch {
        lookupStatus(copy[context.locale].lookupFailed, "error");
        wrap.style.opacity = "1";
      }
    });

    panel.appendChild(close);
    panel.appendChild(title);
    panel.appendChild(desc);
    panel.appendChild(wrap);
    panel.appendChild(picker);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);
  };

  const attachChassisHint = (input: HTMLInputElement) => {
    const host = input.closest<HTMLElement>('[data-test="vin-input-root"]');
    const trigger = host?.querySelector<HTMLElement>(".question-button");
    if (!host || !trigger || trigger.dataset.localHint === "1") return;
    trigger.dataset.localHint = "1";
    trigger.style.cursor = "pointer";
    trigger.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      openChassisHint(input);
    });
  };

`;
s = s.replace(anchor, block + anchor);

const initAnchor =
  "  if (new URLSearchParams(window.location.search).get(\"tab\") === \"manual\") {";
if (s.includes(initAnchor)) {
  s = s.replace(
    initAnchor,
    `  const hintInput = vinInput(scope);\n  if (hintInput) attachChassisHint(hintInput);\n${initAnchor}`
  );
  console.log("init wired");
} else {
  s = s.replace(
    "  syncFields();",
    "  const hintInput = vinInput(scope);\n  if (hintInput) attachChassisHint(hintInput);\n  syncFields();"
  );
  console.log("init fallback");
}

fs.writeFileSync(p, s, "utf8");
console.log("hint:", s.includes("openChassisHint"));
console.log("attached:", s.includes("if (hintInput) attachChassisHint(hintInput);"));
