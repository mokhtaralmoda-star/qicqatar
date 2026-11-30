import {
  CAR_MARKET_PRICE_PROVENANCE,
  bodyClassFromVehicleTypeIndex,
  clampCarValue,
  formatQar,
  quoteCarPlans,
  splitInstallments,
  type CarPlanQuote,
  type CarPriceInput,
} from "./car-market-price";
import {
  getCarQuoteState,
  patchCarQuoteState,
  type CarPlanKind,
} from "./car-quote-state";
import { getCarPublicVehicleSelection } from "./car-vehicle-state";

export type CarPlansLocale = "ar" | "en";
export type CarPlansControlsContext = {
  locale: CarPlansLocale;
  route: string;
  navigate: (path: string) => void;
};

const MAIN_SELECTOR = [
  'main[data-original-flow-product="car"][data-source-provenance="observed"]',
  'main[data-original-flow-product="car"][data-source-template-recovered="true"]',
].join(",");
const FLOW = "car-insurance/flow";
const installed = new WeakMap<HTMLElement, () => void>();

/** Direct visits without a chosen car are priced as a new Nissan Sunny (all three plans show). */
const TEMPLATE_CAR: CarPriceInput = {
  make: "Nissan",
  model: "Sunny",
  modelYear: new Date().getFullYear(),
  cylinders: 4,
  seats: 5,
};

const PERIOD = {
  ar: { month: "/شهر" },
  en: { month: "/month" },
} as const;

/**
 * The captured English plans template still carries a few untranslated Arabic cover texts.
 * Replace them with the matching English wording (English locale only).
 */
const EN_COVER_TEXT: Array<
  [RegExp, string | ((match: RegExpMatchArray) => string)]
> = [
  [/^الأضرار الذاتية$/, "Your car damage"],
  [/^أضرار السيارات الأخرى$/, "Damage to other cars"],
  [
    /^إصابة أو فقدان حياة السائق والركاب$/,
    "Injury or loss of life of the driver and passengers",
  ],
  [
    /^أضرار سيارتك (?:تصل إلى|حتى) ([\d,]+) ر\.ق$/,
    m => `Your car damage up to QAR ${m[1]}`,
  ],
  [
    /^أضرار فيلم حماية الطلاء وتظليل النوافذ$/,
    "Paint protection film and window tint damage",
  ],
  [/^المساعدة على الطريق 24\/7$/, "24/7 roadside assistance"],
  [/^سيارة بديلة لمدة تصل إلى 10 أيام$/, "Replacement car for up to 10 days"],
  [/^الحوادث الشخصية$/, "Personal accident"],
  [/^حماية حياة صاحب الوثيقة$/, "Policyholder life protection"],
  [
    /^استبدال طبقة الحماية الشفافة وتظليل النوافذ القانوني.*?([\d,]+) ر\.ق لكل حادث$/,
    m =>
      `Replacement of professionally installed paint protection film and legal window tint after a covered accident. Up to QAR ${m[1]} per accident`,
  ],
  [
    /^خدمات السحب.*$/,
    "Towing, battery charging, flat-tyre repair and lockout assistance across Qatar, the UAE, Kuwait and Oman",
  ],
  [
    /^سيارة بديلة مؤقتة.*$/,
    "A temporary replacement car in your car's class while your car is in the repair shop. You can use it for up to 10 days",
  ],
  [
    /^مبلغ يُدفع لمرة واحدة في حال فقدان الحياة أو العجز نتيجة.*?([\d,]+) ر\.ق لكل شخص$/,
    m =>
      `A one-time payment in case of death or disability caused by a car accident, covering the driver and passengers. The fixed amount is up to QAR ${m[1]} per person`,
  ],
  [
    /^مبلغ يُدفع لمرة واحدة في حال إصابة صاحب الوثيقة.*?([\d,]+) ر\.ق$/,
    m =>
      `A one-time payment if the policyholder becomes disabled or dies for any reason, not only because of a car accident. The fixed amount is up to QAR ${m[1]}`,
  ],
  [
    /^تغطي تكاليف قطع الغيار والإصلاحات.*?([\d,]+) ر\.ق، ويُطبّق مبلغ اقتطاع قدره ([\d,]+) ر\.ق.*$/,
    m =>
      `Covers spare parts and repairs at approved garages even if you are at fault, with assistance around the clock. It also protects your car from fire and vandalism. Maximum cover is QAR ${m[1]}, with a QAR ${m[2]} excess per claim if the driver is under 21`,
  ],
];
function translateLeftoverArabic(main: HTMLElement): void {
  const walker = main.ownerDocument.createTreeWalker(
    main,
    NodeFilter.SHOW_TEXT
  );
  const nodes: Text[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode())
    if (/[\u0600-\u06FF]/.test(node.nodeValue ?? "")) nodes.push(node as Text);
  nodes.forEach(node => {
    const raw = node.nodeValue ?? "";
    const text = raw.trim();
    for (const [pattern, replacement] of EN_COVER_TEXT) {
      const match = text.match(pattern);
      if (!match) continue;
      node.nodeValue = raw.replace(
        text,
        typeof replacement === "string" ? replacement : replacement(match)
      );
      break;
    }
  });
}
/** Covers listed by the source for every excess tab of the comprehensive quote (all included). */
const DEDUCTIBLE_COPY = {
  ar: {
    qar: "ر.ق",
    covers: [
      ["أضرار سيارتك", true],
      ["أضرار السيارات الأخرى", true],
      ["إصابة أو وفاة السائق والراكب", true],
      ["الإصلاح لدى الوكيل", true],
      ["قطع غيار جديدة دون تكلفة إضافية", true],
      ["الحوادث مجهولة الفاعل وأضرار الوقوف", true],
    ],
  },
  en: {
    qar: "QAR",
    covers: [
      ["Your car damage", true],
      ["Other cars damage", true],
      ["Driver & passenger injury or loss of life", true],
      ["Dealer repairs", true],
      ["New parts at no extra cost", true],
      ["Hit-and-run & parking damage", true],
    ],
  },
} as const;

