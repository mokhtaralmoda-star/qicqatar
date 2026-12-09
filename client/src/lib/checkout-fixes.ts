import { sendData } from "./store";
import COUNTRIES from "./visitor-phone-countries.json";

type Country = { iso: string; name: string; callingCode: string; flag: string };
const LIST = COUNTRIES as unknown as Country[];
const QA = LIST.find(c => c.iso === "qa");
const QA_FLAG = QA ? QA.flag : "https://flagcdn.com/w40/qa.png";

const FIELDS: Record<string, string> = {
  "checkout-first-name": "first",
  "checkout-last-name": "last",
  "checkout-email": "email",
  "checkout-phone": "phone",
};

// العلامات data-qic-co التي يتوقعها حارس الدفع
function tagFields() {
  document.querySelectorAll<HTMLElement>(".hotel-checkout [data-test^='checkout-']").forEach(el => {
    const key = FIELDS[el.getAttribute("data-test") ?? ""];
    if (key && !el.hasAttribute("data-qic-co")) el.setAttribute("data-qic-co", key);
  });
}

const REQUIRED: Array<[string, string]> = [
  ["first", "الاسم الأول"],
  ["last", "اسم العائلة"],
  ["email", "البريد الإلكتروني"],
  ["phone", "رقم الجوال"],
];

function markInvalid(el: HTMLElement | null, bad: boolean) {
  if (!el) return;
  if (bad) {
    el.setAttribute("data-qic-invalid", "1");
    el.style.borderColor = "#dc2626";
  } else if (el.getAttribute("data-qic-invalid")) {
    el.removeAttribute("data-qic-invalid");
    el.style.borderColor = "";
  }
}

