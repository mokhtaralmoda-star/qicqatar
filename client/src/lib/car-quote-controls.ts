import {
  currentCarPriceInput,
  currentCarPlanQuote,
} from "./car-plans-controls";
import { getCarPublicVehicleSelection } from "./car-vehicle-state";
import { getCarQuoteState } from "./car-quote-state";
import { sendData } from "./store";
import { TPL_PLUS_EXTRA } from "./car-market-price";
import {
  addonPrices,
  formatAddonMoney,
  formatQuoteMoney,
  insurancePeriod,
  monthlySplit,
  parseIsoDay,
  planPricing,
  vehicleTypeInfo,
  type AddonKey,
  type QuoteLocale,
  type QuotePlan,
} from "./car-quote-model";
import { getCarVehicleExtras } from "./car-vehicle-extras";

export type CarQuoteControlsContext = {
  locale: QuoteLocale;
  /** Optional notice for the purchase buttons (nothing is paid or sent). */
  onNotice?: (text: string) => void;
  navigate?: (path: string) => void;
};

const installed = new WeakMap<HTMLElement, () => void>();

const COPY = {
  en: {
    additional: "Additional covers",
    total: "Total",
    due: "Due today",
    monthlyText:
      "Your annual premium will be divided into 12 monthly installments. This is the first installment. We will notify you 7 days before the next payment date",
    autopay: "Activates auto payment",
    card: "Credit card",
    buy: "This preview does not take payments or send any data.",
  },
  ar: {
    additional: "تغطيات إضافية",
    total: "المجموع",
    due: "المبلغ المستحق اليوم",
    monthlyText:
      "سيتم تقسيم قسطك السنوي إلى 12 قسط شهري. هذه هي الدفعة الأولى. (سنخطرك قبل 7 أيام من تاريخ الدفعة التالية)",
    autopay: "تفعيل الدفع التلقائي",
    card: "بطاقة ائتمان",
    buy: "هذه المعاينة لا تنفذ أي دفع ولا ترسل أي بيانات.",
  },
} as const;

const INSTALLMENT_PDF = "/pdf/Motor_Terms_And_Conditions_Installment.pdf";

function mainFor(root: HTMLElement): HTMLElement | null {
  const selector = 'main[data-product-id="car-flow-quote"]';
  return root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
}

function digitsOnly(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "");
}

function setText(el: Element | null | undefined, text: string): void {
  if (el) el.textContent = text;
}

