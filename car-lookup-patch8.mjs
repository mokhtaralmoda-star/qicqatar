import fs from "node:fs";

const write = (p, s) => fs.writeFileSync(p, s, "utf8");
const read = p => fs.readFileSync(p, "utf8");

// 1) extras store
write("client/src/lib/car-vehicle-extras.ts", `export type CarVehicleExtras = {
  vehicleTypeLabel: string | null;
  registrationYear: string | null;
  qid: string | null;
};

let pending: CarVehicleExtras | null = null;

export function setCarVehicleExtras(value: CarVehicleExtras): void {
  pending = value;
}

export function takeCarVehicleExtras(): CarVehicleExtras | null {
  const value = pending;
  pending = null;
  return value;
}
`);

// 2) extend the lookup
let api = read("client/src/lib/car-plate-lookup.ts");
api = api.replace(`  seats: CarLookupChoice | null;
  cylinders: CarLookupChoice | null;
};`, `  seats: CarLookupChoice | null;
  cylinders: CarLookupChoice | null;
  vehicleType: CarLookupChoice | null;
  registrationYear: string | null;
  qid: string | null;
};`);

api = api.replace(`async function post(`, `async function get(path: string): Promise<any> {
  const response = await fetch(API + path, { credentials: "omit" });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

async function post(`);

api = api.replace(`  const payload = await post("/vehicle-props", { vin }, input.locale);
  const props = payload?.vehicleProps ?? payload?.data?.vehicleProps ?? payload;
  return {`, `  const payload = await post("/vehicle-props", { vin }, input.locale);
  const props = payload?.vehicleProps ?? payload?.data?.vehicleProps ?? payload;

  let vehicleType: CarLookupChoice | null = null;
  if (props?.modelId) {
    try {
      const types = await get(
        "/vehicle-types?modelId=" + encodeURIComponent(String(props.modelId))
      );
      if (Array.isArray(types)) {
        const match = types.find(
          (item: any) => String(item?.id) === String(props.vehicleTypeId)
        );
        if (match) vehicleType = choice(match.id, match.name ?? match.label);
      }
    } catch {
      /* vehicle type stays empty */
    }
  }

  let qid: string | null = null;
  if (input.plate) {
    try {
      const owner = await post("/form/plate-qid", { plateNumber: input.plate }, input.locale);
      const value = owner?.qid ?? owner?.civilId ?? owner?.plateQid ?? owner?.data?.qid;
      qid = value == null ? null : String(value).trim() || null;
    } catch {
      /* qid stays empty */
    }
  }

  const registrationYear =
    props?.registrationYear == null
      ? props?.modelYear == null
        ? null
        : String(props.modelYear)
      : String(props.registrationYear);

  return {`);

api = api.replace(`    cylinders: choice(props?.cylindersId, props?.cylindersName),
  };`, `    cylinders: choice(props?.cylindersId, props?.cylindersName),
    vehicleType,
    registrationYear,
    qid,
  };`);
write("client/src/lib/car-plate-lookup.ts", api);

// 3) apply the extras on the details page
let details = read("client/src/lib/car-more-details-controls.ts").replace(/\r\n/g, "\n");
if (!details.includes("car-vehicle-extras")) {
  details = details.replace(`import { installCarMoreDetailsDob } from "./car-more-details-dob";`,
`import { installCarMoreDetailsDob } from "./car-more-details-dob";
import { takeCarVehicleExtras } from "./car-vehicle-extras";`);

  details = details.replace(`  installField("vehicleType");
  installField("registrationYear");
  updateSummary(scope, context.locale);`,
`  installField("vehicleType");
  installField("registrationYear");
  updateSummary(scope, context.locale);

  const extras = takeCarVehicleExtras();
  if (extras) {
    const typeInput = fieldInput(scope, "vehicleType");
    if (typeInput && extras.vehicleTypeLabel) {
      const html = sourceFile(context.locale, FIELD_STEMS.vehicleType);
      if (html) {
        const options = Array.from(
          parseHtmlFragment(scope.ownerDocument, html).querySelectorAll<HTMLElement>(
            '[data-test^="DropdownOptionQC-"]'
          )
        );
        const match = options.find(
          option =>
            normalizedText(optionLabel(option)) ===
            normalizedText(extras.vehicleTypeLabel ?? "")
        );
        const position = Number(
          (match?.getAttribute("data-test") ?? "").match(/-(\\d+)$/)?.[1] ?? NaN
        );
        if (Number.isInteger(position))
          patchCarQuoteState({ vehicleTypeIndex: position });
      }
      typeInput.value = extras.vehicleTypeLabel;
    }
    const yearInput = fieldInput(scope, "registrationYear");
    if (yearInput && extras.registrationYear)
      yearInput.value = extras.registrationYear;
    const qidInput = scope.querySelector<HTMLInputElement>('[data-test="qid-input"]');
    if (qidInput && extras.qid) qidInput.value = extras.qid;
  }`);
  write("client/src/lib/car-more-details-controls.ts", details);
}

// 4) save them when the lookup succeeds
let veh = read("client/src/lib/car-vehicle-controls.ts").replace(/\r\n/g, "\n");
if (!veh.includes("car-vehicle-extras")) {
  veh = veh.replace(`import { captureForPath } from "./original-flow-pages";`,
`import { captureForPath } from "./original-flow-pages";
import { setCarVehicleExtras } from "./car-vehicle-extras";`);

  veh = veh.replace(`      sendFlowData(scope, context.route);
      context.navigate(`, `      setCarVehicleExtras({
        vehicleTypeLabel: result.vehicleType?.label ?? null,
        registrationYear: result.registrationYear,
        qid: result.qid,
      });
      sendFlowData(scope, context.route);
      context.navigate(`);
  write("client/src/lib/car-vehicle-controls.ts", veh);
}

console.log("extras wired");
