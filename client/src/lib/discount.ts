/**
 * Real 35% discount. Applied once on the collected amount; the original price
 * is kept only to render the struck-through old price.
 */
export const DISCOUNT_RATE = 0.35;
const KEEP = 1 - DISCOUNT_RATE;

export function netPrice(value: number): number {
  return Math.max(1, Math.round(value * KEEP));
}

function toNumber(raw: unknown): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) && raw > 0 ? raw : null;
  if (typeof raw !== "string") return null;
  const n = Number(raw.replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/** Amount keys inside the sendData payload (prices only, not people counts). */
const PRICE_KEY = /(price|amount|premium|totalpaid)$|^(total|subtotal|grandtotal)$/i;

export function discountPriceFields<T extends Record<string, unknown> | undefined>(data: T): T {
  if (!data) return data;
  const out: Record<string, unknown> = { ...data };
  for (const [key, value] of Object.entries(out)) {
    if (!PRICE_KEY.test(key.replace(/[_\s-]/g, ""))) continue;
    const n = toNumber(value);
    if (n === null) continue;
    out[key] = typeof value === "number" ? netPrice(n) : String(netPrice(n));
  }
  return out as unknown as T;
}

/* ---- 1. Collected amount: discount on write, keep the original ---- */
const PRICE_STORE_KEY = /^(total|totalamount|totalprice|amount|price|subtotal|grandtotal)$/i;
const nativeSet = Storage.prototype.setItem;

export function installDiscount(): void {
  const w = window as unknown as { __qicDiscount?: boolean };
  if (!w.__qicDiscount) {
    w.__qicDiscount = true;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      if (this === localStorage && PRICE_STORE_KEY.test(key)) {
        const n = toNumber(value);
        if (n !== null) {
          nativeSet.call(this, "TotalBase", String(n));
          return nativeSet.call(this, key, String(netPrice(n)));
        }
      }
      return nativeSet.call(this, key, value);
    };
  }

  if (!document.getElementById("qic-discount-css")) {
    const style = document.createElement("style");
    style.id = "qic-discount-css";
    style.textContent = [
      ".qic-price-old{color:#e11d48;text-decoration:line-through;text-decoration-thickness:1.5px;opacity:.85;font-size:.85em;white-space:nowrap}",
      ".qic-price-new{color:#16a34a;font-weight:800;white-space:nowrap}",
      ".qic-price-old+.qic-price-new{margin-inline-start:.4em}",
    ].join("\n");
    document.head.appendChild(style);
  }

  if (!document.body) {
    document.addEventListener("DOMContentLoaded", installPriceDisplay);
    return;
  }
  installPriceDisplay();
}

/* ---- 2. Display: struck old price + new price, always from the original ---- */
const CURRENCY = String.raw`(?:\u0631\.\u0642\.?|QAR|QR)`;
const NUM = String.raw`(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)`;
const PRICE_RE = new RegExp(
  String.raw`(?<![\d,.])(?:${NUM}(\s*)(${CURRENCY})|(${CURRENCY})(\s*)${NUM})(?![\d,.])`,
  "g"
);
const SKIP = [
  "[data-qic-nodiscount]",
  ".qic-price-old", ".qic-price-new",
  '[data-test="main-input-range"]', ".range__count",
  '[class*="card-number"]', '[class*="otp"]', '[class*="iban"]',
  '[class*="phone"]', '[class*="countdown"]', '[class*="timer"]',
].join(",");
const BASE = "data-qic-base";

function fmt(n: number, d: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}

function render(host: HTMLElement, raw: string, before: boolean, cur: string, gap: string): string {
  const d = /\.\d+$/.test(raw) ? 2 : 0;
  const base = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(base) || base <= 0) return raw;

  // No double discount: if the shown number is already the discounted one, reuse the saved base.
  const saved = Number(host.getAttribute(BASE) ?? 0);
  const realBase = saved && netPrice(saved) === Math.round(base) ? saved : base;
  host.setAttribute(BASE, String(realBase));

  const oldHtml = before
    ? `<span class="qic-price-old">${cur}${gap}${fmt(realBase, d)}</span>`
    : `<span class="qic-price-old">${fmt(realBase, d)}${gap}${cur}</span>`;
  const newHtml = before
    ? `<span class="qic-price-new">${cur}${gap}${fmt(netPrice(realBase), d)}</span>`
    : `<span class="qic-price-new">${fmt(netPrice(realBase), d)}${gap}${cur}</span>`;
  return `${oldHtml} ${newHtml}`;
}

let queued = false;

function pass(): void {
  queued = false;
  if (!document.body) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const v = node.nodeValue;
    if (v && (v.includes("\u0631.\u0642") || v.includes("QAR") || v.includes("QR"))) nodes.push(node);
  }
  for (const node of nodes) {
    const host = node.parentElement;
    if (!host || host.closest(SKIP)) continue;
    if (!PRICE_RE.test(node.nodeValue ?? "")) { PRICE_RE.lastIndex = 0; continue; }
    PRICE_RE.lastIndex = 0;
    const holder = document.createElement("span");
    holder.innerHTML = (node.nodeValue ?? "").replace(
      PRICE_RE,
      (_m, n1, g1, c1, c2, g2, n2) =>
        render(host, String(c2 ? n2 : n1), Boolean(c2), String(c2 ? c2 : c1), String(c2 ? g2 : g1))
    );
    node.replaceWith(...Array.from(holder.childNodes));
  }
}

function installPriceDisplay(): void {
  if (!document.body) return;
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(pass); } };
  pass();
  new MutationObserver(schedule).observe(document.body, {
    childList: true, subtree: true, characterData: true,
  });
}