import fs from "node:fs";
const p = "client/src/lib/car-insured-observed-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const oldBlock = `  const fillVin = (): boolean => {
    const prefillMain = mainFor(root);
    if (!prefillMain) return false;
    const storedVin = storedVehicleVin();
    if (!storedVin) return false;
    const vinInput = field(prefillMain, "vin");
    if (!vinInput) return false;
    if (vinInput.value === storedVin) return true;
    vinInput.value = storedVin;
    vinInput.dispatchEvent(new Event("input", { bubbles: true }));
    vinInput.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  };`;
if (!s.includes(oldBlock)) throw new Error("ANCHOR fillVin");

const newBlock = `  const debugVin = (text: string) => {
    const host = mainFor(root);
    if (!host) return;
    let node = host.querySelector<HTMLElement>("[data-local-vin-debug]");
    if (!node) {
      node = document.createElement("div");
      node.setAttribute("data-local-vin-debug", "1");
      node.style.cssText =
        "font:12px monospace;color:#b00;padding:6px 10px;direction:ltr;text-align:left;background:#fee;white-space:pre-wrap";
      host.prepend(node);
    }
    node.textContent = text;
  };
  const fillVin = (): boolean => {
    const prefillMain = mainFor(root);
    if (!prefillMain) {
      debugVin("no main");
      return false;
    }
    const storedVin = storedVehicleVin();
    if (!storedVin) {
      debugVin(
        "no stored vin | session=" +
          (window.sessionStorage.getItem("qic-car-vin") ?? "-") +
          " | local=" +
          (window.localStorage.getItem("qic-car-vin") ?? "-")
      );
      return false;
    }
    const vinInput = field(prefillMain, "vin");
    if (!vinInput) {
      debugVin("stored=" + storedVin + " but no input");
      return false;
    }
    if (vinInput.value === storedVin) return true;
    vinInput.value = storedVin;
    vinInput.dispatchEvent(new Event("input", { bubbles: true }));
    vinInput.dispatchEvent(new Event("change", { bubbles: true }));
    debugVin("filled=" + storedVin + " now=" + vinInput.value);
    return true;
  };`;

s = s.replace(oldBlock, newBlock);
fs.writeFileSync(p, s, "utf8");
console.log("ok", s.includes("data-local-vin-debug"));