function cleanRoute(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "")
    .replace(/^\/+|\/+$/g, "");
}

export function isCarPlansRoute(route: string): boolean {
  return cleanRoute(route) === `${FLOW}/plans`;
}
export function isCarDeductibleRoute(route: string): boolean {
  return cleanRoute(route) === `${FLOW}/select-insurance-plan`;
}

function toAsciiDigits(value: string): string {
  return value
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, d => String(d.charCodeAt(0) - 0x06f0));
}
function parseCount(label: string | undefined): number | null {
  if (!label) return null;
  const match = toAsciiDigits(label).match(/\d+/);
  return match ? Number(match[0]) : null;
}

/** Collect only public vehicle metadata for the local estimate. */
export function currentCarPriceInput(): {
  input: CarPriceInput;
  usesTemplateCar: boolean;
} {
  const selection = getCarPublicVehicleSelection();
  const state = getCarQuoteState();
  const usesTemplateCar = !selection.make && !selection.model;
  if (usesTemplateCar)
    return {
      input: { ...TEMPLATE_CAR, carValue: state.carValue },
      usesTemplateCar,
    };
  return {
    usesTemplateCar,
    input: {
      make: selection.make?.label ?? null,
      model: selection.model?.label ?? null,
      modelYear: parseCount(selection.modelYear?.label),
      cylinders: parseCount(selection.cylinders?.label),
      seats: parseCount(selection.seats?.label),
      body: bodyClassFromVehicleTypeIndex(state.vehicleTypeIndex),
      vehicleTypeIndex: state.vehicleTypeIndex,
      carValue: state.carValue,
    },
  };
}

export function currentCarPlanQuote(): CarPlanQuote {
  return quoteCarPlans(currentCarPriceInput().input);
}

function mainFor(root: HTMLElement): HTMLElement | null {
  return root.matches(MAIN_SELECTOR) ? root : root.querySelector(MAIN_SELECTOR);
}

/** Replace the source placeholder dash with a value, remembering the template text. */
function fill(element: Element | null | undefined, value: string): void {
  if (!element) return;
  const el = element as HTMLElement;
  if (el.dataset.localPriceTemplate === undefined)
    el.dataset.localPriceTemplate = el.textContent ?? "";
  el.textContent = (el.dataset.localPriceTemplate ?? "").replace("—", value);
  el.removeAttribute("data-local-runtime-value");
  el.setAttribute("data-local-price-value", value);
}

