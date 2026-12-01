import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const NEEDLES = ["لم يتم إرسال", "معاينة محلية", "preview only", "no data was sent"];
const EXTS = new Set([".ts", ".tsx", ".html", ".json", ".css"]);
let found = 0;

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (/node_modules|[\\/]dist[\\/]|[\\/]\.git[\\/]/.test(p)) continue;
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (EXTS.has(extname(p))) {
      const text = readFileSync(p, "utf8");
      NEEDLES.forEach(needle => {
        let index = text.indexOf(needle);
        while (index >= 0) {
          found++;
          const line = text.slice(0, index).split("\n").length;
          console.log(p + ":" + line + "  " + needle);
          index = text.indexOf(needle, index + 1);
        }
      });
    }
  }
}

walk("client/src");
walk("client/public");
console.log("total=" + found);