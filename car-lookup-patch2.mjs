import fs from "node:fs";

const veh = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(veh, "utf8").replace(/\r\n/g, "\n");

if (!s.includes("car-plate-lookup")) {
  s = s.replace(`} from "./car-vehicle-state";`, `} from "./car-vehicle-state";
import {
  isValidPlateNumber,
  lookupVehicle,
  normalizePlateNumber,
} from "./car-plate-lookup";`);
  console.log("+ import");
}

if (!s.includes("looking:")) {
  s = s.replace("  },\n  en: {", `    looking: "\u062c\u0627\u0631\u064d \u062c\u0644\u0628 \u0628\u064a\u0627\u0646\u0627\u062a \u0627\u0644\u0633\u064a\u0627\u0631\u0629 \u0645\u0646 \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u0623\u0635\u0644\u064a...",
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
}

if (!s.includes("const rememberedSelection = getCarPublicVehicleSelection();\n    if (!rememberedSelection.make) return;")) {
  s = s.replace(`    const isCurrent = () => !cleaned && version === selectionVersion;
    if (!rememberedSelection.make) return;`,
`    const isCurrent = () => !cleaned && version === selectionVersion;
    const rememberedSelection = getCarPublicVehicleSelection();
    if (!rememberedSelection.make) return;`);
  console.log("+ fresh restore");
}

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

const fnRange = (src, needle) => {
  const at = src.indexOf(needle);
  if (at === -1) return null;
  const open = src.indexOf("{", at);
  if (open === -1) return null;
  let depth = 0;
  let i = open;
  for (; i < src.length; i++) {
    if (src[i] === "{") depth++;
    else if (src[i] === "}") {
      depth--;
      if (depth === 0) break;
    }
  }
  if (depth !== 0) return null;
  let end = i + 1;
  if (src[end] === ";") end++;
  if (src[end] === "\n") end++;
  return [at, end];
};

let range = null;
const regionStart = s.indexOf("  // #region plate-lookup");
if (regionStart !== -1) {
  const regionEnd = s.indexOf("  // #endregion\n", regionStart);
  if (regionEnd !== -1) range = [regionStart, regionEnd + "  // #endregion\n".length];
}
if (!range) {
  const helperAt = s.indexOf("  let plateLookupRunning = false;");
  const fn = fnRange(s, "const handleAutomaticContinue = ");
  if (fn) range = helperAt !== -1 && helperAt < fn[0] ? [helperAt, fn[1]] : fn;
}
if (!range) throw new Error("ANCHOR MISSING: handleAutomaticContinue");
s = s.slice(0, range[0]) + region + s.slice(range[1]);
console.log("~ function replaced");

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
}

fs.writeFileSync(veh, s, "utf8");
console.log("ok lookup:", s.includes("lookupVehicle("), "region:", s.includes("#region plate-lookup"));
