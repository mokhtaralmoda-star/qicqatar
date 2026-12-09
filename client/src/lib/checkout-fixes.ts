import { sendData } from "./store";
import COUNTRIES from "./visitor-phone-countries.json";

type Country = { iso: string; name: string; callingCode: string; flag: string };
const LIST = COUNTRIES as unknown as Country[];

const FIELDS: Record<string, string> = {
  "checkout-first-name": "first",
  "checkout-last-name": "last",
  "checkout-email": "email",
  "checkout-phone": "phone",
};

// العلامات data-qic-co / data-cc التي تتوقعها سكربتات الحجز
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
  ".guest-details-form__country{display:inline-flex;align-items:center;gap:6px;cursor:pointer}",
  ".guest-details-form__flag{display:inline-flex;align-items:center;justify-content:center;width:24px;height:16px;overflow:hidden;border-radius:3px;flex:0 0 auto;background:#f1f5f9}",
  ".guest-details-form__flag svg,.guest-details-form__flag img{width:100%!important;height:100%!important;display:block;object-fit:cover}",
  ".guest-details-form__chevron{transition:transform .2s;flex:0 0 auto}",
  '.guest-details-form__phone[data-qic-open="true"] .guest-details-form__chevron{transform:rotate(180deg)}',
  ".guest-details-form__dropdown{position:absolute;top:calc(100% + 8px);right:0;left:0;z-index:80;display:none;background:#fff;border:1px solid #e2e8f0;border-radius:14px;box-shadow:0 22px 48px rgba(15,23,42,.18);max-height:330px;overflow:auto;padding:6px;margin:0}",
  '.guest-details-form__phone[data-qic-open="true"] .guest-details-form__dropdown{display:block}',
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

function closePhone(phone: HTMLElement) {
  phone.removeAttribute("data-qic-open");
  const trig = phone.querySelector(".guest-details-form__country");
  if (trig) trig.setAttribute("aria-expanded", "false");
}

function buildList(phone: HTMLElement) {
  const box = phone.querySelector(".guest-details-form__dropdown");
  if (!box || box.getAttribute("data-qic-built")) return;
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
  const flag = phone.querySelector(".guest-details-form__flag");
  if (flag && flagSrc) flag.innerHTML = '<img src="' + flagSrc + '" alt="" />';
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
      if (dial) applyCountry(phone, dial, iso, src);
      return;
    }
    if (t.closest(".guest-details-form__country")) {
      if (phone.getAttribute("data-qic-open") === "true") {
        closePhone(phone);
        return;
      }
      buildList(phone);
      phone.setAttribute("data-qic-open", "true");
      const sel = phone.querySelector(".guest-details-form__country-item.is-selected");
      if (sel) (sel as HTMLElement).scrollIntoView({ block: "center" });
    }
  }, true);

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
  new MutationObserver(tagFields).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("input", tagFields, true);
  installCheckoutGate();
}