import fs from "node:fs";
const file = "client/src/lib/car-istimara-modal.ts";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");

// copy keys
s = s.replace(`    qid: "\\u0631\\u0642\\u0645 \\u0628\\u0637\\u0627\\u0642\\u0629 \\u0627\\u0644\\u0634\\u0631\\u0643\\u0629",`,
`    qid: "\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0628\\u0637\\u0627\\u0642\\u0629 \\u0627\\u0644\\u0642\\u0637\\u0631\\u064a\\u0629",
    fullName: "\\u0627\\u0644\\u0627\\u0633\\u0645 \\u0627\\u0644\\u0643\\u0627\\u0645\\u0644",
    modelYear: "\\u0633\\u0646\\u0629 \\u0627\\u0644\\u0645\\u0648\\u062f\\u064a\\u0644",
    seats: "\\u0627\\u0644\\u0645\\u0642\\u0627\\u0639\\u062f",
    cylinders: "\\u0627\\u0644\\u0623\\u0633\\u0637\\u0648\\u0627\\u0646\\u0627\\u062a",
    vin: "\\u0631\\u0642\\u0645 \\u0627\\u0644\\u0642\\u0627\\u0639\\u062f\\u0629",`);
s = s.replace(`    qid: "Company card number",`, `    qid: "Qatari ID",
    fullName: "Full name",
    modelYear: "Model year",
    seats: "Seats",
    cylinders: "Cylinders",
    vin: "Chassis number",`);

// containers
s = s.replace(`  const fields = document.createElement("div");
  fields.style.cssText = "display:none;margin-top:6px";`,
`  const frontFields = document.createElement("div");
  frontFields.style.cssText = "display:none;margin:-4px 0 14px";
  const backFields = document.createElement("div");
  backFields.style.cssText = "display:none;margin:-4px 0 14px";`);

// field helper takes a container
s = s.replace(`  const field = (key: string, label: string) => {`,
`  const field = (
    key: string,
    label: string,
    container: HTMLElement
  ) => {`);
s = s.replace(`    fields.appendChild(row);`, `    container.appendChild(row);`);

// field list in source order
s = s.replace(`  field("plate", t.plate);
  field("regYear", t.regYear);
  field("qid", t.qid);`,
`  field("plate", t.plate, frontFields);
  field("regYear", t.regYear, frontFields);
  field("fullName", t.fullName, frontFields);
  field("qid", t.qid, frontFields);
  field("modelYear", t.modelYear, backFields);
  field("seats", t.seats, backFields);
  field("cylinders", t.cylinders, backFields);
  field("vin", t.vin, backFields);`);

// uploadCard reveals its own fields
s = s.replace(`    side: "front" | "back",
    preview: string
  ) => {`, `    side: "front" | "back",
    preview: string,
    host: HTMLElement
  ) => {`);
s = s.replace(`    panel.appendChild(card);
  };`, `    panel.appendChild(card);
    panel.appendChild(host);
  };`);
s = s.replace(`        if (side === "front") fill("qid", parsed.qid);
        fields.style.display = "block";`, `        if (side === "front") fill("qid", parsed.qid);
        host.style.display = "block";`);
s = s.replace(`        status.textContent = t.failed;
        fields.style.display = "block";`, `        status.textContent = t.failed;
        host.style.display = "block";`);

s = s.replace(`  uploadCard(t.front, t.frontHint, "front", FRONT_IMG);
  uploadCard(t.back, t.backHint, "back", BACK_IMG);
  panel.appendChild(fields);`,
`  uploadCard(t.front, t.frontHint, "front", FRONT_IMG, frontFields);
  uploadCard(t.back, t.backHint, "back", BACK_IMG, backFields);`);

fs.writeFileSync(file, s, "utf8");
console.log("fields match the source");
