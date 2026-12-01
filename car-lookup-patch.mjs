import fs from "node:fs";

const read = p => fs.readFileSync(p, "utf8");
const write = (p, s) => fs.writeFileSync(p, s, "utf8");

// ---------- 1) proxy ----------
const red = "client/public/_redirects";
const r = read(red);
if (!r.includes("/api/v3/*")) {
  write(red, r.replace("/*  /index.html  200", "/api/v3/*  https://qic.online/api/v3/:splat  200\n/*  /index.html  200"));
  console.log("+ _redirects");
} else console.log("= _redirects ok");

const vc = read("vite.config.ts");
if (!vc.includes('"/api/v3"')) {
  write("vite.config.ts", vc.replace(`  server: {
    allowedHosts: true,
  },`, `  server: {
    allowedHosts: true,
    proxy: {
      "/api/v3": { target: "https://qic.online", changeOrigin: true },
      "/api/vehicle-catalog": {
        target: "https://qic.online/api/v3",
        changeOrigin: true,
        rewrite: p => p.replace(/^\\/api\\/vehicle-catalog/, ""),
      },
    },
  },`));
  console.log("+ vite proxy");
} else console.log("= vite ok");

// ---------- 2) lookup module ----------
fs.writeFileSync("client/src/lib/car-plate-lookup.ts", `export type CarLookupChoice = { id: string; label: string };

export type CarLookupResult = {
  vin: string;
  make: CarLookupChoice | null;
  model: CarLookupChoice | null;
  modelYear: CarLookupChoice | null;
  seats: CarLookupChoice | null;
  cylinders: CarLookupChoice | null;
};

const API = "/api/v3";

export function normalizePlateNumber(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\\s\\u200e\\u200f-]/g, "")
    .toLocaleUpperCase()
    .slice(0, 8);
}

export function isValidPlateNumber(value: string): boolean {
  return /^[A-Z0-9]{1,8}$/.test(value);
}

function choice(id: unknown, label: unknown): CarLookupChoice | null {
  const value = id == null ? "" : String(id).trim();
  if (!value) return null;
  const text = label == null ? "" : String(label).trim();
  return { id: value, label: text || value };
}

async function post(path: string, body: unknown, locale: string): Promise<any> {
  const response = await fetch(API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", Language: locale },
    credentials: "omit",
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

export async function lookupVehicle(input: {
  vin?: string | null;
  plate?: string | null;
  locale: string;
}): Promise<CarLookupResult> {
  let vin = input.vin ? input.vin.trim().toLocaleUpperCase() : null;
  if (!vin && input.plate) {
    const found = await post("/get-vin", { plateNumber: input.plate }, input.locale);
    const value = found && (found.vin ?? found.VIN ?? found.data?.vin);
    vin = typeof value === "string" && value.trim() ? value.trim().toLocaleUpperCase() : null;
  }
  if (!vin) throw new Error("vin-not-found");
  const payload = await post("/vehicle-props", { vin }, input.locale);
  const props = payload?.vehicleProps ?? payload?.data?.vehicleProps ?? payload;
  return {
    vin,
    make: choice(props?.makeId, props?.makeName),
    model: choice(props?.modelId, props?.modelName),
    modelYear: choice(props?.modelYear, props?.modelYear),
    seats: choice(props?.seatsId, props?.seatsName),
    cylinders: choice(props?.cylindersId, props?.cylindersName),
  };
}
`, "utf8");
console.log("+ car-plate-lookup.ts");

// ---------- 3) car-vehicle-controls ----------
const veh = "client/src/lib/car-vehicle-controls.ts";
let s = read(veh);

if (!s.includes("car-plate-lookup")) {
  s = s.replace(`} from "./car-vehicle-state";`, `} from "./car-vehicle-state";
import {
  isValidPlateNumber,
  lookupVehicle,
  normalizePlateNumber,
} from "./car-plate-lookup";`);
  console.log("+ import");
} else console.log("= import ok");

if (!s.includes("looking:")) {
  s = s.replace("  },\n  en: {", `    looking: "\u062c\u0627\u0631\u064d \u062c\u0644\u0628 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0633\u064a\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0646\u0637\u0627\u0645 \u0627\u0644\u0623\u0635\u0644\u064a...",
    notFound: "\u0644\u0645 \u0646\u062a\u0645\u0643\u0646 \u0645\u0646 \u0627\u0644\u062a\u0639\u0631\u0641 \u0639\u0644\u0649 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0633\u064a\u0627\u0631\u0629. \u0623\u0643\u0645\u0644 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u064a\u062f\u0648\u064a\u064b\u0627.",
    lookupFailed: "\u062a\u0639\u0630\u0631 \u0627\u0644\u0627\u062a\u0635\u0627\u0644 \u0628\u062e\u062f\u0645\u0629 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0633\u064a\u0627\u0631\u0627\u062a. \u062d\u0627\u0648\u0644 \u0645\u0631\u0629 \u0623\u062e\u0631\u0649 \u0623\u0648 \u0623\u0643\u0645\u0644 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a \u064a\u062f\u0648\u064a\u064b\u0627.",
    invalidPlate: "\u0623\u062f\u062e\u0644 \u0631\u0642\u0645 \u0644\u0648\u062d\u0629 \u0635\u062d\u064a\u062d (\u0623\u062d\u0631\u0641 \u0648\u0623\u0631\u0642\u0627\u0645 \u0641\u0642\u0637\u060c \u062d\u062a\u0649 8 \u062e\u0627\u0646\u0627\u062a).",
  },
  en: {`);
  s = s.replace("  },\n} as const;", `    looking: "Fetching the vehicle details from the original system...",
    notFound: "The vehicle details could not be resolved. Complete them manually.",
    lookupFailed: "The vehicle data service could not be reached. Retry or complete the details manually.",
    invalidPlate: "Enter a valid plate number (letters and digits only, up to 8 characters).",
  },
} as const;`);
  console.log("+ copy");
} else console.log("= copy ok");

