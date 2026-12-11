/**
 * Real 35% discount.
 * The element text keeps the ORIGINAL price so every flow that parses the DOM
 * still reads the real amount; the new price is rendered through CSS ::after.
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

const PRICE_KEY = /(price|amount|premium|totalpaid)$|^(total|subtotal|grandtotal)$|سعر|مبلغ|إجمالي|اجمالي/i;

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

const PRICE_STORE_KEY = /^(total|totalamount|totalprice|amount|price|subtotal|grandtotal)$/i;
const nativeSet = Storage.prototype.setItem;

const DISCOUNT_OFF_PATH = /^\/(?:ar|en)\/(?:home-insurance\/(?:owner-)?about-property|personal-accident-insurance\/payment-select-plan)\/?$/;
function isDiscountOff(): boolean {
  return (
    typeof window !== "undefined" && DISCOUNT_OFF_PATH.test(window.location.pathname)
  );
}

export function installDiscount(): void {
  const w = window as unknown as { __qicDiscount?: boolean };
  if (!w.__qicDiscount) {
    w.__qicDiscount = true;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      if (this === localStorage && !isDiscountOff() && PRICE_STORE_KEY.test(key)) {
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
      ".qic-price-host{color:#e11d48;text-decoration:line-through;text-decoration-thickness:1.5px}",
      ".qic-price-host::after{content:attr(data-qic-new);color:#16a34a;text-decoration:none;font-weight:800;margin-inline-start:.45em;display:inline-block;white-space:nowrap}",
      ".qic-price-old{color:#e11d48;text-decoration:line-through;text-decoration-thickness:1.5px}",
      ".qic-price-new{color:#16a34a;font-weight:800}",
    ].join("\n");
    document.head.appendChild(style);
  }

  if (!document.body) {
    document.addEventListener("DOMContentLoaded", installPriceDisplay);
    return;
  }
  installPriceDisplay();
}

const AR = String.raw`\u0631[\u200f\u200e\s]*\.?[\u200f\u200e\s]*\u0642`;
const CURRENCY = String.raw`(?:${AR}\.?|QAR|QR)`;
const GAP = String.raw`[\s\u200e\u200f]*`;
const HAS_CUR = new RegExp(String.raw`${AR}|QAR|QR`);
const CUR_ONLY = new RegExp(String.raw`^\s*(?:${AR}\.?|QAR|QR)\s*$`);
const NUM = String.raw`(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)`;
const PRICE_RE = new RegExp(
  String.raw`(?<![\d,.])(?:${NUM}(${GAP})(${CURRENCY})|(${CURRENCY})(${GAP})${NUM})(?![\d,.])`,
  "g"
);
const PURE_NUM = /^\s*(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?)\s*$/;
const PRICE_HOST = [
  '[class*="price" i]', '[class*="amount" i]', '[class*="total" i]',
  '[class*="premium" i]', '[class*="cost" i]', '[class*="fee" i]',
  '[data-test*="price" i]', '[data-test*="amount" i]', '[data-test*="total" i]',
  "[data-local-quote-price]", "[data-local-price-kind]",
].join(",");
const SKIP = [
  "[data-qic-nodiscount]", ".qic-price-host", ".qic-price-old", ".qic-price-new",
  ".coverage-card__amount", ".coverage-card__footer",
  ".quote__subcover-price",
  ".policy-limit-card__content",
  ".plans-table",
  '[class*="ds-modal"]', '[class*="subcover" i]', ".product-card-header__description", ".sf-form-subtitle", ".plan-cover__title", ".core-plans__link-text", '[data-test="property-details-home-content"]',
  '[data-test="main-input-range"]', ".range__count",
  '[class*="card-number"]', '[class*="otp"]', '[class*="iban"]',
  '[class*="phone"]', '[class*="countdown"]', '[class*="timer"]',
].join(",");
const BASE = "data-qic-base";

function fmt(n: number, d: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
}

function baseOf(host: Element, base: number): number {
  const saved = Number(host.getAttribute(BASE) ?? 0);
  const realBase = saved && netPrice(saved) === Math.round(base) ? saved : base;
  host.setAttribute(BASE, String(realBase));
  return realBase;
}

function build(oldTxt: string, newTxt: string): HTMLElement {
  const span = document.createElement("span");
  span.className = "qic-price-host";
  span.textContent = oldTxt;
  span.setAttribute("data-qic-new", newTxt);
  return span;
}

function swap(node: Text, box: Element, cur = "", gap = " ", before = false): boolean {
  const raw = (node.nodeValue ?? "").trim();
  if (!PURE_NUM.test(raw)) return false;
  const d = /\.\d+$/.test(raw) ? 2 : 0;
  const base = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(base) || base <= 0) return false;
  const realBase = baseOf(box, base);
  const g = gap || " ";
  const oldTxt = cur ? (before ? cur + g + fmt(realBase, d) : fmt(realBase, d) + g + cur) : fmt(realBase, d);
  const newTxt = cur ? (before ? cur + g + fmt(netPrice(realBase), d) : fmt(netPrice(realBase), d) + g + cur) : fmt(netPrice(realBase), d);
  const span = build(oldTxt, newTxt);
  span.setAttribute("data-qic-orig", raw);
  const rawAll = node.nodeValue ?? "";
  const lead = /^\s/.test(rawAll) ? " " : "";
  const trail = /\s$/.test(rawAll) ? " " : "";
  const out: Node[] = [];
  if (lead) out.push(document.createTextNode(lead));
  out.push(span);
  if (trail) out.push(document.createTextNode(trail));
  node.replaceWith(...out);
  return true;
}

function render(host: HTMLElement, raw: string, before: boolean, cur: string, gap: string): string {
  const d = /\.\d+$/.test(raw) ? 2 : 0;
  const base = Number(raw.replace(/,/g, ""));
  if (!Number.isFinite(base) || base <= 0) return raw;
  const realBase = baseOf(host, base);
  const g = gap || " ";
  const oldTxt = before ? `${cur}${g}${fmt(realBase, d)}` : `${fmt(realBase, d)}${g}${cur}`;
  const newTxt = before ? `${cur}${g}${fmt(netPrice(realBase), d)}` : `${fmt(netPrice(realBase), d)}${g}${cur}`;
  return `<span class="qic-price-host" data-qic-new="${newTxt}" data-qic-orig="${oldTxt}">${oldTxt}</span>`;
}

let queued = false;

function passCurrency(): void {
  if (!document.body) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const v = node.nodeValue;
    if (v && HAS_CUR.test(v)) nodes.push(node);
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

function passCurrencyElements(): void {
  if (!document.body) return;
  const curs = Array.from(document.body.querySelectorAll("span,div,b,i,em,strong,p"))
    .filter(el => !el.closest(SKIP) && CUR_ONLY.test(el.textContent ?? ""));
  for (const cur of curs) {
    const parent = cur.parentElement;
    if (!parent || parent.querySelector(".qic-price-host")) continue;
    const before = cur.previousElementSibling;
    const after = cur.nextElementSibling;
    let done = false;
    for (const [sib, isBefore] of [[before, true], [after, false]] as Array<[Element | null, boolean]>) {
      if (!sib) continue;
      const t = Array.from(sib.childNodes).find(
        n => n.nodeType === 3 && PURE_NUM.test((n.nodeValue ?? "").trim())
      ) as Text | undefined;
      if (t && swap(t, parent, (cur.textContent ?? "").trim(), " ", isBefore)) { done = true; break; }
    }
    if (done) continue;
    const inner = Array.from(parent.childNodes).find(
      n => n.nodeType === 3 && PURE_NUM.test((n.nodeValue ?? "").trim())
    ) as Text | undefined;
    if (inner) swap(inner, parent, (cur.textContent ?? "").trim(), " ", false);
  }
}

function passBareNumbers(): void {
  if (!document.body) return;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) {
    const node = walker.currentNode as Text;
    const v = (node.nodeValue ?? "").trim();
    if (!v || v.length > 14 || !PURE_NUM.test(v)) continue;
    nodes.push(node);
  }
  for (const node of nodes) {
    const host = node.parentElement;
    if (!host || host.closest(SKIP)) continue;
    if (host.querySelector(".qic-price-host")) continue;
    const box = host.closest(PRICE_HOST);
    if (!box || !HAS_CUR.test(box.textContent ?? "")) continue;
    swap(node, box);
  }
}

/** Quote detail rows: a value span with no currency token at all. */
function passQuoteRows(): void {
  if (!document.body) return;
  document.querySelectorAll(".quote-details__value").forEach(el => {
    if (el.getAttribute("data-q") === "row:car-value") return;
    if (el.closest(SKIP) || el.querySelector(".qic-price-host")) return;
    const t = Array.from(el.childNodes).find(
      n => n.nodeType === 3 && PURE_NUM.test((n.nodeValue ?? "").trim())
    ) as Text | undefined;
    if (t) swap(t, el);
  });
}

