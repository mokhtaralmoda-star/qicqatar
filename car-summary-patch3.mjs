import fs from "node:fs";

const e = "client/src/lib/car-vehicle-extras.ts";
let x = fs.readFileSync(e, "utf8").replace(/\r\n/g, "\n");
x = x.replace(
  `  vin?: string | null;\n};`,
  `  vin?: string | null;\n  seats?: string | null;\n  cylinders?: string | null;\n};`
);
fs.writeFileSync(e, x, "utf8");
console.log("extras type:", x.includes("seats?: string | null;"));

const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");
t = t.replace(
  `type IstimaraSubmit = {\n  plate: string | null;\n  registrationYear: string | null;\n  qid: string | null;\n};`,
  `type IstimaraSubmit = {\n  plate: string | null;\n  registrationYear: string | null;\n  qid: string | null;\n  vin?: string | null;\n  seats?: string | null;\n  cylinders?: string | null;\n};`
);
const vinLine = `      vin: (values.vin ?? "").replace(/\\s+/g, "").toLocaleUpperCase() || null,`;
if (!t.includes(vinLine)) throw new Error("ANCHOR vin line");
t = t.replace(
  vinLine,
  `${vinLine}\n      seats: values.seats || null,\n      cylinders: values.cylinders || null,`
);
fs.writeFileSync(m, t, "utf8");
console.log("modal:", t.includes("seats: values.seats || null"));

const c = "client/src/lib/car-vehicle-controls.ts";
let s = fs.readFileSync(c, "utf8").replace(/\r\n/g, "\n");
const extrasObj = `    setCarVehicleExtras({\n      vehicleTypeLabel: null,\n      registrationYear: fields.registrationYear,\n      qid: fields.qid,\n      plate,\n      vin,\n    });`;
if (!s.includes(extrasObj)) throw new Error("ANCHOR extras");
s = s.replace(
  extrasObj,
  `    setCarVehicleExtras({\n      vehicleTypeLabel: null,\n      registrationYear: fields.registrationYear,\n      qid: fields.qid,\n      plate,\n      vin,\n      seats: fields.seats ?? null,\n      cylinders: fields.cylinders ?? null,\n    });`
);
s = s.replace(
  `    registrationYear: string | null;\n    qid: string | null;\n    vin?: string | null;\n  }): Promise<void> => {`,
  `    registrationYear: string | null;\n    qid: string | null;\n    vin?: string | null;\n    seats?: string | null;\n    cylinders?: string | null;\n  }): Promise<void> => {`
);
fs.writeFileSync(c, s, "utf8");
console.log("controls:", s.includes("seats: fields.seats ?? null"));

const d = "client/src/lib/car-more-details-controls.ts";
let y = fs.readFileSync(d, "utf8").replace(/\r\n/g, "\n");
y = y.replace(
  "let currentVin: string | null = null;",
  "let currentVin: string | null = null;\nlet currentSeats: string | null = null;\nlet currentCylinders: string | null = null;"
);
y = y.replace(
  "    currentVin = extras.vin ?? null;",
  "    currentVin = extras.vin ?? null;\n    currentSeats = extras.seats ?? null;\n    currentCylinders = extras.cylinders ?? null;"
);
y = y.replace(
  `  addRow("\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a", summary.cylinders);\n  addRow("\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f", summary.seats);`,
  `  addRow(\n    "\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a",\n    summary.cylinders ?? currentCylinders\n  );\n  addRow("\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f", summary.seats ?? currentSeats);`
);
fs.writeFileSync(d, y, "utf8");
console.log("details:", y.includes("summary.seats ?? currentSeats"));