function replaceInText(root: HTMLElement, from: string, to: string): void {
  const walker = root.ownerDocument.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT
  );
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  nodes.forEach(node => {
    if (node.data.includes(from)) node.data = node.data.split(from).join(to);
  });
}

function formatTyped(digits: string): string {
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

function digitsOnly(value: string): string {
  return toAsciiDigits(value).replace(/\D/g, "").slice(0, 9);
}

function setRangeFill(range: HTMLInputElement): void {
  const min = Number(range.min);
  const max = Number(range.max);
  const value = Number(range.value);
  const percent = max > min ? ((value - min) / (max - min)) * 100 : 0;
  range.style.backgroundSize = `${Math.min(100, Math.max(0, percent))}% 100%`;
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

function flowPath(locale: CarPlansLocale, step: string): string {
  return `/${locale}/${FLOW}/${step}`;
}

function installPlans(
  main: HTMLElement,
  context: CarPlansControlsContext
): () => void {
  const listeners: Array<() => void> = [];
  if (context.locale === "en") translateLeftoverArabic(main);
  const add = (
    target: EventTarget,
    type: string,
    handler: EventListener,
    capture = true
  ) => {
    target.addEventListener(type, handler, capture);
    listeners.push(() => target.removeEventListener(type, handler, capture));
  };
  main.setAttribute("data-local-price-provenance", CAR_MARKET_PRICE_PROVENANCE);
  const select = <T extends Element>(selector: string) =>
    Array.from(main.querySelectorAll<T>(selector));
  const installmentsToggle = () =>
    main.querySelector<HTMLInputElement>(
      '[data-local-toggle-input="installments"]'
    );

  // The source plan buttons need the quote, so they are owned by this controller.
  main
    .querySelectorAll<HTMLElement>(
      '[data-local-action="runtime-plan-selection"]'
    )
    .forEach(button =>
      button.setAttribute("data-local-action", "car-plan-select")
    );
  main
    .querySelectorAll<HTMLElement>(
      '[data-local-action="runtime-car-value-save"]'
    )
    .forEach(button =>
      button.setAttribute("data-local-action", "car-value-save")
    );

  const render = () => {
    const { input, usesTemplateCar } = currentCarPriceInput();
    const quote = quoteCarPlans(input);
    const state = getCarQuoteState();
    const monthly =
      state.installments && Boolean(installmentsToggle()?.checked);
    const cheapest = quote.comprehensive.cheapest;

    // Header: the car chosen in the previous step.
    const selection = getCarPublicVehicleSelection();
    const title = main.querySelector<HTMLElement>(
      ".car-short-info__content-title"
    );
    if (title && !usesTemplateCar) {
      const base = [selection.make?.label, selection.model?.label]
        .filter(Boolean)
        .join(" ");
      title.textContent = selection.modelYear?.label
        ? `${base}, ${selection.modelYear.label}`
        : base;
    }
    const icon = main.querySelector<HTMLElement>(".car-short-info__icon");
    if (icon)
      icon.style.display =
        !usesTemplateCar && selection.make?.label.toLowerCase() !== "nissan"
          ? "none"
          : "";

    const cards: Array<[string, string, string, number]> = [
      ["basic", "tpl", formatQar(quote.tpl.annual), quote.tpl.coins],
      [
        "floating",
        "tpl-plus",
        formatQar(quote.tplPlus.annual),
        quote.tplPlus.coins,
      ],
      [
        "featured",
        "comprehensive",
        formatQar(monthly ? cheapest.installments.monthly : cheapest.annual),
        quote.comprehensive.coins,
      ],
    ];
    cards.forEach(([variant, , price, coins]) => {
      const card = main.querySelector<HTMLElement>(`.plan-card--${variant}`);
      if (!card) return;
      fill(
        card.querySelector(".plan-card__price-value > span:first-child"),
        price
      );
      card
        .querySelector<HTMLElement>(".plan-card__price-prefix")
        ?.removeAttribute("data-local-runtime-value");
      const coinsRow = card.querySelector<HTMLElement>(".plan-card__coins");
      fill(coinsRow?.querySelector("span"), String(coins));
      coinsRow?.removeAttribute("data-local-runtime-value");
    });

    // Period label of the comprehensive card follows the installments toggle.
    const period = main.querySelector<HTMLElement>(
      ".plan-card--featured .plan-card__price-period"
    );
    if (period) {
      if (period.dataset.localAnnualPeriod === undefined)
        period.dataset.localAnnualPeriod = period.textContent ?? "";
      period.textContent = monthly
        ? PERIOD[context.locale].month
        : (period.dataset.localAnnualPeriod ?? "");
    }
    fill(
      main.querySelector(".core-plans__installments-price"),
      formatQar(cheapest.installments.monthly)
    );
    fill(
      main.querySelector(
        '[data-test="plans-car-value"] .core-plans__link-text'
      ),
      formatQar(quote.carValue)
    );

    // Comparison table header: TPL, TPL Plus, Comprehensive.
    const compare = select<HTMLElement>(
      ".compare-plans__head .compare-plans__plan"
    );
    const comparePrices = [
      quote.tpl.annual,
      quote.tplPlus.annual,
      monthly ? cheapest.installments.monthly : cheapest.annual,
    ];
    compare.forEach((plan, index) => {
      if (comparePrices[index] === undefined) return;
      fill(
        plan.querySelector(".compare-plans__plan-price-value"),
        formatQar(comparePrices[index])
      );
      plan
        .querySelector(".compare-plans__plan-price")
        ?.removeAttribute("data-local-runtime-value");
      const note = plan.querySelectorAll<HTMLElement>(
        ".compare-plans__plan-price-note"
      );
      const last = note[note.length - 1];
      if (index === 2 && last) {
        if (last.dataset.localAnnualPeriod === undefined)
          last.dataset.localAnnualPeriod = last.textContent ?? "";
        last.textContent = monthly
          ? PERIOD[context.locale].month
          : (last.dataset.localAnnualPeriod ?? "");
      }
    });

    // Installment details dialog: today + 11 monthly payments = the annual price.
    const split = splitInstallments(cheapest.annual);
    fill(
      main.querySelector('[data-test="installment-details-today"]'),
      formatQar(split.today)
    );
    fill(
      main.querySelector('[data-test="installment-details-monthly"]'),
      formatQar(split.monthly)
    );
    fill(
      main.querySelector('[data-test="installment-details-total"]'),
      formatQar(split.total)
    );

    // Cover amounts that depend on the car value.
    const ownDamage = main.querySelector<HTMLElement>(
      ".plan-card--featured .plan-cover__title"
    );
    if (ownDamage) {
      if (ownDamage.dataset.localCoverTemplate === undefined)
        ownDamage.dataset.localCoverTemplate = ownDamage.textContent ?? "";
      ownDamage.textContent = (
        ownDamage.dataset.localCoverTemplate ?? ""
      ).replace(/\d[\d,]*/, formatQar(quote.comprehensive.ownDamageLimit));
    }
    if (quote.tplPlus.ownDamageLimit !== 5000) {
      main.dataset.localTplPlusLimit = String(quote.tplPlus.ownDamageLimit);
      replaceInText(main, "5,000", formatQar(quote.tplPlus.ownDamageLimit));
    }

    syncCarValueDialog(quote, false);
    applyComprehensiveAvailability(main, quote.comprehensive.available);
  };

  const input = () =>
    main.querySelector<HTMLInputElement>('input[data-test="car-value-input"]');
  const range = () =>
    main.querySelector<HTMLInputElement>('input[data-test="main-input-range"]');

  function syncCarValueDialog(quote: CarPlanQuote, keepTyped: boolean): void {
    const field = input();
    const slider = range();
    if (field && !keepTyped) field.value = formatQar(quote.carValue);
    if (slider) {
      slider.min = String(quote.bounds.min);
      slider.max = String(quote.bounds.max);
      slider.step = "100";
      slider.value = String(quote.carValue);
      setRangeFill(slider);
    }
    const counts = main.querySelectorAll<HTMLElement>(".range__count span");
    if (counts[0]) counts[0].textContent = formatQar(quote.bounds.min);
    if (counts[1]) counts[1].textContent = formatQar(quote.bounds.max);
  }

  const shake = () => {
    const wrapper = input()?.closest<HTMLElement>(".ds-base-input") ?? input();
    if (!wrapper) return;
    wrapper.classList.add("shake");
    setTimeout(() => wrapper.classList.remove("shake"), 1000);
  };

  const proceed = (plan: CarPlanKind) => {
    const quote = currentCarPlanQuote();
    patchCarQuoteState({ plan });
    if (plan === "comprehensive") {
      const tariffs = quote.comprehensive.tariffs;
      if (tariffs.length > 1) {
        context.navigate(flowPath(context.locale, "select-insurance-plan"));
        return;
      }
      patchCarQuoteState({ deductible: tariffs[0]?.deductible ?? null });
    } else {
      patchCarQuoteState({ deductible: null });
    }
    context.navigate(flowPath(context.locale, "plate-number"));
  };

  const choose = (plan: CarPlanKind) => {
    const state = getCarQuoteState();
    // Source: the first TPL pick of a session offers comprehensive cover first.
    if (
      plan === "tpl" &&
      !state.tplNotCoveredShown &&
      currentCarPlanQuote().comprehensive.available
    ) {
      patchCarQuoteState({ tplNotCoveredShown: true });
      openModal(main, "tpl-not-covered");
      return;
    }
    proceed(plan);
  };

  const saveCarValue = () => {
    const field = input();
    if (!field) return;
    const quote = currentCarPlanQuote();
    const typed = Number(digitsOnly(field.value));
    if (!typed) {
      shake();
      return;
    }
    const clamped = clampCarValue(typed, quote.bounds);
    if (clamped !== typed) {
      field.value = formatQar(clamped);
      shake();
    }
    patchCarQuoteState({ carValue: clamped });
    closeModal(main, "car-value");
    render();
  };

  const onClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || !main.contains(target)) return;
    const action = target.closest<HTMLElement>(
      '[data-local-action="car-plan-select"], [data-local-action="car-value-save"]'
    );
    if (!action) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (action.dataset.localAction === "car-value-save") {
      saveCarValue();
      return;
    }
    const test = action.getAttribute("data-test");
    if (test === "tpl-not-covered-select-od") {
      closeModal(main, "tpl-not-covered");
      proceed("comprehensive");
      return;
    }
    if (test === "tpl-not-covered-select-tpl") {
      closeModal(main, "tpl-not-covered");
      proceed("tpl");
      return;
    }
    const card = action.closest<HTMLElement>(".plan-card");
    if (card) {
      choose(
        card.classList.contains("plan-card--featured")
          ? "comprehensive"
          : card.classList.contains("plan-card--floating")
            ? "tpl-plus"
            : "tpl"
      );
      return;
    }
    const buttons = select<HTMLElement>('[data-test="compare-plans-select"]');
    const index = buttons.indexOf(action);
    choose(index === 2 ? "comprehensive" : index === 1 ? "tpl-plus" : "tpl");
  };
  add(main, "click", onClick);

  const onChange = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !main.contains(target)) return;
    if (target.dataset.localToggleInput === "installments") {
      patchCarQuoteState({ installments: target.checked });
      render();
    }
  };
  add(main, "change", onChange, false);

  const onInput = (event: Event) => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !main.contains(target)) return;
    if (target.dataset.test === "car-value-input") {
      const before = target.value;
      const caret = target.selectionStart ?? before.length;
      const digitsBeforeCaret = digitsOnly(before.slice(0, caret)).length;
      const digits = digitsOnly(before);
      const formatted = formatTyped(digits);
      target.value = formatted;
      let position = 0;
      let seen = 0;
      while (position < formatted.length && seen < digitsBeforeCaret) {
        if (/\d/.test(formatted[position])) seen += 1;
        position += 1;
      }
      target.setSelectionRange(position, position);
      const slider = range();
      const quote = currentCarPlanQuote();
      if (slider && digits) {
        slider.value = String(clampCarValue(Number(digits), quote.bounds));
        setRangeFill(slider);
      }
    } else if (target.dataset.test === "main-input-range") {
      const field = input();
      if (field) field.value = formatQar(Number(target.value));
      setRangeFill(target);
    }
  };
  add(main, "input", onInput, false);

  const onBlur = (event: Event) => {
    const target = event.target;
    if (
      !(target instanceof HTMLInputElement) ||
      target.dataset.test !== "car-value-input"
    )
      return;
    const typed = Number(digitsOnly(target.value));
    if (!typed) return;
    const quote = currentCarPlanQuote();
    const clamped = clampCarValue(typed, quote.bounds);
    if (clamped !== typed) {
      target.value = formatQar(clamped);
      const slider = range();
      if (slider) {
        slider.value = String(clamped);
        setRangeFill(slider);
      }
      shake();
    }
  };
  add(main, "focusout", onBlur, false);

  // Re-sync the dialog with the saved value whenever it is dismissed.
  const dialog = main.querySelector<HTMLElement>(
    '[data-local-modal="car-value"]'
  );
  if (dialog) {
    const observer = new MutationObserver(() => {
      if (dialog.hidden) syncCarValueDialog(currentCarPlanQuote(), false);
    });
    observer.observe(dialog, { attributes: true, attributeFilter: ["hidden"] });
    listeners.push(() => observer.disconnect());
  }

  const toggle = installmentsToggle();
  if (toggle) toggle.checked = getCarQuoteState().installments;
  render();
  return () => listeners.reverse().forEach(remove => remove());
}