/** Plan prices inside limit cards must stay discounted even though the card is skipped. */
function passLimitPrices(): void {
  if (!document.body) return;
  document
    .querySelectorAll(".policy-limit-card__price, .policy-limit-card [class*='price' i]")
    .forEach(el => {
      const box = el as HTMLElement;
      if (box.classList.contains("qic-price-host")) return;
      if (box.querySelector(".qic-price-host .qic-price-host")) {
        box.textContent = (box.textContent ?? "").trim();
      }
      const txt0 = box.textContent ?? "";
      PRICE_RE.lastIndex = 0;
      const m = PRICE_RE.exec(txt0);
      PRICE_RE.lastIndex = 0;
      if (!m) return;
      const b4 = Boolean(m[4]);
      const html = render(box, String(b4 ? m[6] : m[1]), b4, String(b4 ? m[4] : m[3]), String(b4 ? m[5] : m[2]));
      if (box.innerHTML !== html) box.innerHTML = html;
      return;
      const txt = box.textContent ?? "";
      if (!PRICE_RE.test(txt)) { PRICE_RE.lastIndex = 0; return; }
      PRICE_RE.lastIndex = 0;
      const holder = document.createElement("span");
      holder.innerHTML = txt.replace(
        PRICE_RE,
        (_m, n1, g1, c1, c2, g2, n2) =>
          render(box, String(c2 ? n2 : n1), Boolean(c2), String(c2 ? c2 : c1), String(c2 ? g2 : g1))
      );
      box.innerHTML = holder.innerHTML;
    });
}

