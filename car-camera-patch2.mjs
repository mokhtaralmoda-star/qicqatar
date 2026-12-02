import fs from "node:fs";
const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

if (s.includes("attachCamera")) {
  console.log("already there");
} else {
  const anchors = [
    "  const clearFieldSelection = (field: CarVehicleField) => {",
    "  const handleAutomaticContinue = ",
  ];
  const anchor = anchors.find(item => s.includes(item));
  if (!anchor) throw new Error("ANCHOR fn");

  const block = `  const attachCamera = (input: HTMLInputElement) => {
    const host =
      input.closest<HTMLElement>('[data-test="vin-input-root"]') ??
      input.parentElement;
    if (!host || host.dataset.localCamera === "1") return;
    host.dataset.localCamera = "1";
    host.querySelectorAll("svg, img").forEach(node => {
      (node as HTMLElement).style.display = "none";
    });
    if (getComputedStyle(host).position === "static")
      host.style.position = "relative";

    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute(
      "aria-label",
      context.locale === "ar"
        ? "\\u0642\\u0631\\u0627\\u0621\\u0629 \\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629 \\u0628\\u0627\\u0644\\u0643\\u0627\\u0645\\u064a\\u0631\\u0627"
        : "Read the chassis number with the camera"
    );
    button.style.cssText =
      "position:absolute;top:50%;transform:translateY(-50%);" +
      (context.locale === "ar" ? "right:12px;" : "left:12px;") +
      "width:44px;height:44px;border-radius:12px;border:0;background:#5B4BE0;color:#fff;display:grid;place-items:center;cursor:pointer;z-index:2";
    button.innerHTML =
      "<svg width='22' height='22' viewBox='0 0 24 24' fill='none' aria-hidden='true'><path d='M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z' stroke='currentColor' stroke-width='1.8' stroke-linejoin='round'/><circle cx='12' cy='13' r='3.4' stroke='currentColor' stroke-width='1.8'/></svg>";

    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = "image/*";
    picker.setAttribute("capture", "environment");
    picker.style.display = "none";

    button.addEventListener("click", () => picker.click());

    picker.addEventListener("change", async () => {
      const file = picker.files && picker.files[0];
      picker.value = "";
      if (!file) return;
      button.disabled = true;
      lookupStatus(copy[context.locale].looking);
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
        lookupStatus(null);
      } catch {
        lookupStatus(copy[context.locale].lookupFailed, "error");
      } finally {
        button.disabled = false;
      }
    });

    host.appendChild(button);
    host.appendChild(picker);
  };

`;
  s = s.replace(anchor, block + anchor);

  const initAnchor =
    "  if (new URLSearchParams(window.location.search).get(\"tab\") === \"manual\") {";
  if (s.includes(initAnchor)) {
    s = s.replace(
      initAnchor,
      `  const cameraInput = vinInput(scope);\n  if (cameraInput) attachCamera(cameraInput);\n${initAnchor}`
    );
    console.log("init wired");
  } else {
    s = s.replace(
      "  syncFields();",
      "  const cameraInput = vinInput(scope);\n  if (cameraInput) attachCamera(cameraInput);\n  syncFields();"
    );
    console.log("init fallback");
  }
}

fs.writeFileSync(p, s, "utf8");
console.log("camera:", s.includes("attachCamera"));
console.log("attached:", s.includes("if (cameraInput) attachCamera(cameraInput);"));