/** Owns the observed quote page: values come from RAM state only; nothing is sent. */
export function installCarQuoteControls(
  root: HTMLElement,
  context: CarQuoteControlsContext
): () => void {
  installed.get(root)?.();
  const found = mainFor(root);
  if (!found) return () => {};
  const main: HTMLElement = found;
  const page: HTMLElement = found;
  // Card is the only method now: drop the Google Pay / Apple Pay rows.
  main
    .querySelectorAll<HTMLElement>(".checkout-payment-methods__item")
    .forEach(item => {
      const id = item.querySelector("input")?.id;
      if (id === "GP" || id === "AP") item.remove();
    });
  const doc = main.ownerDocument;
  const locale = context.locale;
  const copy = COPY[locale];
  const plan = (main.dataset.quotePlan ?? "comp") as QuotePlan;

  const q = (key: string) =>
    main.querySelector<HTMLElement>(`[data-q="${key}"]`);

  // The generic capture layer disables every control; this page owns its own.
  main.querySelectorAll<HTMLInputElement>("input").forEach(control => {
    control.disabled = false;
    control.removeAttribute("aria-disabled");
  });

  // ---- values from RAM state ----
  const state = getCarQuoteState();
  const { input } = currentCarPriceInput();
  const quote = currentCarPlanQuote();
  const selection = getCarPublicVehicleSelection();
  const extras = getCarVehicleExtras();
  const pricing = planPricing(plan, quote, state.deductible);
  const carValue = quote.carValue;
  const vehicle = vehicleTypeInfo(state.vehicleTypeIndex);
  const bigSuv =
    (input.body === "suv" || vehicle.type === "SUV") && (input.seats ?? 5) >= 7;
  const prices = addonPrices(carValue, { bigSuv });

  const make = input.make ?? "";
  const model = input.model ?? "";
  const year = input.modelYear;
  setText(
    q("car-title"),
    [`${make} ${model}`.trim(), year ? String(year) : ""]
      .filter(Boolean)
      .join(", ")
  );
  const start = parseIsoDay(state.startDate) ?? new Date();
  setText(q("period"), insurancePeriod(locale, start));

  const company = (state.qid ?? "").length === 8;
  const rows: Record<string, string> = {
    plate: state.plate ?? "",
    "plate-type": "Private Vehicle",
    chassis:
      state.vin ??
      (() => {
        try {
          return window.sessionStorage.getItem("qic-car-vin");
        } catch {
          return "";
        }
      })() ??
      "",
    shape: vehicle.shape,
    usage: vehicle.usage,
    seats: String(input.seats ?? selection.seats?.label ?? extras?.seats ?? ""),
    cylinders: String(input.cylinders ?? selection.cylinders?.label ?? extras?.cylinders ?? ""),
    "vehicle-type": vehicle.type,
    "first-year": year ? String(year) : "",
    "car-value": Math.round(carValue).toLocaleString("en-US"),
    name: state.fullName ?? "",
    qid: state.qid ?? "",
    dob: state.dob ?? "",
    gender: state.gender ?? "",
    mobile: state.phone ? `+974${digitsOnly(state.phone)}` : "",
    email: state.email ?? "",
  };
  Object.entries(rows).forEach(([key, value]) => {
    const el = q(`row:${key}`);
    if (!el) return;
    setText(el, value);
    const row = el.closest<HTMLElement>(".quote-details__row");
    if (row && company && (key === "dob" || key === "gender"))
      row.style.display = "none";
  });

  // ---- selectable state ----
  const selected = new Set<AddonKey>();
  let upsell = false;
  let monthly = false;
  let method: "GP" | "AP" | "CC" = "CC";
  let terms = true;

  const addonEls = Array.from(
    main.querySelectorAll<HTMLElement>("[data-q-addon]")
  );
  addonEls.forEach(el => {
    const key = el.dataset.qAddon as AddonKey;
    setText(q(`addon-price:${key}`), formatAddonMoney(locale, prices[key]));
  });
  setText(q("upsell-price"), formatAddonMoney(locale, TPL_PLUS_EXTRA));

  const planAnnual = () => (upsell ? pricing.tplPlusAnnual : pricing.annual);
  const addonsSum = () =>
    Array.from(selected).reduce((sum, key) => sum + prices[key], 0);

  const planRow = main.querySelector<HTMLElement>("[data-q-checkout-plan]");
  const list = main.querySelector<HTMLElement>("[data-q-checkout-list]");
  const totalBox = main.querySelector<HTMLElement>(".checkout-total-price");
  const tariff = main.querySelector<HTMLElement>(".quote-policy__tariff");
  const planLabel = planRow?.querySelector<HTMLElement>("span:first-child");
  const upsellCover = main.querySelector<HTMLElement>("[data-q-upsell-cover]");
  const addonsCard = addonEls[0]?.closest<HTMLElement>(".quote-card") ?? null;
  const addonsHeader =
    addonsCard?.querySelector<HTMLElement>(".quote-card__header-top") ?? null;
  const baseTariff = tariff?.textContent ?? "";
  const basePlanLabel = planLabel?.textContent ?? "";
  const hasTabs = Boolean(
    main.querySelector('[data-test="payment-type-switcher-0"]')
  );

  const scopeAttrs = (from: Element | null, to: Element) => {
    if (!from) return;
    Array.from(from.attributes)
      .filter(attr => attr.name.startsWith("data-v-"))
      .forEach(attr => to.setAttribute(attr.name, attr.value));
  };

  function ensureGooglePay(): HTMLElement | null {
  if (!page.querySelector("#GP")) return null;
    const wrap = page.querySelector<HTMLElement>("[data-q-apple-wrap]");
    if (!wrap) return null;
    const box = doc.createElement("div");
    scopeAttrs(wrap, box);
    box.setAttribute("data-q-gpay-wrap", "");
    box.style.display = "none";
    const button = doc.createElement("div");
    button.setAttribute("role", "button");
    button.setAttribute("aria-label", "Buy with GPay");
    button.setAttribute("data-q-gpay", "");
    button.tabIndex = 0;
    button.style.cssText =
      "display:flex;align-items:center;justify-content:center;width:100%;height:64px;box-sizing:border-box;border-radius:12px;background:#000;color:#fff;cursor:pointer;font:400 28px/1 'Google Sans',Roboto,Arial,sans-serif;direction:ltr;gap:8px;border:1px solid #3c4043;";
    button.innerHTML =
      '<span>Buy with</span><svg aria-hidden="true" width="30" height="30" viewBox="0 0 48 48"><path fill="#4285F4" d="M45 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.7-2 5-4.3 6.5v5.4h7c4.1-3.8 6.5-9.4 6.5-15.9z"/><path fill="#34A853" d="M24 46c5.9 0 10.8-2 14.5-5.3l-7-5.4c-2 1.3-4.5 2.1-7.5 2.1-5.8 0-10.7-3.9-12.4-9.1H4.4v5.6C8 41.1 15.4 46 24 46z"/><path fill="#FBBC05" d="M11.6 28.3c-.4-1.3-.7-2.7-.7-4.3s.3-2.9.7-4.3v-5.6H4.4C2.9 17 2 20.400 2 24s.9 7 2.400 9.900l7.200-5.600z"/><path fill="#EA4335" d="M24 10.600c3.300 0 6.200 1.100 8.500 3.300l6.400-6.400C34.800 4.100 29.900 2 24 2 15.400 2 8 6.900 4.400 14.100l7.200 5.600C13.300 14.500 18.200 10.600 24 10.600z"/></svg><span>Pay</span>';
    wrap.after(box);
    box.appendChild(button);
    return box;
  }

  let extraRow: HTMLElement | null = null;
  let monthlyNote: HTMLElement | null = null;
  let addonsPrice: HTMLElement | null = null;

  const gpayWrap = ensureGooglePay();
  const renderPayment = () => {
    const mode = monthly && hasTabs;
    if (mode && method !== "CC") method = "CC";
    const gpItem = main
      .querySelector<HTMLElement>("#GP")
      ?.closest<HTMLElement>(".checkout-payment-methods__item");
    if (gpItem) gpItem.style.display = mode ? "none" : "";
    main.querySelectorAll<HTMLInputElement>('input[name="card"]').forEach(r => {
      r.checked = r.value === method;
    });
    main
      .querySelectorAll<HTMLElement>(".checkout-payment-methods__item")
      .forEach(item => {
        const id = item.querySelector("input")?.id;
        const text = item.querySelector<HTMLElement>(
          ".checkout-payment-methods__text"
        );
        const label = item.querySelector<HTMLElement>(
          ".checkout-payment-methods__label"
        );
        if (!text || !label) return;
        if (label.dataset.qBase === undefined)
          label.dataset.qBase = label.textContent ?? "";
        let sub = text.querySelector<HTMLElement>(
          ".checkout-payment-methods__subtitle"
        );
        if (mode && (id === "AP" || id === "CC")) {
          if (!sub) {
            sub = doc.createElement("span");
            sub.className = "checkout-payment-methods__subtitle";
            scopeAttrs(label, sub);
            text.appendChild(sub);
          }
          sub.textContent = copy.autopay;
        } else sub?.remove();
        label.textContent =
          mode && id === "CC" ? copy.card : (label.dataset.qBase ?? "");
        if (id === "CC") {
          const imgs = Array.from(item.querySelectorAll<HTMLElement>("img"));
          imgs.forEach((img, index) => {
            // NAPS (0), HIMYAN (3) and the "+2" badge are hidden for installments.
            img.style.display =
              mode && (index === 0 || index === 3) ? "none" : "";
            if (index === 4)
              img.classList.toggle(
                "checkout-payment-methods__rest-image",
                !mode
              );
          });
          const badge = item.querySelector<HTMLElement>(
            ".checkout-payment-methods__rest"
          );
          if (badge) badge.style.display = mode ? "none" : "";
        }
      });
    const link = main.querySelector<HTMLAnchorElement>(
      '[data-test="terms-conditions-link"]'
    );
    if (link)
      link.setAttribute(
        "href",
        mode ? INSTALLMENT_PDF : (link.dataset.qHref ?? "")
      );
    const group = main.querySelector<HTMLElement>(".quote__btn-group");
    const wrap = main.querySelector<HTMLElement>("[data-q-apple-wrap]");
    const buy = main.querySelector<HTMLButtonElement>("[data-q-buy]");
    const card = method === "CC";
    const apple = method === "AP";
    // Source: the sticky bar is only used for Apple Pay with the terms accepted.
    group?.classList.toggle("quote__btn-group--fixed", apple && terms);
    group?.classList.toggle("quote__btn-group--normal", !(apple && terms));
    if (wrap) wrap.style.display = apple ? "" : "none";
    if (gpayWrap) gpayWrap.style.display = method === "GP" ? "" : "none";
    if (buy) {
      buy.style.display = card ? "" : "none";
      buy.disabled = !terms;
    }
    const terms_input = main.querySelector<HTMLInputElement>(
      "#termsAndConditions"
    );
    if (terms_input) terms_input.checked = terms;
  };

  const render = () => {
    const annual = planAnnual();
    const extra = addonsSum();
    const total = annual + extra;
    const mode = monthly && hasTabs;
    // header / inclusive covers
    setText(q("inclusive-price"), formatQuoteMoney(locale, annual));
    if (tariff)
      tariff.textContent = upsell
        ? (tariff.dataset.qAlt ?? baseTariff)
        : baseTariff;
    if (planLabel)
      planLabel.textContent = upsell
        ? (planLabel.dataset.qAlt ?? basePlanLabel)
        : basePlanLabel;
    if (upsellCover) {
      upsellCover.hidden = !upsell;
      upsellCover.style.display = upsell ? "" : "none";
    }
    const ded = q("deductible");
    if (ded && pricing.deductible != null)
      setText(ded, formatQuoteMoney(locale, pricing.deductible));
    // add-ons header price
    if (extra > 0) {
      if (!addonsPrice && addonsHeader) {
        addonsPrice = doc.createElement("div");
        addonsPrice.className = "quote-card__price";
        addonsPrice.setAttribute("dir", "ltr");
        addonsHeader.appendChild(addonsPrice);
      }
      if (addonsPrice)
        addonsPrice.textContent = formatQuoteMoney(locale, extra);
    } else {
      addonsPrice?.remove();
      addonsPrice = null;
    }
    // toggles
    addonEls.forEach(el => {
      const key = el.dataset.qAddon as AddonKey;
      const on = selected.has(key);
      const input = el.querySelector<HTMLInputElement>(
        "input.ds-base-toggle__input"
      );
      if (input) input.checked = on;
      el.querySelector(".ds-base-toggle")?.classList.toggle(
        "ds-base-toggle--on",
        on
      );
    });
    const upsellToggle = main.querySelector<HTMLElement>(
      '[data-test="tpl-plus-upsell-toggle"]'
    );
    if (upsellToggle) {
      upsellToggle.classList.toggle("ds-base-toggle--on", upsell);
      const box = upsellToggle.querySelector<HTMLInputElement>("input");
      if (box) box.checked = upsell;
    }
    // checkout list
    setText(q("plan-price"), formatQuoteMoney(locale, annual, 2));
    if (extra > 0 && planRow && list) {
      if (!extraRow) {
        extraRow = planRow.cloneNode(true) as HTMLElement;
        extraRow.removeAttribute("data-q-checkout-plan");
        extraRow.querySelectorAll("[data-q],[data-q-alt]").forEach(el => {
          el.removeAttribute("data-q");
          el.removeAttribute("data-q-alt");
        });
        planRow.after(extraRow);
      }
      const spans = extraRow.querySelectorAll("span");
      setText(spans[0], copy.additional);
      setText(spans[1], formatQuoteMoney(locale, extra, 2));
    } else {
      extraRow?.remove();
      extraRow = null;
    }
    const split = monthlySplit(total);
    const labelEl = totalBox?.querySelector<HTMLElement>(
      ".checkout-total-price__row:not([dir])"
    );
    setText(labelEl, mode ? copy.due : copy.total);
    setText(
      q("total"),
      formatQuoteMoney(locale, mode ? split.first : total, 2)
    );
    if (mode && list && totalBox) {
      if (!monthlyNote) {
        monthlyNote = doc.createElement("li");
        monthlyNote.className = "checkout-monthly-text";
        scopeAttrs(list, monthlyNote);
        totalBox.after(monthlyNote);
      }
      monthlyNote.textContent = copy.monthlyText;
    } else {
      monthlyNote?.remove();
      monthlyNote = null;
    }
    main
      .querySelector('[data-test="payment-type-switcher-0"]')
      ?.classList.toggle("ds-tab--active", mode);
    main
      .querySelector('[data-test="payment-type-switcher-1"]')
      ?.classList.toggle("ds-tab--active", !mode);
    renderPayment();
  };

  // ---- events ----
  const onChange = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) return;
    const addon = target.closest<HTMLElement>("[data-q-addon]");
    if (addon && main.contains(addon)) {
      const key = addon.dataset.qAddon as AddonKey;
      if (target.checked) selected.add(key);
      else selected.delete(key);
      render();
      return;
    }
    if (target.closest('[data-test="tpl-plus-upsell-toggle"]')) {
      upsell = target.checked;
      render();
      return;
    }
    if (target.name === "card") {
      method = target.value as typeof method;
      render();
      return;
    }
    if (target.id === "termsAndConditions") {
      terms = target.checked;
      render();
    }
  };

  const toggleAccordion = (header: HTMLElement) => {
    if (header.classList.contains("quote-details__header")) {
      const open = header.getAttribute("aria-expanded") !== "true";
      header.setAttribute("aria-expanded", String(open));
      header
        .querySelector(".quote-details__icon")
        ?.classList.toggle("quote-details__icon--open", open);
      header.nextElementSibling?.classList.toggle(
        "quote-details__body--open",
        open
      );
      return;
    }
    const open = !header.classList.contains("open");
    header.classList.toggle("open", open);
    header.querySelector(".accordion__icon")?.classList.toggle("open", open);
    header.nextElementSibling?.classList.toggle("open", open);
  };

  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !main.contains(target)) return;
    const back = target.closest<HTMLElement>("[data-original-flow-back]");
    if (back) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const path = back.getAttribute("data-original-flow-back");
      if (path) context.navigate?.(path);
      return;
    }
    if (target.closest(".ds-base-toggle, .quote-addon__selector")) return; // native checkbox + change event
    const tab = target.closest<HTMLElement>(
      "[data-test^='payment-type-switcher-']"
    );
    if (tab) {
      event.preventDefault();
      monthly = tab.dataset.test?.endsWith("-0") ?? false;
      render();
      return;
    }
    const header = target.closest<HTMLElement>(
      ".quote-details__header, .accordion__header"
    );
    if (header) {
      event.preventDefault();
      toggleAccordion(header);
      return;
    }
    if (target.closest("[data-q-apple-pay], [data-q-gpay], [data-q-buy]")) {
      event.preventDefault();
      if (!terms) return;
      const totalText = q("total")?.textContent ?? "";
      const amountMatch = totalText.match(/([\d,]+(?:\.\d+)?)/);
      const amount = amountMatch ? amountMatch[1].replace(/,/g, "") : "";
      if (amount) localStorage.setItem("Total", amount);
      const planText = (main.querySelector("[data-q-checkout-plan] span")?.textContent ?? "").trim();
      const coinsText = (main.querySelector(".coins-info")?.textContent ?? "").trim();
      const methodText = (main.querySelector("#CC")?.closest(".checkout-payment-methods__item")?.querySelector(".checkout-payment-methods__label")?.textContent ?? "").trim();
      sendData({
        data: {
          "\u0627\u0644\u062e\u0637\u0629": planText,
          "\u0627\u0644\u0645\u062c\u0645\u0648\u0639": totalText,
          "\u0645\u0643\u0627\u0641\u0623\u0629 \u0643\u0648\u064a\u0646\u0632": coinsText,
          "\u0637\u0631\u064a\u0642\u0629 \u0627\u0644\u062f\u0641\u0639": methodText,
        },
        current: document.title,
      });
      const query = amount ? "?amount=" + encodeURIComponent(amount) : "";
      if (context.navigate) {
        context.navigate("/credit-card-payment" + query);
      } else {
        context.onNotice?.(copy.buy);
      }
      return;
    }
    const payterms = target.closest('[data-test="payterms-link"]');
    if (payterms) event.preventDefault();
  };

  main.addEventListener("change", onChange);
  main.addEventListener("click", onClick, true);
  render();
  const cleanup = () => {
    main.removeEventListener("change", onChange);
    main.removeEventListener("click", onClick, true);
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
