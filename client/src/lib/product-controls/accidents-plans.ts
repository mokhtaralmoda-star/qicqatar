import type { AccidentsControlContext, AccidentsLocale } from "./accidents";
import {
  accidentsQuoteTotal,
  getAccidentsQuoteContext,
  saveAccidentsQuotePlan,
} from "./accidents-quote-context";
import {
  ACCIDENTS_PLAN_700_GROUPS,
  ACCIDENTS_PLAN_DATA,
  ACCIDENTS_PLAN_OPTIONS,
  ACCIDENTS_PLANS,
  ACCIDENTS_PLANS_COPY,
  accidentsPlanData,
  formatAccidentsPlanPrice,
  type AccidentsPlanGroup,
  type AccidentsPlanPrice,
} from "./accidents-plans-data";

export {
  ACCIDENTS_PLAN_700_GROUPS,
  ACCIDENTS_PLAN_DATA,
  ACCIDENTS_PLAN_OPTIONS,
  ACCIDENTS_PLANS,
} from "./accidents-plans-data";
export {
  accidentsPlanCopy,
  formatAccidentsPlanPrice,
} from "./accidents-plans-data";

const PLANS_PATH = (locale: AccidentsLocale): string =>
  `/${locale}/personal-accident-insurance/payment-select-plan`;

export function accidentsPlansPath(locale: AccidentsLocale): string {
  return PLANS_PATH(locale);
}

export function accidentsPlansBackPath(locale: AccidentsLocale): string {
  return `/${locale}/personal-accident-insurance/user-contacts`;
}

function planPrice(value: string | undefined): AccidentsPlanPrice | null {
  const parsed = Number(value);
  return parsed === 700 || parsed === 400 || parsed === 200 ? parsed : null;
}

type AccordionRef = {
  item: HTMLElement;
  header: HTMLElement;
  arrow: HTMLElement;
  title: HTMLElement;
  price: HTMLElement;
  content: HTMLElement;
  timer: ReturnType<typeof setTimeout> | null;
};

type AttributeSnapshot = {
  present: boolean;
  value: string | null;
};

function attributeSnapshot(element: Element, name: string): AttributeSnapshot {
  return {
    present: element.hasAttribute(name),
    value: element.getAttribute(name),
  };
}

function restoreAttribute(
  element: Element,
  name: string,
  snapshot: AttributeSnapshot
): void {
  if (snapshot.present) element.setAttribute(name, snapshot.value ?? "");
  else element.removeAttribute(name);
}

function pageScope(root: HTMLElement): HTMLElement | null {
  if (
    root.matches(
      ".pab-payment-select-plan, [data-product-id='accidents-flow-payment-select-plan']"
    )
  )
    return root;
  return root.querySelector<HTMLElement>(
    ".pab-payment-select-plan, [data-product-id='accidents-flow-payment-select-plan']"
  );
}

function renderPrice(value: number): string {
  return formatAccidentsPlanPrice(value);
}

const SOURCE_SCOPE_ATTRIBUTE = "data-v-5d23af8b";

function sourceScoped<T extends HTMLElement>(element: T): T {
  element.setAttribute(SOURCE_SCOPE_ATTRIBUTE, "");
  return element;
}

function replaceAccordionContent(
  ref: AccordionRef,
  group: AccidentsPlanGroup,
  locale: AccidentsLocale,
  copy: { insuranceLimitLabel: string }
): void {
  const document = ref.content.ownerDocument;
  const subcover = sourceScoped(document.createElement("div"));
  subcover.className = "quote__subcover";

  group.benefits.forEach(benefit => {
    const item = sourceScoped(document.createElement("div"));
    item.className = "quote__subcover-item";

    const description = sourceScoped(document.createElement("div"));
    description.className = "quote__subcover-describe";
    description.textContent = benefit.names[locale];
    item.appendChild(description);

    if (benefit.limit !== null) {
      const limit = sourceScoped(document.createElement("div"));
      limit.className = "quote__subcover-price";
      const label = sourceScoped(document.createElement("span"));
      label.textContent = copy.insuranceLimitLabel;
      limit.appendChild(label);
      const suffix =
        locale === "ar"
          ? ` ر.ق‎ ${renderPrice(benefit.limit)}`
          : ` QAR ${renderPrice(benefit.limit)}`;
      limit.appendChild(document.createTextNode(suffix));
      item.appendChild(limit);
    }

    subcover.appendChild(item);
  });

  ref.content.replaceChildren(subcover);
}