function pass(): void {
  queued = false;
  if (isDiscountOff()) {
    document
      .querySelectorAll(".qic-price-host")
      .forEach(el => el.classList.remove("qic-price-host"));
    return;
  }
  document.querySelectorAll(".qic-price-host").forEach(el => {
    if (!el.parentElement?.closest(SKIP)) return;
    if (el.closest(".policy-limit-card__price")) return;
    if (el.children.length) { el.classList.remove("qic-price-host"); return; }
    const text = el.getAttribute("data-qic-orig") ?? (el.textContent ?? "");
    const prev = el.previousSibling;
    const next = el.nextSibling;
    const lead = prev && !(prev.nodeType === 3 && /\s$/.test(prev.nodeValue ?? "")) && !/^\s/.test(text) ? " " : "";
    const trail = next && !(next.nodeType === 3 && /^\s/.test(next.nodeValue ?? "")) && !/\s$/.test(text) ? " " : "";
    el.replaceWith(document.createTextNode(lead + text + trail));
  });
  passCurrency();
  passCurrencyElements();
  passBareNumbers();
  passQuoteRows();
  passLimitPrices();
}

function installPriceDisplay(): void {
  if (!document.body) return;
  const schedule = () => { if (!queued) { queued = true; requestAnimationFrame(pass); } };
  (window as unknown as { __qicDiscountPass?: () => void }).__qicDiscountPass = pass;
  pass();
  new MutationObserver(schedule).observe(document.body, {
    childList: true, subtree: true, characterData: true,
  });
  window.addEventListener("load", schedule);
  [300, 1000, 2500, 5000].forEach(ms => setTimeout(schedule, ms));
  const timer = setInterval(schedule, 700);
  setTimeout(() => clearInterval(timer), 60000);
}

/* ---- localized quote summary rows: <bdi>ر.ق</bdi> <span data-local-quote-price>100</span> ---- */
function passLocalQuoteRows(): void {
  if (!document.body) return;
  if (isDiscountOff()) {
    document
      .querySelectorAll("[data-local-quote-price].qic-price-host")
      .forEach(el => el.classList.remove("qic-price-host"));
    return;
  }
  const nodes = document.querySelectorAll<HTMLElement>("[data-local-quote-price]");
  nodes.forEach(el => {
    if (el.closest("[data-qic-nodiscount]") || el.closest(".qic-price-host")) return;
    if (el.classList.contains("qic-price-host")) return;
    const raw = (el.textContent ?? "").trim();
    if (!PURE_NUM.test(raw)) return;
    const d = /\.\d+$/.test(raw) ? 2 : 0;
    const base = Number(raw.replace(/,/g, ""));
    if (!Number.isFinite(base) || base <= 0) return;
    el.setAttribute(BASE, String(base));
    el.setAttribute("data-qic-new", fmt(netPrice(base), d));
    el.classList.add("qic-price-host");
    const cur = el.previousElementSibling;
    if (cur && CUR_ONLY.test(cur.textContent ?? "")) cur.classList.add("qic-price-cur");
  });
}

(function installLocalQuoteRows() {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  if (!document.getElementById("qic-discount-css2")) {
    const s = document.createElement("style");
    s.id = "qic-discount-css2";
    s.textContent = ".qic-price-cur{color:#e11d48;text-decoration:line-through;text-decoration-thickness:1.5px}";
    (document.head || document.documentElement).appendChild(s);
  }
  let ticking = false;
  const run = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      try { passLocalQuoteRows(); } catch { /* noop */ }
    });
  };
  if (document.body) run();
  document.addEventListener("DOMContentLoaded", run);
  window.addEventListener("load", run);
  new MutationObserver(run).observe(document.documentElement, {
    childList: true, subtree: true, characterData: true,
  });
  const t = window.setInterval(run, 700);
  window.setTimeout(() => window.clearInterval(t), 180000);
})();
