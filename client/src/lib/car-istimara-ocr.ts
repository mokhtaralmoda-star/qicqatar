let loaded: Promise<any> | null = null;

function loadTesseract(): Promise<any> {
  if (loaded) return loaded;
  loaded = new Promise((resolve, reject) => {
    const existing = (window as any).Tesseract;
    if (existing) return resolve(existing);
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    script.onload = () =>
      (window as any).Tesseract
        ? resolve((window as any).Tesseract)
        : reject(new Error("tesseract"));
    script.onerror = () => reject(new Error("tesseract"));
    document.head.appendChild(script);
  });
  return loaded;
}

function latinDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, d => String(d.charCodeAt(0) - 0x06f0));
}

export async function recognizeText(file: File): Promise<string> {
  const T = await loadTesseract();
  const result = await T.recognize(file, "ara+eng");
  return String(result?.data?.text ?? "");
}

export type IstimaraFields = {
  plate: string | null;
  registrationYear: string | null;
  qid: string | null;
};

export function parseIstimara(raw: string): IstimaraFields {
  const text = latinDigits(raw).replace(/\u200e|\u200f/g, "");
  const lines = text
    .split(/\n+/)
    .map(line => line.trim())
    .filter(Boolean);

  const token = /[A-Za-z0-9]{1,8}/;

  let plate: string | null = null;
  const plateIndex = lines.findIndex(line => /\u0631\u0642\u0645\s*\u0627\u0644\u0644\u0648\u062d\u0629/.test(line));
  if (plateIndex !== -1) {
    for (let i = plateIndex; i < Math.min(lines.length, plateIndex + 3); i++) {
      const found = lines[i].match(token);
      if (found && /[0-9]/.test(found[0])) {
        plate = found[0].toLocaleUpperCase();
        break;
      }
    }
  }
  if (!plate) {
    const candidate = lines
      .join(" ")
      .match(/\b[A-Za-z]{0,3}\d{1,6}\b/);
    plate = candidate ? candidate[0].toLocaleUpperCase() : null;
  }

  const yearMatch = text.match(/\b(19[7-9]\d|20[0-4]\d)\b/);
  const registrationYear = yearMatch ? yearMatch[1] : null;

  const qidMatch = text.replace(/\s+/g, " ").match(/\b\d{11}\b/);
  const qid = qidMatch ? qidMatch[0] : null;

  return { plate, registrationYear, qid };
}
