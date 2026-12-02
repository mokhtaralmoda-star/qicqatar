import fs from "node:fs";
const p = "client/src/lib/car-insured-observed-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");

if (s.includes("storedVehicleVin")) { console.log("already patched"); process.exit(0); }

const fnAnchor = "export function installObservedCarInsuredCompanyControls(";
if (!s.includes(fnAnchor)) throw new Error("ANCHOR fn");

const helpers = `function vinFromRecord(value: unknown, depth = 0): string | null {
  if (depth > 6 || value == null || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    const entry = record[key];
    if (typeof entry === "string" && /vin|chassis/i.test(key)) {
      const normalized = normalizeObservedInsuredVin(entry);
      if (normalized.length === VIN_LENGTH) return normalized;
    }
  }
  for (const key of Object.keys(record)) {
    const found = vinFromRecord(record[key], depth + 1);
    if (found) return found;
  }
  return null;
}

function vinFromStorage(store: Storage): string | null {
  try {
    for (let i = 0; i < store.length; i += 1) {
      const key = store.key(i) ?? "";
      if (!/vin|chassis/i.test(key)) continue;
      const normalized = normalizeObservedInsuredVin(store.getItem(key) ?? "");
      if (normalized.length === VIN_LENGTH) return normalized;
    }
  } catch {
    /* ignore */
  }
  return null;
}

function storedVehicleVin(): string | null {
  const fromState = vinFromRecord(getCarQuoteState());
  if (fromState) return fromState;
  return vinFromStorage(window.sessionStorage) ?? vinFromStorage(window.localStorage);
}

`;

s = s.replace(fnAnchor, helpers + fnAnchor);

const re = /export function installObservedCarInsuredCompanyControls\([\s\S]{0,400}?\)\s*\{\n/;
const m = re.exec(s);
if (!m) throw new Error("ANCHOR body");

const insertAt = m.index + m[0].length;
const prefill = `  const prefillMain = mainFor(root);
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

s = s.slice(0, insertAt) + prefill + s.slice(insertAt);
fs.writeFileSync(p, s, "utf8");
console.log("ok", s.includes("storedVehicleVin()"), s.includes("vinFromRecord"));
