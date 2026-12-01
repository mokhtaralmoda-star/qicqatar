import fs from "node:fs";
const m = "client/src/lib/car-istimara-modal.ts";
let t = fs.readFileSync(m, "utf8").replace(/\r\n/g, "\n");

const fnAt = t.indexOf("function postOcr(");
if (fnAt < 0) throw new Error("ANCHOR postOcr");

const fileType = t.indexOf("file: File,", fnAt);
if (fileType < 0) throw new Error("ANCHOR type");
t = t.slice(0, fileType) + "file: Blob," + t.slice(fileType + "file: File,".length);

const append = t.indexOf('body.append("image", file);');
if (append < 0) throw new Error("ANCHOR append");
t =
  t.slice(0, append) +
  'body.append("image", file, "istimara.jpg");' +
  t.slice(append + 'body.append("image", file);'.length);

if (!t.includes("function compress")) {
  t =
    t.slice(0, fnAt) +
    `function compress(file: File): Promise<Blob> {
  return new Promise(resolve => {
    if (file.size <= 700 * 1024) {
      resolve(file);
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const limit = 1400;
      const scale = Math.min(1, limit / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      const context = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!context) {
        resolve(file);
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(
        blob => resolve(blob ?? file),
        "image/jpeg",
        0.8
      );
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    image.src = url;
  });
}

` +
    t.slice(fnAt);
}

const call = "      const data = await postOcr(side, file, setProgress);";
if (!t.includes(call)) throw new Error("ANCHOR run");
t = t.replace(call, "      const data = await postOcr(side, await compress(file), setProgress);");

fs.writeFileSync(m, t, "utf8");
console.log("compress:", t.includes("function compress"));
console.log("call:", t.includes("await compress(file)"));