if (!s.includes("const rememberedSelection = getCarPublicVehicleSelection();\n    if (!rememberedSelection.make) return;")) {
  s = s.replace(`  const restoreRememberedSelection = async (): Promise<void> => {
    const version = selectionVersion;
    const isCurrent = () => !cleaned && version === selectionVersion;
    if (!rememberedSelection.make) return;`,
`  const restoreRememberedSelection = async (): Promise<void> => {
    const version = selectionVersion;
    const isCurrent = () => !cleaned && version === selectionVersion;
    const rememberedSelection = getCarPublicVehicleSelection();
    if (!rememberedSelection.make) return;`);
  console.log("+ fresh restore");
} else console.log("= restore ok");

const REGION_START = "  // #region plate-lookup";
const REGION_END = "  // #endregion\n";

const region = `  // #region plate-lookup
  let plateLookupRunning = false;

  const lookupStatus = (
    message: string | null,
    tone: "info" | "error" = "info"
  ) => {
    const host = vinInput(scope)?.closest<HTMLElement>(".ds-base-input");
    if (!host) return;
    let element = scope.querySelector<HTMLElement>(
      "[data-local-car-lookup-status]"
    );
    if (!message) {
      element?.remove();
      return;
    }
    if (!element) {
      element = scope.ownerDocument.createElement("p");
      element.setAttribute("data-local-car-lookup-status", "");
      element.dir = context.locale === "ar" ? "rtl" : "ltr";
      element.style.margin = "8px 0 0";
      element.style.fontSize = "14px";
      element.style.lineHeight = "1.7";
      element.style.fontWeight = "500";
      host.insertAdjacentElement("afterend", element);
    }
    element.textContent = message;
    element.style.color = tone === "error" ? "#B3261E" : "#1C1C1C";
  };

  const lookupButton = (): HTMLButtonElement | null => {
    const buttons = Array.from(
      scope.querySelectorAll<HTMLButtonElement>("button")
    );
    return (
      buttons.find(button => {
        const text = normalizedText(button.textContent ?? "");
        return text === "continue" || text === "\u0645\u062a\u0627\u0628\u0639\u0629";
      }) ?? null
    );
  };

  const handleAutomaticContinue = async () => {
    if (plateLookupRunning) return;
    const input = vinInput(scope);
    if (!input) return;
    const vin = normalizeVin(input.value);
    const plate = normalizePlateNumber(input.value);
    const isVin = vin.length === 17;
    if (!isVin && !isValidPlateNumber(plate)) {
      if (plate.length > 8) localVinMessage(input, context.locale);
      else {
        input.setCustomValidity(copy[context.locale].invalidPlate);
        input.setAttribute("aria-invalid", "true");
        input.reportValidity();
      }
      lookupStatus(copy[context.locale].invalidPlate, "error");
      return;
    }
    input.value = isVin ? vin : plate;
    input.setCustomValidity("");
    input.removeAttribute("aria-invalid");
    plateLookupRunning = true;
    const trigger = lookupButton();
    if (trigger) trigger.disabled = true;
    lookupStatus(copy[context.locale].looking);
    try {
      const result = await lookupVehicle({
        vin: isVin ? vin : null,
        plate: isVin ? null : plate,
        locale: context.locale,
      });
      if (cleaned) return;
      if (!result.make || !result.model) {
        lookupStatus(copy[context.locale].notFound, "error");
        return;
      }
      setCarPublicVehicleSelection({
        make: result.make,
        model: result.model,
        modelYear: result.modelYear,
        seats: result.seats,
        cylinders: result.cylinders,
      });
      if (!replaceWithFrame("manual")) return;
      await restoreRememberedSelection();
      if (cleaned) return;
      sendFlowData(scope, context.route);
    } catch {
      if (!cleaned) lookupStatus(copy[context.locale].lookupFailed, "error");
    } finally {
      plateLookupRunning = false;
      const current = lookupButton();
      if (current) current.disabled = false;
    }
  };
  // #endregion
`;

const startAt = s.indexOf(REGION_START);
if (startAt !== -1) {
  const endAt = s.indexOf(REGION_END, startAt);
  s = s.slice(0, startAt) + region + s.slice(endAt + REGION_END.length);
  console.log("~ region replaced");
} else {
  const old = s.match(/  const handleAutomaticContinue = \(\) => \{[\s\S]*?\n  \};\n/);
  if (!old) throw new Error("ANCHOR MISSING: handleAutomaticContinue");
  s = s.replace(old[0], region);
  console.log("+ region inserted");
}

if (!s.includes("statusHideObserver")) {
  s = s.replace(`  root.addEventListener("click", onClick, true);`,
`  const statusHideObserver = new MutationObserver(() => {
    scope.ownerDocument
      .querySelectorAll<HTMLElement>(".qic-original-flow-status")
      .forEach(node => node.style.setProperty("display", "none", "important"));
  });
  statusHideObserver.observe(scope.ownerDocument.body, {
    childList: true,
    subtree: true,
  });
  root.addEventListener("click", onClick, true);`);
  s = s.replace("    listeners.forEach(remove => remove());",
    "    statusHideObserver.disconnect();\n    listeners.forEach(remove => remove());");
  console.log("+ toast hidden");
} else console.log("= toast ok");

write(veh, s);
console.log("patched", veh, "hasLookup:", s.includes("lookupVehicle("));
