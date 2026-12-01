import fs from "node:fs";
const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");

const head = `    (side === "front" ? frontFields : backFields).hidden = false;
    setProgress(3);
    if (file.size > MAX_BYTES) {`;
if (!t.includes(head)) throw new Error("ANCHOR head");
t = t.replace(
  head,
  `    const host = side === "front" ? frontFields : backFields;
    host.hidden = false;
    setProgress(3);
    let reading = host.querySelector<HTMLElement>(".qic-ocr-reading");
    if (!reading) {
      reading = document.createElement("p");
      reading.className = "qic-ocr-reading";
      reading.style.cssText = "margin:0 0 12px;font-size:13px;color:#7b7b8b";
      reading.textContent = rtl
        ? "\\u062c\\u0627\\u0631\\u064d \\u0642\\u0631\\u0627\\u0621\\u0629 \\u0627\\u0644\\u0635\\u0648\\u0631\\u0629..."
        : "Reading the photo...";
      host.prepend(reading);
    }
    if (file.size > MAX_BYTES) {`
);

const tail = `      } catch {
        error.hidden = false;
      }
    }
  };`;
if (!t.includes(tail)) throw new Error("ANCHOR tail");
t = t.replace(
  tail,
  `      } catch {
        error.hidden = false;
      }
    } finally {
      reading?.remove();
    }
  };`
);

fs.writeFileSync(m, t, "utf8");
console.log("reading line:", t.includes("qic-ocr-reading"));
console.log("finally:", t.includes("reading?.remove();"));
