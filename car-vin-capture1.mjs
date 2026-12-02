import fs from "node:fs";

function load(p) {
  return fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
}

const a = "client/src/lib/car-more-details-controls.ts";
let s = load(a);
if (!s.includes("qic-car-vin")) {
  const anchor = '  installField("registrationYear");\n';
  if (!s.includes(anchor)) throw new Error("ANCHOR fields");
  const block = `  const VIN_KEY = "qic-car-vin";
  const rememberVin = (value: string | null) => {
    try {
      const clean = (value ?? "").trim();
      if (clean) window.sessionStorage.setItem(VIN_KEY, clean);
      else window.sessionStorage.removeItem(VIN_KEY);
    } catch {
      /* ignore */
    }
  };
  const vinField = scope.querySelector<HTMLInputElement>(
    '[data-local-field="vin"]'
  );
  if (vinField) {
    const onVinInput = () => rememberVin(vinField.value);
    vinField.addEventListener("input", onVinInput);
    onVinInput();
    listeners.push(() => vinField.removeEventListener("input", onVinInput));
  }

`;
  s = s.replace(anchor, anchor + block);

  const extrasAnchor = "    currentVin = extras.vin ?? null;\n";
  if (!s.includes(extrasAnchor)) throw new Error("ANCHOR extras");
  s = s.replace(extrasAnchor, extrasAnchor + "    rememberVin(extras.vin ?? null);\n");
  fs.writeFileSync(a, s, "utf8");
  console.log("more-details ok");
} else {
  console.log("more-details already patched");
}

const b = "client/src/lib/car-insured-observed-controls.ts";
let t = load(b);
if (!t.includes('getItem("qic-car-vin")')) {
  const anchor = "function storedVehicleVin(): string | null {\n";
  if (!t.includes(anchor)) throw new Error("ANCHOR storedVehicleVin");
  const direct = `  try {
    const direct = normalizeObservedInsuredVin(
      window.sessionStorage.getItem("qic-car-vin") ?? ""
    );
    if (direct) return direct;
  } catch {
    /* ignore */
  }
`;
  t = t.replace(anchor, anchor + direct);
  fs.writeFileSync(b, t, "utf8");
  console.log("insured ok");
} else {
  console.log("insured already patched");
}
