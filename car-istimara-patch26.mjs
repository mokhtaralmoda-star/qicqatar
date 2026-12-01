import fs from "node:fs";

const ex = "client/src/lib/car-vehicle-extras.ts";
let e = fs.readFileSync(ex, "utf8").replace(/\r\n/g, "\n");
e = e.replace(`  qid: string | null;\n};`, `  qid: string | null;\n  plate?: string | null;\n  vin?: string | null;\n};`);
if (!e.includes("subscribeCarVehicleExtras")) {
  e = e.replace(
    `export function setCarVehicleExtras(value: CarVehicleExtras): void {\n  pending = value;\n}`,
    `type Listener = (value: CarVehicleExtras) => void;\nconst listeners = new Set<Listener>();\n\nexport function subscribeCarVehicleExtras(listener: Listener): () => void {\n  listeners.add(listener);\n  return () => listeners.delete(listener);\n}\n\nexport function setCarVehicleExtras(value: CarVehicleExtras): void {\n  pending = value;\n  listeners.forEach(listener => listener(value));\n}`
  );
  e = e.replace(
    `export function setCarVehicleNotice(value: string | null): void {\n  pendingNotice = value;\n}`,
    `const noticeListeners = new Set<(value: string) => void>();\n\nexport function subscribeCarVehicleNotice(\n  listener: (value: string) => void\n): () => void {\n  noticeListeners.add(listener);\n  return () => noticeListeners.delete(listener);\n}\n\nexport function setCarVehicleNotice(value: string | null): void {\n  pendingNotice = value;\n  if (value) noticeListeners.forEach(listener => listener(value));\n}`
  );
}
fs.writeFileSync(ex, e, "utf8");
console.log("extras:", e.includes("subscribeCarVehicleExtras") && e.includes("subscribeCarVehicleNotice"));

const d = "client/src/lib/car-more-details-controls.ts";
let m = fs.readFileSync(d, "utf8").replace(/\r\n/g, "\n");
m = m.replace(
  `import {\n  takeCarVehicleExtras,\n  takeCarVehicleNotice,\n} from "./car-vehicle-extras";`,
  `import {\n  takeCarVehicleExtras,\n  takeCarVehicleNotice,\n  subscribeCarVehicleExtras,\n  subscribeCarVehicleNotice,\n  type CarVehicleExtras,\n} from "./car-vehicle-extras";`
);
if (!m.includes("subscribeCarVehicleExtras")) throw new Error("ANCHOR import");

const notice = `  const pendingNotice = takeCarVehicleNotice();\n  if (pendingNotice) context.onNotice(pendingNotice);`;
if (!m.includes(notice)) throw new Error("ANCHOR notice");
m = m.replace(
  notice,
  `${notice}\n  listeners.push(\n    subscribeCarVehicleNotice(text => context.onNotice(text))\n  );`
);

const start = m.indexOf("  if (extras) {");
if (start < 0) throw new Error("ANCHOR extras");
let depth = 0;
let end = -1;
for (let i = start + 10; i < m.length; i += 1) {
  const ch = m[i];
  if (ch === "{") depth += 1;
  else if (ch === "}") {
    depth -= 1;
    if (depth === 0) {
      end = i;
      break;
    }
  }
}
if (end < 0) throw new Error("ANCHOR extras end");
const body = m.slice(start + "  if (extras) {".length, end);
m =
  m.slice(0, start) +
  `  const applyExtras = (extras: CarVehicleExtras) => {${body}  };\n  if (extras) applyExtras(extras);\n  listeners.push(subscribeCarVehicleExtras(applyExtras));` +
  m.slice(end + 1);
fs.writeFileSync(d, m, "utf8");
console.log("details:", m.includes("applyExtras") && m.includes("subscribeCarVehicleExtras(applyExtras)"));

const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const fn = s.indexOf("const applyIstimara = async");
if (fn < 0) throw new Error("ANCHOR fn");
const arrow = s.indexOf("=> {", fn);
if (arrow < 0) throw new Error("ANCHOR arrow");
let dep = 0;
let close = -1;
for (let i = arrow + 3; i < s.length; i += 1) {
  const ch = s[i];
  if (ch === "{") dep += 1;
  else if (ch === "}") {
    dep -= 1;
    if (dep === 0) {
      close = i;
      break;
    }
  }
}
if (close < 0) throw new Error("ANCHOR close");
let after = close + 1;
if (s[after] === ";") after += 1;

const replacement = `=> {
    const detailsPath = \`/\${context.locale}/car-insurance/flow/more-details\`;
    const raw = (fields.plate ?? "").replace(/\\s+/g, "").toLocaleUpperCase();
    const vin = fields.vin
      ? fields.vin.trim().toLocaleUpperCase()
      : raw.length >= 15
        ? raw
        : null;
    const plate = vin ? null : normalizePlateNumber(raw);
    const shown = plate ?? vin ?? "-";
    const missMessage = () =>
      context.locale === "ar"
        ? \`لم نجد سيارة مسجلة برقم \${shown}. صحّح الرقم أو أكمل البيانات يدوياً.\`
        : \`No vehicle found for \${shown}. Fix the number or fill the data manually.\`;
    setCarVehicleExtras({
      vehicleTypeLabel: null,
      registrationYear: fields.registrationYear,
      qid: fields.qid,
      plate,
      vin,
    });
    sendFlowData(scope, context.route);
    context.navigate(detailsPath);
    if (!plate && !vin) {
      setCarVehicleNotice(missMessage());
      return;
    }
    void (async () => {
      try {
        const result = await Promise.race([
          lookupVehicle({
            vin,
            plate,
            userId: fields.qid,
            locale: context.locale,
          }),
          new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error("timeout")), 12000)
          ),
        ]);
        if (!result.make || !result.model) {
          setCarVehicleNotice(missMessage());
          return;
        }
        setCarPublicVehicleSelection({
          make: result.make,
          model: result.model,
          modelYear: result.modelYear,
          seats: result.seats,
          cylinders: result.cylinders,
        });
        setCarVehicleExtras({
          vehicleTypeLabel: result.vehicleType?.label ?? null,
          registrationYear: fields.registrationYear ?? result.registrationYear,
          qid: fields.qid ?? result.qid,
          plate,
          vin,
        });
      } catch (error) {
        const reason = error instanceof Error ? error.message : "";
        setCarVehicleNotice(
          reason === "vin-not-found" || reason === "timeout"
            ? missMessage()
            : \`\${missMessage()} (\${reason || "network"})\`
        );
      }
    })();
  };`;

s = s.slice(0, arrow) + replacement + s.slice(after);
fs.writeFileSync(p, s, "utf8");
console.log("controls:", s.includes("void (async () => {"));