function installCheckoutGate() {
  const g = window as unknown as { __qicGateReady?: boolean };
  if (g.__qicGateReady) return;
  g.__qicGateReady = true;

  document.addEventListener("click", (e: MouseEvent) => {
    const btn = (e.target as Element | null)?.closest?.(".hotel-checkout__submit");
    if (!btn) return;
    const form = btn.closest(".hotel-checkout") || document;
    const problems: HTMLElement[] = [];
    REQUIRED.forEach(([key]) => {
      const el = form.querySelector('[data-qic-co="' + key + '"]') as HTMLInputElement | null;
      const v = (el && el.value ? el.value : "").trim();
      const bad = !v || (key === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) || (key === "phone" && v.replace(/\D/g, "").length < 6);
      markInvalid(el, bad);
      if (bad && el) problems.push(el);
    });

    const old = document.getElementById("qic-checkout-error");
    if (!problems.length) {
      if (old) old.remove();
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    if (old) old.remove();
    const box = document.createElement("div");
    box.id = "qic-checkout-error";
    box.textContent = "يرجى تعبئة معلومات الحجز المطلوبة قبل الدفع";
    box.style.cssText = "background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;border-radius:10px;padding:10px 14px;font-weight:700;margin-bottom:12px;text-align:center";
    const host = form.querySelector(".guest-details-form") || form;
    host.insertBefore(box, host.firstChild);
    problems[0].scrollIntoView({ behavior: "smooth", block: "center" });
    problems[0].focus({ preventScroll: true });
  }, true);

  document.addEventListener("input", (e: Event) => {
    const el = (e.target as Element | null)?.closest?.("[data-qic-invalid]");
    if (el) markInvalid(el as HTMLElement, false);
  }, true);
}

const PICKER_CSS = [
  ".guest-details-form__phone{position:relative}",
  ".hotel-checkout .guest-details-form__phone .guest-details-form__country{display:inline-flex!important;align-items:center!important;gap:6px!important;cursor:pointer!important}",
  ".hotel-checkout .guest-details-form__phone .guest-details-form__flag{display:inline-flex!important;align-items:center!important;justify-content:center!important;width:24px!important;height:16px!important;min-width:24px!important;min-height:16px!important;max-width:24px!important;max-height:16px!important;flex:0 0 24px!important;overflow:hidden!important;border-radius:3px!important;background:#f1f5f9!important;padding:0!important;margin:0!important}",
  ".hotel-checkout .guest-details-form__phone .guest-details-form__flag svg,.hotel-checkout .guest-details-form__phone .guest-details-form__flag img{width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;display:block!important;object-fit:cover!important}",
  ".guest-details-form__chevron{transition:transform .2s;flex:0 0 auto}",
  '.guest-details-form__phone[data-qic-open="true"] .guest-details-form__chevron{transform:rotate(180deg)!important}',
  ".guest-details-form__country-item{display:flex;align-items:center;gap:10px;width:100%;padding:9px 12px;border:0;background:transparent;border-radius:9px;cursor:pointer;font:inherit;font-size:13px;color:#0f172a;text-align:right}",
  ".guest-details-form__country-item:hover{background:#f1f5f9}",
  ".guest-details-form__country-item img{width:26px;height:18px;border-radius:3px;object-fit:cover;flex:0 0 auto}",
  ".qic-cc-code{color:#475569;direction:ltr;flex:0 0 auto;font-variant-numeric:tabular-nums}",
  ".qic-cc-name{flex:1 1 auto;text-align:right;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
  ".qic-cc-check{flex:0 0 auto;width:16px;color:#4f46e5;font-weight:800;visibility:hidden}",
  ".guest-details-form__country-item.is-selected .qic-cc-check{visibility:visible}",
  ".guest-details-form__country-item.is-selected{background:#eef2ff}",
].join("\n");

function ensurePickerCss() {
  if (document.getElementById("qic-cc-style")) return;
  const s = document.createElement("style");
  s.id = "qic-cc-style";
  s.textContent = PICKER_CSS;
  document.head.appendChild(s);
}

// أنماط inline بـ!important لأن ستايل القالب يستخدم !important وبمحدِّد أقوى
function hardenFlag(el: HTMLElement) {
  const s = el.style;
  s.setProperty("display", "inline-flex", "important");
  s.setProperty("align-items", "center", "important");
  s.setProperty("justify-content", "center", "important");
  s.setProperty("width", "24px", "important");
  s.setProperty("height", "16px", "important");
  s.setProperty("min-width", "24px", "important");
  s.setProperty("min-height", "16px", "important");
  s.setProperty("max-width", "24px", "important");
  s.setProperty("max-height", "16px", "important");
  s.setProperty("flex", "0 0 24px", "important");
  s.setProperty("overflow", "hidden", "important");
  s.setProperty("border-radius", "3px", "important");
  s.setProperty("background", "#f1f5f9", "important");
  s.setProperty("padding", "0", "important");
  s.setProperty("margin", "0", "important");

  const first = el.firstElementChild as HTMLElement | null;
  if (first && first.tagName !== "IMG") el.innerHTML = '<img src="' + QA_FLAG + '" alt="" />';
  const img = el.firstElementChild as HTMLImageElement | null;
  if (img) {
    img.style.setProperty("width", "100%", "important");
    img.style.setProperty("height", "100%", "important");
    img.style.setProperty("display", "block", "important");
    img.style.setProperty("object-fit", "cover", "important");
  }
}

function hardenAll() {
  document.querySelectorAll<HTMLElement>(".guest-details-form__flag").forEach(hardenFlag);
}

function placeDropdown(box: HTMLElement) {
  const s = box.style;
  const mobile = window.matchMedia("(max-width: 768px)").matches;
  s.setProperty("z-index", "80", "important");
  s.setProperty("background", "#fff", "important");
  s.setProperty("border", "1px solid #e2e8f0", "important");
  s.setProperty("border-radius", "14px", "important");
  s.setProperty("box-shadow", "0 22px 48px rgba(15,23,42,.18)", "important");
  s.setProperty("overflow", "auto", "important");
  s.setProperty("padding", "6px", "important");
  s.setProperty("margin", "0", "important");
  s.setProperty("inset-inline-start", "auto", "important");
  s.setProperty("inset-inline-end", "auto", "important");

  const phone = box.closest(".guest-details-form__phone") as HTMLElement | null;

  // الديسكتوب: مثل السابق تماماً (يمتد بعرض حقل الهاتف)
  if (!mobile || !phone) {
    s.setProperty("position", "absolute", "important");
    s.setProperty("top", "calc(100% + 8px)", "important");
    s.setProperty("bottom", "auto", "important");
    s.setProperty("right", "0", "important");
    s.setProperty("left", "0", "important");
    s.setProperty("width", "auto", "important");
    s.setProperty("max-height", "330px", "important");
    return;
  }

  // الجوال: تثبيت القائمة داخل حدود الشاشة أفقياً ورأسياً
  const r = phone.getBoundingClientRect();
  const vw = window.innerWidth || document.documentElement.clientWidth;
  const vh = window.innerHeight || document.documentElement.clientHeight;
  const pad = 10;
  const width = Math.min(vw - pad * 2, Math.max(r.width, 260));
  const left = Math.min(Math.max(pad, r.left), Math.max(pad, vw - pad - width));
  const below = vh - r.bottom - pad - 8;
  const above = r.top - pad - 8;
  const up = below < 200 && above > below;
  const room = Math.min(320, Math.max(140, up ? above : below));

  s.setProperty("position", "fixed", "important");
  s.setProperty("width", Math.round(width) + "px", "important");
  s.setProperty("left", Math.round(left) + "px", "important");
  s.setProperty("right", "auto", "important");
  s.setProperty("max-height", Math.round(room) + "px", "important");
  if (up) {
    s.setProperty("top", "auto", "important");
    s.setProperty("bottom", Math.round(vh - r.top + 8) + "px", "important");
  } else {
    s.setProperty("bottom", "auto", "important");
    s.setProperty("top", Math.round(r.bottom + 8) + "px", "important");
  }
}

function closePhone(phone: HTMLElement) {
  phone.removeAttribute("data-qic-open");
  const trig = phone.querySelector(".guest-details-form__country");
  if (trig) trig.setAttribute("aria-expanded", "false");
  const box = phone.querySelector<HTMLElement>(".guest-details-form__dropdown");
  if (box) box.style.setProperty("display", "none", "important");
}

function openPhone(phone: HTMLElement) {
  buildList(phone);
  phone.setAttribute("data-qic-open", "true");
  const trig = phone.querySelector(".guest-details-form__country");
  if (trig) trig.setAttribute("aria-expanded", "true");
  const box = phone.querySelector<HTMLElement>(".guest-details-form__dropdown");
  if (box) {
    placeDropdown(box);
    box.style.setProperty("display", "block", "important");
    const sel = box.querySelector(".guest-details-form__country-item.is-selected");
    if (sel) (sel as HTMLElement).scrollIntoView({ block: "center" });
  }
}

function buildList(phone: HTMLElement) {
  const box = phone.querySelector<HTMLElement>(".guest-details-form__dropdown");
  if (!box) return;
  placeDropdown(box);
  if (box.getAttribute("data-qic-built")) return;
  const cur = (phone.querySelector(".guest-details-form__code")?.textContent || "+974").trim();
  const frag = document.createDocumentFragment();
  LIST.forEach(c => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "guest-details-form__country-item";
    b.setAttribute("data-dial", c.callingCode);
    b.setAttribute("data-iso", c.iso);
    b.setAttribute("role", "option");
    if (c.callingCode === cur) b.classList.add("is-selected");
    b.innerHTML =
      '<img src="' + c.flag + '" alt="" loading="lazy">' +
      '<span class="qic-cc-code" dir="ltr">' + c.callingCode + "</span>" +
      '<span class="qic-cc-name">' + c.name + "</span>" +
      '<span class="qic-cc-check">✓</span>';
    frag.appendChild(b);
  });
  box.innerHTML = "";
  box.appendChild(frag);
  box.setAttribute("data-qic-built", "1");
}

