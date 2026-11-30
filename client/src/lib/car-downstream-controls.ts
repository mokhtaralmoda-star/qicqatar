import "./car-downstream-controls.css";

export type CarDownstreamLocale = "ar" | "en";
export type CarDownstreamControlsContext = {
  locale: CarDownstreamLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};

type Step =
  | "plans"
  | "select-insurance-plan"
  | "policy-date"
  | "insured-info"
  | "quote"
  | null;
const installed = new WeakMap<HTMLElement, () => void>();
const COPY = {
  en: {
    blocked:
      "This public static preview does not send or store insurance, customer, quote, policy, payment, or callback data.",
    runtime:
      "The original runtime quote data is not available in this public static preview.",
    sensitive:
      "Sensitive identifiers and service lookup remain disabled in this local preview.",
  },
  ar: {
    blocked:
      "هذه معاينة عامة ثابتة؛ لا ترسل أو تحفظ بيانات التأمين أو العميل أو عرض السعر أو الوثيقة أو الدفع أو معاودة الاتصال.",
    runtime:
      "بيانات عرض السعر الأصلية وقت التشغيل غير متاحة في هذه المعاينة العامة الثابتة.",
    sensitive:
      "تبقى المعرّفات الحساسة والبحث في الخدمة معطلة في هذه المعاينة المحلية.",
  },
} as const;
function cleanRoute(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}
function stepFor(route: string): Step {
  const clean = cleanRoute(route);
  if (clean.endsWith("/plans") || clean === "car-insurance/flow/plans")
    return "plans";
  if (clean === "car-insurance/flow/select-insurance-plan")
    return "select-insurance-plan";
  if (clean === "car-insurance/flow/policy-date") return "policy-date";
  if (clean === "car-insurance/flow/insured-info") return "insured-info";
  if (clean === "car-insurance/flow/quote") return "quote";
  return null;
}
function mainFor(root: HTMLElement): HTMLElement | null {
  const selector = [
    'main[data-original-flow-product="car"][data-source-provenance="observed"]',
    'main[data-original-flow-product="car"][data-source-template-recovered="true"]',
  ].join(",");
  return root.matches(selector) ? root : root.querySelector(selector);
}
function notice(
  context: CarDownstreamControlsContext,
  key: keyof typeof COPY.en
): void {
  context.onNotice(COPY[context.locale][key]);
}
function openModal(main: HTMLElement, name: string): void {
  const modal = main.querySelector<HTMLElement>(
    `[data-local-modal="${CSS.escape(name)}"]`
  );
  if (!modal) return;
  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
}
function closeModal(main: HTMLElement, name: string): void {
  const modal = main.querySelector<HTMLElement>(
    `[data-local-modal="${CSS.escape(name)}"]`
  );
  if (!modal) return;
  modal.hidden = true;
  modal.setAttribute("aria-hidden", "true");
}
/** Local-only behavior for isolated public-template downstream stages. It never imports, calls, or emulates the original service layer. */
export function installCarDownstreamControls(
  root: HTMLElement,
  context: CarDownstreamControlsContext
): () => void {
  installed.get(root)?.();
  const step = stepFor(context.route);
  if (!step) return () => {};
  const main = mainFor(root);
  if (!main) return () => {};
  const listeners: Array<() => void> = [];
  if (step === "quote") {
    main
      .querySelectorAll<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
      >("input, select, textarea")
      .forEach(field => {
        field.disabled = true;
        field.setAttribute("aria-disabled", "true");
      });
    main
      .querySelectorAll<HTMLButtonElement>(
        '[data-original-flow-gate="quote-transaction"], [data-local-action="transaction-submit-disabled"]'
      )
      .forEach(button => {
        button.disabled = true;
        button.setAttribute("aria-disabled", "true");
      });
  }
  const mobile = window.matchMedia("(max-width: 768px)");
  const updateMobile = () => {
    main.querySelectorAll<HTMLElement>("[data-local-modal]").forEach(modal => {
      modal.classList.toggle("ds-modal--mobile", mobile.matches);
    });
  };
  const updateInstallmentToggle = (input: HTMLInputElement) => {
    const toggle = input.closest<HTMLElement>("[data-local-toggle]");
    if (!toggle) return;
    toggle.dataset.localToggleState = input.checked ? "checked" : "unchecked";
    input.setAttribute("aria-checked", String(input.checked));
  };
  main
    .querySelectorAll<HTMLInputElement>(
      '[data-local-toggle-input="installments"]'
    )
    .forEach(updateInstallmentToggle);
  updateMobile();
  mobile.addEventListener("change", updateMobile);
  listeners.push(() => mobile.removeEventListener("change", updateMobile));
  const add = (type: string, handler: EventListener) => {
    main.addEventListener(type, handler, true);
    listeners.push(() => main.removeEventListener(type, handler, true));
  };
  const onClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const locale = target.closest<HTMLElement>("[data-original-flow-language]");
    if (locale && main.contains(locale)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const next = locale.getAttribute("data-original-flow-language");
      if (next === "ar" || next === "en")
        context.navigate(`/${next}/${cleanRoute(context.route)}`);
      return;
    }
    const back = target.closest<HTMLElement>("[data-original-flow-back]");
    if (back && main.contains(back)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const path = back.getAttribute("data-original-flow-back");
      if (path) context.navigate(path);
      return;
    }
    const review = target.closest<HTMLButtonElement>(
      '[data-local-action="toggle-review-details"]'
    );
    if (step === "quote" && review && main.contains(review)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const card = review.closest(".quote-details");
      const body = card?.querySelector(".quote-details__body");
      const icon = card?.querySelector(".quote-details__icon");
      const expanded = review.getAttribute("aria-expanded") !== "true";
      review.setAttribute("aria-expanded", String(expanded));
      body?.classList.toggle("quote-details__body--open", expanded);
      body?.setAttribute("aria-hidden", String(!expanded));
      icon?.classList.toggle("quote-details__icon--open", expanded);
      return;
    }
    if (
      step === "quote" &&
      target.closest(
        '[data-local-action="transaction-submit-disabled"], [data-original-flow-gate="quote-transaction"]'
      )
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const amountMatch = (main.textContent ?? "").match(/([\d,]+\.\d{2})/);
      const amount = amountMatch ? amountMatch[1].replace(/,/g, "") : "";
      if (amount) localStorage.setItem("Total", amount);
      context.navigate(
        `/credit-card-payment${amount ? `?amount=${encodeURIComponent(amount)}` : ""}`
      );
      return;
    }
    const open = target.closest<HTMLElement>("[data-local-modal-open]");
    if (open && main.contains(open)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const name = open.getAttribute("data-local-modal-open");
      if (name) openModal(main, name);
      return;
    }
    const close = target.closest<HTMLElement>("[data-local-modal-close]");
    if (close && main.contains(close)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const name = close.getAttribute("data-local-modal-close");
      if (name) closeModal(main, name);
      return;
    }
    const runtimeAction = target.closest<HTMLElement>(
      '[data-local-action^="runtime-"]'
    );
    if (runtimeAction && main.contains(runtimeAction)) {
      if (
        step === "policy-date" &&
        runtimeAction.dataset.localAction === "runtime-submit"
      )
        return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const action = runtimeAction.dataset.localAction;
      notice(
        context,
        action === "runtime-plan-selection" ||
          action === "runtime-car-value-save" ||
          action === "runtime-car-value-contact"
          ? "runtime"
          : "blocked"
      );
    }
  };
  const onChange = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !main.contains(target)) return;
    if (target.dataset.localToggleInput === "installments")
      updateInstallmentToggle(target);
  };
  add("click", onClick as EventListener);
  add("change", onChange);
  const onSubmit = (event: SubmitEvent) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || !main.contains(form)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    notice(context, step === "insured-info" ? "sensitive" : "blocked");
  };
  add("submit", onSubmit as EventListener);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape")
      main.querySelectorAll<HTMLElement>("[data-local-modal]").forEach(m => {
        m.hidden = true;
        m.setAttribute("aria-hidden", "true");
      });
  };
  add("keydown", onKey as EventListener);
  const cleanup = () => {
    listeners.reverse().forEach(remove => remove());
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