function checkIcon(included: boolean): string {
  return included
    ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#5927ff"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
    : '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#c9cdd6"/><path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>';
}

/**
 * The source offers Comprehensive online only for cars up to a year old. For older cars
 * it shows two plans (TPL and TPL Plus), no comprehensive card or column, and fewer rows.
 */
const TPL_ONLY_HIDDEN_ROWS = [8, 10, 11];
function applyComprehensiveAvailability(
  main: HTMLElement,
  available: boolean
): void {
  const hide = (element: Element | null | undefined, hidden: boolean) => {
    if (!element) return;
    (element as HTMLElement).hidden = hidden;
    (element as HTMLElement).style.display = hidden ? "none" : "";
  };
  hide(main.querySelector(".core-plans__item--featured"), !available);
  hide(
    main.querySelector(".core-plans__item--basic .core-plans__link--centered"),
    !available
  );
  // Source: the staggered offsets only exist in the three-card layout.
  main
    .querySelectorAll<HTMLElement>(
      ".core-plans__item--basic, .core-plans__item--floating"
    )
    .forEach(item => {
      if (item.dataset.localStagger === undefined)
        item.dataset.localStagger = item.style.marginTop;
      item.style.marginTop = available
        ? (item.dataset.localStagger ?? "")
        : "0px";
    });
  const cards = main.querySelector(".core-plans__cards");
  cards?.classList.toggle("core-plans__cards--3", available);
  cards?.classList.toggle("core-plans__cards--2", !available);
  main
    .querySelectorAll(
      ".compare-plans__plan--featured, .compare-plans__cell--featured"
    )
    .forEach(element => hide(element, !available));
  const rows = Array.from(
    main.querySelectorAll(".compare-plans__scroll .compare-plans__row")
  );
  if (rows.length === 14)
    TPL_ONLY_HIDDEN_ROWS.forEach(index => hide(rows[index], !available));
  main.querySelectorAll<HTMLElement>("[style*='--plans-count']").forEach(el => {
    el.style.setProperty("--plans-count", available ? "3" : "2");
  });
  main.dataset.localComprehensive = available ? "available" : "unavailable";
}

