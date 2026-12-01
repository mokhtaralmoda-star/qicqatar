import fs from "node:fs";

const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");
const at = t.indexOf("options.onSubmit({");
if (at < 0) throw new Error("ANCHOR submit");
const closeAt = t.indexOf("});", at);
if (closeAt < 0) throw new Error("ANCHOR close");
if (!t.slice(at, closeAt).includes("vin")) {
  t =
    t.slice(0, closeAt) +
    `  vin: (values.vin ?? "").replace(/\\s+/g, "").toLocaleUpperCase() || null,\n    ` +
    t.slice(closeAt);
}
fs.writeFileSync(m, t, "utf8");
console.log("vin in payload:", t.slice(at, t.indexOf("});", at)).includes("vin"));

const p = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const old = `      setCarVehicleNotice(
        reason === "vin-not-found"
          ? missMessage()
          : copy[context.locale].lookupFailed
      );`;
if (!s.includes(old)) throw new Error("ANCHOR notice");
s = s.replace(
  old,
  `      setCarVehicleNotice(
        reason === "vin-not-found" || reason === "timeout"
          ? missMessage()
          : \`\${missMessage()} (\${reason || "network"})\`
      );`
);
fs.writeFileSync(p, s, "utf8");
console.log("reason shown:", s.includes('reason || "network"'));