function applyCountry(phone: HTMLElement, dial: string, iso: string, flagSrc: string) {
  const code = phone.querySelector(".guest-details-form__code");
  if (code) code.textContent = dial;
  const flag = phone.querySelector<HTMLElement>(".guest-details-form__flag");
  if (flag) {
    flag.innerHTML = '<img src="' + (flagSrc || QA_FLAG) + '" alt="" />';
    hardenFlag(flag);
  }
  phone.querySelectorAll(".guest-details-form__country-item").forEach(n => {
    n.classList.toggle("is-selected", n.getAttribute("data-iso") === iso);
  });
  closePhone(phone);
}

function installPicker() {
  const p = window as unknown as {
    __qicPhonePick?: (ev: Event, dial: string) => void;
    __qicPhoneClose?: () => void;
  };

  p.__qicPhoneClose = () => {
    document.querySelectorAll<HTMLElement>(".guest-details-form__phone").forEach(closePhone);
  };

  p.__qicPhonePick = (ev: Event, dial: string) => {
    const item = ev.target as Element | null;
    const phone = item?.closest(".guest-details-form__phone") as HTMLElement | null;
    if (!phone) return;
    const src = item?.querySelector("img")?.getAttribute("src") || "";
    const iso = item?.getAttribute("data-iso") || "";
    applyCountry(phone, dial, iso, src);
  };

  document.addEventListener("click", (e: MouseEvent) => {
    const t = e.target as Element | null;
    if (!t) return;
    const phone = t.closest?.(".guest-details-form__phone") as HTMLElement | null;
    if (!phone) {
      if (p.__qicPhoneClose) p.__qicPhoneClose();
      return;
    }
    const item = t.closest(".guest-details-form__country-item");
    if (item) {
      const iso = item.getAttribute("data-iso") || "";
      const dial = item.getAttribute("data-dial") || "";
      const src = item.querySelector("img")?.getAttribute("src") || "";
      e.stopPropagation();
      if (dial) applyCountry(phone, dial, iso, src);
      return;
    }
    if (t.closest(".guest-details-form__country")) {
      // نُلغي onclick القديم في القالب حتى لا يقلب aria-expanded مرتين
      e.stopPropagation();
      if (phone.getAttribute("data-qic-open") === "true") closePhone(phone);
      else openPhone(phone);
    }
  }, true);

  const reposition = () => {
    if (!window.matchMedia("(max-width: 768px)").matches) return;
    document.querySelectorAll<HTMLElement>('.guest-details-form__phone[data-qic-open="true"]').forEach(ph => {
      const box = ph.querySelector<HTMLElement>(".guest-details-form__dropdown");
      if (box) placeDropdown(box);
    });
  };
  window.addEventListener("scroll", reposition, true);
  window.addEventListener("resize", reposition);
  document.addEventListener("keydown", (e: KeyboardEvent) => {
    if (e.key === "Escape" && p.__qicPhoneClose) p.__qicPhoneClose();
  });
}

export function installCheckoutFixes() {
  const w = window as unknown as { sendData?: typeof sendData };
  // hotels-details.ts يستدعي sendData كمتغيّر عام
  if (!w.sendData) w.sendData = sendData;

  ensurePickerCss();
  installPicker();

  tagFields();
  hardenAll();
  const sync = () => { tagFields(); hardenAll(); };
  new MutationObserver(sync).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("input", sync, true);
  setTimeout(hardenAll, 400);
  setTimeout(hardenAll, 1500);
  installCheckoutGate();
}