function installDeductible(
  main: HTMLElement,
  context: CarPlansControlsContext
): () => void {
  const listeners: Array<() => void> = [];
  main.setAttribute("data-local-price-provenance", CAR_MARKET_PRICE_PROVENANCE);
  const quote = currentCarPlanQuote();
  const tariffs = quote.comprehensive.tariffs;
  const state = getCarQuoteState();
  let activeId =
    tariffs.find(item => item.deductible === state.deductible)?.id ??
    tariffs[0]?.id;

  const tabs = main.querySelector<HTMLElement>('[data-test="deductible-tabs"]');
  const detail = main.querySelector<HTMLElement>(".insurance-plan__deductible");
  const submit = main.querySelector<HTMLButtonElement>(
    '[data-local-action="runtime-submit"]'
  );
  if (!tabs || !detail || !submit || !tariffs.length) return () => {};
  const copy = DEDUCTIBLE_COPY[context.locale];

  tabs.hidden = false;
  tabs.removeAttribute("hidden");
  tabs.removeAttribute("data-missing-runtime");
  tabs.classList.add(
    "ds-base-tabs",
    "ds-base-tabs--medium",
    "ds-base-tabs--solid"
  );
  tabs.setAttribute("data-v-862e6241", "");
  // The wrapper shares the heading's class in the captured template (it would become a flex row).
  detail.classList.remove("insurance-plan__deductible");
  detail.style.display = "contents";
  detail.hidden = false;
  detail.removeAttribute("hidden");
  detail.removeAttribute("data-missing-runtime");

  const valueNode = detail.querySelector<HTMLElement>(
    '[data-missing-runtime="deductible-value"]'
  );
  const listNode = detail.querySelector<HTMLElement>(
    '[data-missing-runtime="included-covers"]'
  );
  const render = () => {
    tabs.replaceChildren();
    tariffs.forEach((tariff, index) => {
      const button = tabs.ownerDocument.createElement("button");
      button.type = "button";
      button.className = `ds-tab ds-tab--solid ds-tab--medium${tariff.id === activeId ? " ds-tab--active" : ""}`;
      button.setAttribute("data-test", `TabQC-${index}`);
      button.dataset.localTariff = tariff.id;
      button.innerHTML =
        '<div class="ds-tab__content"><span class="ds-tab__label text-medium"></span></div>';
      button.querySelector(".ds-tab__label")!.textContent = formatQar(
        tariff.annual
      );
      tabs.appendChild(button);
    });
    const active = tariffs.find(item => item.id === activeId) ?? tariffs[0];
    const value = valueNode;
    if (value) {
      value.removeAttribute("data-missing-runtime");
      value.textContent = `${copy.qar} ${formatQar(active.deductible)}`;
    }
    const list = listNode;
    if (list) {
      list.removeAttribute("data-missing-runtime");
      list.replaceChildren();
      copy.covers.forEach(([name, included]) => {
        const item = list.ownerDocument.createElement("li");
        item.className = `insured-plan__addon${included ? "" : " insured-plan__addon--not-included"}`;
        item.innerHTML = `${checkIcon(included)}<span class="insured-plan__addon-name"></span>`;
        item.querySelector(".insured-plan__addon-name")!.textContent = name;
        list.appendChild(item);
      });
    }
    // The captured page CSS is scoped to the source component id: stamp every node of the card.
    main
      .querySelectorAll<HTMLElement>(".insurance-plan, .insurance-plan *")
      .forEach(node => node.setAttribute("data-v-8e4ccd5b", ""));
  };
  render();

  submit.style.width = "100%";
  if (submit.parentElement) submit.parentElement.style.marginTop = "24px";
  submit.disabled = false;
  submit.removeAttribute("disabled");
  submit.removeAttribute("aria-disabled");
  submit.classList.remove("ds-base-button--disabled");
  submit.setAttribute("data-local-action", "car-deductible-continue");

  const onClick = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || !main.contains(target)) return;
    const tab = target.closest<HTMLElement>("[data-local-tariff]");
    if (tab && tabs.contains(tab)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      activeId = tab.dataset.localTariff ?? activeId;
      render();
      return;
    }
    const proceedButton = target.closest<HTMLElement>(
      '[data-local-action="car-deductible-continue"]'
    );
    if (proceedButton && main.contains(proceedButton)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const chosen = tariffs.find(item => item.id === activeId);
      patchCarQuoteState({
        plan: "comprehensive",
        deductible: chosen?.deductible ?? null,
      });
      context.navigate(flowPath(context.locale, "plate-number"));
    }
  };
  main.addEventListener("click", onClick, true);
  listeners.push(() => main.removeEventListener("click", onClick, true));
  return () => listeners.reverse().forEach(remove => remove());
}

/**
 * Local-only pricing for the car plans page and the comprehensive excess page.
 * Uses the public vehicle metadata chosen earlier and the documented Qatar-market
 * estimate in car-market-price.ts; nothing is stored or sent anywhere.
 */
export function installCarPlansControls(
  root: HTMLElement,
  context: CarPlansControlsContext
): () => void {
  installed.get(root)?.();
  const plans = isCarPlansRoute(context.route);
  const deductible = isCarDeductibleRoute(context.route);
  if (!plans && !deductible) return () => {};
  const main = mainFor(root);
  if (!main) return () => {};
  const cleanup = plans
    ? installPlans(main, context)
    : installDeductible(main, context);
  const wrapped = () => {
    cleanup();
    installed.delete(root);
  };
  installed.set(root, wrapped);
  return wrapped;
}
