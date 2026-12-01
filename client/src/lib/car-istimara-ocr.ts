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
  vin: string | null;
};

export function parseIstimara(raw: string): IstimaraFields {
  let text = latinDigits(raw).replace(/[\u200e\u200f]/g, "");
  // "1 4 6 5 1 7" -> "146517"
  text = text.replace(/(?:\b\d\b[ \t]+){2,}\b\d\b/g, m => m.replace(/[ \t]+/g, ""));

  const lines = text
    .split(/\n+/)
    .map(line => line.trim())
    .filter(Boolean);

  const afterLabel = (label: RegExp, digits: RegExp): string | null => {
    const index = lines.findIndex(line => label.test(line));
    if (index === -1) return null;
    for (let i = index; i < Math.min(lines.length, index + 3); i++) {
      const rest = lines[i].replace(label, " ");
      const found = rest.match(digits);
      if (found) return found[0];
    }
    return null;
  };

  let plate = afterLabel(/\u0631\u0642\u0645\s*\u0627\u0644\u0644\u0648\u062d\u0629/, /\d{1,7}/);
  if (!plate) {
    const runs = text.match(/\b\d{3,7}\b/g);
    if (runs && runs.length) {
      plate = runs.slice().sort((a, b) => b.length - a.length)[0];
    }
  }

  const yearMatch = text.match(/\b(19[7-9]\d|20[0-4]\d)\b/);
  const registrationYear = yearMatch ? yearMatch[1] : null;

  const qid =
    afterLabel(/\u0628\u0637\u0627\u0642\u0629/, /\d{8,11}/) ??
    (text.match(/\b\d{8,11}\b/)?.[0] ?? null);

  const vin =
    afterLabel(/\u0631\u0642\u0645\s*\u0627\u0644\u0642\u0627\u0639\u062f\u0629/, /[A-Z0-9]{11,17}/i) ??
    text.match(/\b[A-HJ-NPR-Z0-9]{17}\b/i)?.[0] ??
    null;

  return {
    plate: plate ? plate.toLocaleUpperCase() : null,
    registrationYear,
    qid,
    vin: vin ? vin.toLocaleUpperCase() : null,
  };
}