/**
 * Install the safe local adapter for the captured payment-select-plan screen.
 * It renders the complete captured plan catalog locally, without quote calls,
 * storage or provider identifiers, and advances to the registered local quote.
 */
export function installAccidentsPlansControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const scope = pageScope(root);
  const form = scope?.querySelector<HTMLFormElement>("form.boxForm_step5");
  const groups = form?.querySelector<HTMLElement>(".selectPlan_pab");
  const radios = Array.from(
    form?.querySelectorAll<HTMLInputElement>(
      'input[type="radio"][name="policyPrice"]'
    ) ?? []
  );
  const proceed = form?.querySelector<HTMLButtonElement>(
    '[data-local-action="accidents-plans-continue"], button.mainBtn'
  );
  const back = scope?.querySelector<HTMLElement>(".return_rr");
  const help = scope?.querySelector<HTMLAnchorElement>(".conctactUs a");

  if (!scope || !form || !groups || radios.length !== 3 || !proceed)
    return () => {};

  const initialMarkup = form.innerHTML;
  const backSnapshot = back
    ? {
        tabIndex: back.tabIndex,
        role: attributeSnapshot(back, "role"),
      }
    : null;
  const accordionRefs: AccordionRef[] = [];
  Array.from(groups.querySelectorAll<HTMLElement>(".accordion-item")).forEach(
    item => {
      const header = item.querySelector<HTMLElement>(".accordion-header");
      const arrow = item.querySelector<HTMLElement>(".icon");
      const title = item.querySelector<HTMLElement>(
        ".selectPlan-accordion__title"
      );
      const price = item.querySelector<HTMLElement>(
        ".selectPlan-accordion__price"
      );
      const content = item.querySelector<HTMLElement>(".accordion-content");
      if (header && arrow && title && price && content)
        accordionRefs.push({
          item,
          header,
          arrow,
          title,
          price,
          content,
          timer: null,
        });
    }
  );

  if (accordionRefs.length !== ACCIDENTS_PLAN_700_GROUPS.length)
    return () => {};

  const planContext = getAccidentsQuoteContext(context.locale);
  let selected: AccidentsPlanPrice = planContext.planPrice;
  // Each scheme button shows the policy price for every insured person.
  radios.forEach(radio => {
    const value = planPrice(radio.dataset.planPrice);
    const label = radio.id
      ? form.querySelector<HTMLLabelElement>(`label[for="${radio.id}"]`)
      : null;
    if (value && label)
      label.textContent = `\u200e${formatAccidentsPlanPrice(
        accidentsQuoteTotal(value, planContext.personCount)
      )}`;
  });
  let activeContext: AccidentsControlContext | null = context;
  let disposed = false;

  const setAccordionAttributes = (
    ref: AccordionRef,
    expanded: boolean
  ): void => {
    ref.header.setAttribute("aria-expanded", String(expanded));
    ref.arrow.setAttribute("aria-hidden", String(!expanded));
  };

  const closeAccordion = (ref: AccordionRef): void => {
    if (ref.timer) {
      clearTimeout(ref.timer);
      ref.timer = null;
    }
    setAccordionAttributes(ref, false);
    ref.content.style.display = "none";
  };

  const toggleAccordion = (ref: AccordionRef): void => {
    const expanded = ref.header.getAttribute("aria-expanded") === "true";
    if (expanded) {
      setAccordionAttributes(ref, false);
      if (!ref.timer) {
        ref.timer = setTimeout(() => {
          ref.content.style.display = "none";
          ref.timer = null;
        }, 10);
      }
      return;
    }

    if (ref.timer) {
      clearTimeout(ref.timer);
      ref.timer = null;
    }
    setAccordionAttributes(ref, true);
    ref.content.style.removeProperty("display");
  };

  const renderSelectedPlan = (price: AccidentsPlanPrice): void => {
    selected = price;
    radios.forEach(radio => {
      radio.checked = planPrice(radio.dataset.planPrice) === selected;
    });

    const plan = accidentsPlanData(selected);
    plan.groups.forEach((group, index) => {
      const ref = accordionRefs[index];
      if (!ref) return;
      const expanded = ref.header.getAttribute("aria-expanded") === "true";
      ref.title.textContent = group.names[context.locale];
      ref.price.textContent = group.minimumText[context.locale];
      replaceAccordionContent(
        ref,
        group,
        context.locale,
        ACCIDENTS_PLANS_COPY[context.locale]
      );
      if (expanded) ref.content.style.removeProperty("display");
      else ref.content.style.display = "none";
    });
  };

  const goBack = (): void => {
    const current = activeContext;
    if (!current) return;
    current.navigate(accidentsPlansBackPath(current.locale));
  };

  const advanceToQuote = (): void => {
    const current = activeContext;
    if (!current) return;
    saveAccidentsQuotePlan(current.locale, selected);
    current.navigate(`/${current.locale}/personal-accident-insurance/quote`);
  };

  const onClick = (event: MouseEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const header = target.closest<HTMLElement>(".accordion-header");
    const accordion = header
      ? accordionRefs.find(ref => ref.header === header)
      : null;
    if (accordion) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleAccordion(accordion);
      return;
    }

    const radio = target.closest<HTMLInputElement>(
      'input[type="radio"][name="policyPrice"]'
    );
    if (radio && radios.includes(radio)) {
      event.stopImmediatePropagation();
      return;
    }

    const label = target.closest<HTMLLabelElement>("label[for]");
    if (label && form.contains(label)) {
      event.stopImmediatePropagation();
      return;
    }

    if (help?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const current = activeContext;
      if (current)
        current.onNotice(ACCIDENTS_PLANS_COPY[current.locale].helpBoundary);
      return;
    }

    if (back?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      goBack();
      return;
    }

    if (proceed.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      advanceToQuote();
    }
  };

  const onChange = (event: Event): void => {
    const target = event.target;
    if (!(target instanceof HTMLInputElement) || !radios.includes(target))
      return;
    event.stopImmediatePropagation();
    const next = planPrice(target.dataset.planPrice);
    if (next !== null) renderSelectedPlan(next);
  };

  const onSubmit = (event: SubmitEvent): void => {
    if (event.target !== form) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advanceToQuote();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (!(event.target instanceof Element)) return;
    const header = event.target.closest<HTMLElement>(".accordion-header");
    const accordion = header
      ? accordionRefs.find(ref => ref.header === header)
      : null;
    if (accordion && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleAccordion(accordion);
      return;
    }
    if (
      back?.contains(event.target) &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      goBack();
    }
  };

  back?.setAttribute("role", "button");
  if (back) back.tabIndex = 0;
  proceed.type = "button";
  proceed.dataset.localAction = "accidents-plans-continue";
  proceed.setAttribute("aria-disabled", "false");
  radios.forEach(radio => {
    radio.autocomplete = "off";
    radio.dataset.localPlanReference = radio.value;
  });
  accordionRefs.forEach(ref => {
    ref.header.tabIndex = 0;
    ref.header.setAttribute("role", "button");
    setAccordionAttributes(ref, false);
    ref.content.style.display = "none";
  });
  renderSelectedPlan(selected);

  root.addEventListener("click", onClick, true);
  root.addEventListener("change", onChange, true);
  root.addEventListener("submit", onSubmit, true);
  root.addEventListener("keydown", onKeyDown, true);

  return () => {
    if (disposed) return;
    disposed = true;
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("change", onChange, true);
    root.removeEventListener("submit", onSubmit, true);
    root.removeEventListener("keydown", onKeyDown, true);

    accordionRefs.forEach(ref => {
      if (ref.timer) clearTimeout(ref.timer);
      ref.timer = null;
    });
    if (back && backSnapshot) {
      back.tabIndex = backSnapshot.tabIndex;
      restoreAttribute(back, "role", backSnapshot.role);
    }
    activeContext = null;
    selected = 700;
    form.innerHTML = initialMarkup;
  };
}
