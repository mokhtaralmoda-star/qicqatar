import { readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const ROOT = process.cwd();
const DIRS = ["client/src", "client/public", "server"];
const EXTS = new Set([".ts", ".tsx", ".js", ".jsx", ".html", ".json", ".css", ".md", ".svg", ".txt"]);
const SKIP = /(node_modules|[\\/]dist[\\/]|[\\/]\.git[\\/]|package-lock)/;

const D = "\u062F.\u0643";
const S = "\u0631.\u0633";
const Q = "\u0631.\u0642";

let files = 0;
let hits = 0;
const touched = [];

function walk(dir) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (SKIP.test(p)) continue;
    const st = statSync(p);
    if (st.isDirectory()) {
      walk(p);
    } else if (EXTS.has(extname(p))) {
      const before = readFileSync(p, "utf8");
      let text = before;
      const d = before.split(D).length - 1;
      const s = before.split(S).length - 1;
      if (d || s) {
        text = text.split(D).join(Q).split(S).join(Q);
      }
      if (text !== before) {
        writeFileSync(p, text);
        files++;
        hits += d + s;
        touched.push((d + s) + "  " + p);
      }
    }
  }
}

DIRS.forEach(walk);

const cc = join(ROOT, "client/src/pages/CreditCardPayment.tsx");
let cct = readFileSync(cc, "utf8");
const cc2 = cct.replace(/const currency\s*=\s*[^;]+;/, 'const currency = "' + Q + '";');
if (cc2 !== cct) { writeFileSync(cc, cc2); touched.push("fixed card currency line"); }

const adm = join(ROOT, "server/admin/index.html");
let admT = readFileSync(adm, "utf8");
const kd = admT.split(">KD<").length - 1;
admT = admT.split(">KD<").join(">" + Q + "<");
admT = admT.replace(/\.kc-cur\{[^}]*\}/, ".kc-cur{font-size:15px;font-weight:800;letter-spacing:0;direction:rtl}");
writeFileSync(adm, admT);
if (kd) touched.push(kd + "  admin KD");

console.log(touched.join("\n"));
console.log("---");
console.log("files=" + files + " symbols=" + hits + " adminKD=" + kd);