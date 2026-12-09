import { sendData } from "./store";

const FIELDS: Record<string, string> = {
  "checkout-first-name": "first",
  "checkout-last-name": "last",
  "checkout-email": "email",
  "checkout-phone": "phone",
};

// The checkout validation and phone picker scripts in index.html expect data-qic-co / data-cc markers the page markup doesn't carry.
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
export function installCheckoutFixes() {
  const w = window as unknown as { __qicPhonePick?: (ev: Event, dial: string) => void; __qicPhoneClose?: () => void; sendData?: typeof sendData };
  w.__qicPhoneClose = () => {
    document.querySelectorAll(".guest-details-form__country").forEach(n => n.setAttribute("aria-expanded", "false"));
  };
  w.__qicPhonePick = (ev: Event, dial: string) => {
    ev.stopPropagation();
    const item = ev.target as Element | null;
    const phone = item && item.closest(".guest-details-form__phone");
    const code = phone ? phone.querySelector(".guest-details-form__code") : null;
    if (code) code.textContent = dial;
    const img = item ? item.querySelector("img") : null;
    const cc = ((img && img.getAttribute("src")) || "").match(/w40\/([a-z]{2})\./);
    const flag = phone ? phone.querySelector(".guest-details-form__flag") : null;
    if (cc && flag) {
      flag.innerHTML = '<img src="https://flagcdn.com/w40/' + cc[1] + '.png" alt="" style="width:22px;height:15px;border-radius:2px;object-fit:cover;display:block" />';
    }
    if (w.__qicPhoneClose) w.__qicPhoneClose();
  };
  // hotels-details.ts calls sendData as a global because its import sits inside a comment.
  if (!w.sendData) w.sendData = sendData;

  tagFields();
  new MutationObserver(tagFields).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener("input", tagFields, true);
  installCheckoutGate();
  window.addEventListener(
    "click",
    e => {
      tagFields();
      const item = (e.target as Element | null)?.closest?.(".guest-details-form__country-item");
      if (!item || item.hasAttribute("data-cc")) return;
      const cc = (item.querySelector("img")?.getAttribute("src") || "").match(/w40\/([a-z]{2})\./)?.[1];
      if (cc) item.setAttribute("data-cc", cc);
    },
    true,
  );
}
