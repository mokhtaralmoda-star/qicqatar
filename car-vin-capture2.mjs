import fs from "node:fs";
const read = p => fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

const a = "client/src/lib/car-more-details-controls.ts";
let s = read(a);

s = s.replace(
  `      if (clean) window.sessionStorage.setItem(VIN_KEY, clean);
      else window.sessionStorage.removeItem(VIN_KEY);`,
  `      if (clean) {
        window.sessionStorage.setItem(VIN_KEY, clean);
        window.localStorage.setItem(VIN_KEY, clean);
      } else {
        window.sessionStorage.removeItem(VIN_KEY);
        window.localStorage.removeItem(VIN_KEY);
      }`
);

if (!s.includes("onVinCapture")) {
  const anchor = `  const vinField = scope.querySelector<HTMLInputElement>(`;
  if (!s.includes(anchor)) throw new Error("ANCHOR vinField");
  const block = `  const onVinCapture = (event: Event) => {
    const target = event.target as HTMLInputElement | null;
    if (!target) return;
    const marker =
      target.getAttribute("data-local-field") ??
      target.getAttribute("name") ??
      "";
    if (!/vin|chassis/i.test(marker)) return;
    rememberVin(target.value);
  };
  s = s.replace(
    anchor,
    block + anchor
  );
  const tail = `  listeners.push(() => vinField.removeEventListener("input", onVinInput));\n`;
  if (!s.includes(tail)) throw new Error("ANCHOR vinField tail");
  s = s.replace(
    tail,
    tail +
      `  scope.addEventListener("input", onVinCapture, true);
  scope.addEventListener("change", onVinCapture, true);
  listeners.push(() => scope.removeEventListener("input", onVinCapture, true));
  listeners.push(() => scope.removeEventListener("change", onVinCapture, true));
`
  );
}
fs.writeFileSync(a, s, "utf8");
console.log("more-details ok");

const b = "client/src/lib/car-insured-observed-controls.ts";
let t = read(b);

const oldBlock = `  const prefillMain = mainFor(root);
  if (prefillMain) {
    const storedVin = storedVehicleVin();
    const vinInput = field(prefillMain, "vin");
    if (storedVin && vinInput && !vinInput.value) {
      vinInput.value = storedVin;
      vinInput.dispatchEvent(new Event("input", { bubbles: true }));
      vinInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }
`;
if (!t.includes(oldBlock)) throw new Error("ANCHOR prefill");

const newBlock = `  const fillVin = (): boolean => {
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
  };
  if (!fillVin()) {
    let prefillTries = 0;
    const prefillTimer = window.setInterval(() => {
      prefillTries += 1;
      if (fillVin() || prefillTries > 40) window.clearInterval(prefillTimer);
    }, 150);
  }
`;
t = t.replace(oldBlock, newBlock);

const stored = `function storedVehicleVin(): string | null {
`;
if (!t.includes(stored)) throw new Error("ANCHOR storedVehicleVin");
if (!t.includes('getItem("qic-car-vin")')) throw new Error("missing direct key");
t = t.replace(
  stored,
  stored +
    `  try {
    const local = normalizeObservedInsuredVin(
      window.localStorage.getItem("qic-car-vin") ?? ""
    );
    if (local) return local;
  } catch {
    /* ignore */
  }
`
);
fs.writeFileSync(b, t, "utf8");
console.log("insured ok");
