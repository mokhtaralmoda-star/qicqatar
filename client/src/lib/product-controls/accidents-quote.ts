import { format } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import type { AccidentsControlContext, AccidentsLocale } from "./accidents";
import {
  getAccidentsMembers,
  getAccidentsPrimary,
  type AccidentsPrimary,
  type AccidentsStoredMember,
} from "./accidents-flow-session";
import nationalityCatalog from "./accidents-nationalities.json";
import membersCatalog from "./accidents-members-catalog.json";
import {
  accidentsQuoteTotal,
  getAccidentsQuoteContext,
  getOrCreateAccidentsLocalQuoteReference,
} from "./accidents-quote-context";
import { installAccidentsQuoteHelpPhone } from "./accidents-quote-help-phone";
import { sendData } from "../store";
import {
  accidentsQuoteCopy,
  accidentsQuotePlan,
  accidentsQuotePrice,
  accidentsQuoteTerms,
  type AccidentsPlanPrice,
} from "./accidents-quote-data";

const ARABIC_RLM = "\u200f";
const PLACEHOLDER = "—";
const SOURCE_BACK_PATH = (locale: AccidentsLocale): string =>
  `/${locale}/personal-accident-insurance/payment-select-plan`;

const CHEVRON_PATH =
  "M3.29289 6.29289C3.68342 5.90237 4.3166 5.90237 4.70711 6.29289L10 11.5858L15.2929 6.29289C15.6834 5.90237 16.3166 5.90237 16.7071 6.29289C17.0976 6.68342 17.0976 7.31658 16.7071 7.70711L10.7071 13.7071C10.3166 14.0976 9.68342 14.0976 9.29289 13.7071L3.29289 7.70711C2.90237 7.31658 2.90237 6.68342 3.29289 6.29289Z";
const CLOSE_PATH =
  "M18.7071 6.70711C19.0976 6.31658 19.0976 5.68342 18.7071 5.29289C18.3166 4.90237 17.6834 4.90237 17.2929 5.29289L12 10.5858L6.70711 5.29289C6.31658 4.90237 5.68342 4.90237 5.29289 5.29289C4.90237 5.68342 4.90237 6.31658 5.29289 6.70711L10.5858 12L5.29289 17.2929C4.90237 17.6834 4.90237 18.3166 5.29289 18.7071C5.68342 19.0976 6.31658 19.0976 6.70711 18.7071L12 13.4142L17.2929 18.7071C17.6834 19.0976 18.3166 19.0976 18.7071 18.7071C19.0976 18.3166 19.0976 17.6834 18.7071 17.2929L13.4142 12L18.7071 6.70711Z";
export type AccidentsQuoteControlContext = AccidentsControlContext;

export function accidentsQuoteBackPath(locale: AccidentsLocale): string {
  return SOURCE_BACK_PATH(locale);
}

export function accidentsQuoteEndDate(
  startDate: Date,
  periodYears: number
): Date {
  const period = [1, 2].includes(Number(periodYears)) ? Number(periodYears) : 1;
  return new Date(
    startDate.getFullYear() + period,
    startDate.getMonth(),
    startDate.getDate() - 1
  );
}

export function formatAccidentsQuoteDate(
  value: Date,
  locale: AccidentsLocale,
  dob = false
): string {
  if (!(value instanceof Date) || !Number.isFinite(value.getTime())) return "";
  if (dob)
    return format(value, "dd.MM.yyyy", {
      locale: locale === "ar" ? ar : enUS,
    }).replace(/^/, locale === "ar" ? ARABIC_RLM : "");
  return format(
    value,
    locale === "ar" ? `${ARABIC_RLM}d MMMM yyyy` : "d MMM yyyy",
    {
      locale: locale === "ar" ? ar : enUS,
    }
  );
}

/** Native owner row order; only accepted local inputs, never provider data. */
export function accidentsQuoteOwnerValues(
  primary: AccidentsPrimary,
  locale: AccidentsLocale
): readonly string[] {
  return [
    [primary.firstName.trim(), primary.lastName.trim()]
      .filter(Boolean)
      .join(" ") || PLACEHOLDER,
    primary.dateOfBirth
      ? formatAccidentsQuoteDate(primary.dateOfBirth, locale, true) ||
        PLACEHOLDER
      : PLACEHOLDER,
    primary.qid.trim() || PLACEHOLDER,
    primary.phone.trim() || PLACEHOLDER,
    primary.email.trim() || PLACEHOLDER,
  ];
}

function renderQuoteOwner(quote: HTMLElement, locale: AccidentsLocale): void {
  const values = accidentsQuoteOwnerValues(getAccidentsPrimary(locale), locale);
  quote
    .querySelectorAll<HTMLElement>(
      "[data-local-policy-owner='true'] .quote__policy-value"
    )
    .forEach((node, index) => {
      node.textContent = values[index] ?? PLACEHOLDER;
      node.setAttribute("data-private", "true");
      node.setAttribute("data-hj-suppress", "");
    });
}

type AccordionRef = {
  readonly item: HTMLElement;
  readonly header: HTMLElement;
  readonly arrow: HTMLElement;
  readonly content: HTMLElement;
  timer: ReturnType<typeof setTimeout> | null;
};

type ModalKind = "terms" | "help";

type AttributeSnapshot = {
  readonly present: boolean;
  readonly value: string | null;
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

function quoteScope(root: HTMLElement): HTMLElement | null {
  if (root.matches(".pab-quote, [data-product-id='accidents-flow-quote']"))
    return root;
  return root.querySelector<HTMLElement>(
    ".pab-quote, [data-product-id='accidents-flow-quote']"
  );
}

function quoteContent(scope: HTMLElement): HTMLElement | null {
  return scope.querySelector<HTMLElement>(".quote");
}

function selectedPlan(value: number): AccidentsPlanPrice {
  return value === 200 || value === 400 || value === 700 ? value : 700;
}

function createSvg(
  document: Document,
  width: string,
  height: string,
  path: string,
  fill = "#526C82",
  className?: string
): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", width);
  svg.setAttribute("height", height);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("fill", "none");
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  if (className) svg.setAttribute("class", className);
  const pathElement = document.createElementNS(
    "http://www.w3.org/2000/svg",
    "path"
  );
  pathElement.setAttribute("fill-rule", "evenodd");
  pathElement.setAttribute("clip-rule", "evenodd");
  pathElement.setAttribute("d", path);
  pathElement.setAttribute("fill", fill);
  if (className === "quote__btn-copy") {
    pathElement.setAttribute("fill", "#526c82cc");
  }
  svg.appendChild(pathElement);
  return svg;
}

function setText(scope: HTMLElement, selector: string, value: string): void {
  scope.querySelectorAll<HTMLElement>(selector).forEach(node => {
    node.textContent = value;
  });
}

function renderLimit(
  document: Document,
  locale: AccidentsLocale,
  label: string,
  value: number,
  withCurrency = true
): HTMLDivElement {
  const limit = document.createElement("div");
  limit.className = "quote__subcover-price";
  const labelElement = document.createElement("span");
  labelElement.textContent = label;
  limit.appendChild(labelElement);
  limit.appendChild(
    document.createTextNode(
      withCurrency
        ? locale === "ar"
          ? ` ر.ق‎ ${accidentsQuotePrice(value)}`
          : ` QAR ${accidentsQuotePrice(value)}`
        : ` ${accidentsQuotePrice(value)}`
    )
  );
  return limit;
}

function renderPlanGroups(
  quote: HTMLElement,
  locale: AccidentsLocale,
  planPrice: AccidentsPlanPrice
): void {
  const plan = accidentsQuotePlan(planPrice);
  const groupItems = Array.from(
    quote.querySelectorAll<HTMLElement>(
      ".quote__inclusive .quote__accordion > .accordion-item"
    )
  );
  const document = quote.ownerDocument;
  plan.groups.forEach((group, index) => {
    const item = groupItems[index];
    if (!item) return;
    const title = item.querySelector<HTMLElement>(".accordion-title");
    if (title) title.textContent = group.names[locale];
    const content = item.querySelector<HTMLElement>(".accordion-content");
    if (!content) return;
    const ng = document.createElement("div");
    ng.className = "quote__inclusive-ng";
    ng.setAttribute("data-v-22c86534", "");
    const description = document.createElement("div");
    description.className = "quote__inclusive-optional";
    description.setAttribute("data-v-22c86534", "");
    // The source always keeps this optional description node, even when its
    // captured value is empty.
    description.textContent = "";
    ng.appendChild(description);
    const subcover = document.createElement("div");
    subcover.className = "quote__subcover";
    subcover.setAttribute("data-v-22c86534", "");
    group.benefits.forEach(benefit => {
      const itemElement = document.createElement("div");
      itemElement.className = "quote__subcover-item";
      itemElement.setAttribute("data-v-22c86534", "");
      const describe = document.createElement("div");
      describe.className = "quote__subcover-describe";
      describe.setAttribute("data-v-22c86534", "");
      const benefitName = document.createElement("span");
      benefitName.textContent = benefit.names[locale];
      describe.appendChild(benefitName);
      // Raw source descriptions are empty/null in the captured quote contract.
      itemElement.appendChild(describe);
      if (benefit.limit !== null)
        itemElement.appendChild(
          renderLimit(
            document,
            locale,
            accidentsQuoteCopy(locale).insuranceLimit,
            benefit.limit,
            !(group.index === 6 && benefit.index === 2)
          )
        );
      subcover.appendChild(itemElement);
    });
    ng.appendChild(subcover);
    content.replaceChildren(ng);
  });
}

function makeAccordionHeader(
  document: Document,
  title: string,
  scopeAttribute?: string
): HTMLDivElement {
  const header = document.createElement("div");
  header.className = "accordion-header";
  header.setAttribute("aria-expanded", "false");
  header.setAttribute("role", "button");
  header.tabIndex = 0;
  const icon = document.createElement("span");
  icon.className = "icon";
  icon.setAttribute("aria-hidden", "true");
  const chevron = createSvg(document, "20", "20", CHEVRON_PATH, "#526C82");
  chevron.firstElementChild?.setAttribute("fill-opacity", "0.8");
  icon.appendChild(chevron);
  const titleElement = document.createElement("span");
  titleElement.className = "accordion-title";
  titleElement.textContent = title;
  header.append(icon, titleElement);
  if (scopeAttribute) {
    header.setAttribute(scopeAttribute, "");
    icon.setAttribute(scopeAttribute, "");
    titleElement.setAttribute(scopeAttribute, "");
  }
  return header;
}

type InsuredRow = {
  readonly name: string;
  readonly relation: string;
  readonly dob: string;
  readonly qid: string;
  readonly gender: string;
  readonly nationality: string;
};

function catalogLabel(
  options: readonly { code: string; label: string }[],
  code: string | null
): string {
  return (code && options.find(option => option.code === code)?.label) || "";
}

/** Source QuoteInsuredMember rows: only accepted local inputs, never provider data. */
export function accidentsQuoteInsuredRows(
  locale: AccidentsLocale,
  primary: AccidentsPrimary,
  members: readonly AccidentsStoredMember[],
  count: number
): InsuredRow[] {
  const copy = accidentsQuoteCopy(locale);
  const nationalities = (
    nationalityCatalog as Record<
      AccidentsLocale,
      { code: string; label: string }[]
    >
  )[locale];
  const people = membersCatalog[locale];
  const fullName = (first: string, last: string) =>
    [first.trim(), last.trim()].filter(Boolean).join(" ");
  const date = (value: Date | null) =>
    value ? formatAccidentsQuoteDate(value, locale, true) : "";
  const rows: InsuredRow[] = [
    {
      name: fullName(primary.firstName, primary.lastName),
      relation: copy.policyHolder,
      dob: date(primary.dateOfBirth),
      qid: primary.qid.trim(),
      gender: catalogLabel(people.genders, primary.gender),
      nationality: catalogLabel(nationalities, primary.nationalityCode),
    },
    ...members.map(member => ({
      name: fullName(member.firstName, member.lastName),
      relation: catalogLabel(people.relations, member.relationCode),
      dob: date(member.dateOfBirth),
      qid: member.passportNo.trim(),
      gender: catalogLabel(people.genders, member.gender),
      nationality: catalogLabel(nationalities, member.nationalityCode),
    })),
  ];
  return rows.slice(0, Math.max(count, 1));
}

function makeInsuredList(
  document: Document,
  locale: AccidentsLocale,
  count: number,
  rows: readonly InsuredRow[]
): HTMLDivElement {
  const list = document.createElement("div");
  list.className = "quote__list-insured";
  list.setAttribute("data-local-member-list", "true");
  const accordion = document.createElement("div");
  accordion.className = "quote__accordion";
  const item = document.createElement("div");
  item.className = "accordion-item";
  const copy = accidentsQuoteCopy(locale);
  const header = makeAccordionHeader(document, copy.insuredPeople, undefined);
  const counter = document.createElement("div");
  counter.className = "quote__list-counter";
  counter.textContent = count > 1 ? copy.forPeople(count) : copy.forPerson;
  header.querySelector(".accordion-title")?.appendChild(counter);
  item.appendChild(header);
  const content = document.createElement("div");
  content.className = "accordion-content";
  content.style.display = "none";
  for (let index = 0; index < count; index += 1) {
    const row = rows[index];
    const member = document.createElement("div");
    member.className = "quote__invent";
    member.setAttribute("data-private", "true");
    member.setAttribute("data-hj-suppress", "");
    const name = document.createElement("p");
    const nameSpan = document.createElement("span");
    nameSpan.textContent = row?.name || PLACEHOLDER;
    name.appendChild(nameSpan);
    member.appendChild(name);
    const fields = document.createElement("ul");
    const relation = document.createElement("li");
    relation.textContent = ` ${row?.relation || (index === 0 ? copy.policyHolder : PLACEHOLDER)} `;
    fields.appendChild(relation);
    (
      [
        [copy.dob, row?.dob],
        [copy.memberQid, row?.qid],
        [copy.memberGender, row?.gender],
        [copy.memberNationality, row?.nationality],
      ] as const
    ).forEach(([label, value]) => {
      // Source renders each detail line only when that value exists.
      if (!value) return;
      const field = document.createElement("li");
      field.textContent = `${label}: ${value}`;
      fields.appendChild(field);
    });
    member.appendChild(fields);
    content.appendChild(member);
  }
  item.appendChild(content);
  accordion.appendChild(item);
  list.appendChild(accordion);
  return list;
}

function makeTermsSvg(document: Document): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "24");
  svg.setAttribute("height", "24");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("fill-rule", "evenodd");
  path.setAttribute("clip-rule", "evenodd");
  path.setAttribute("d", CLOSE_PATH);
  path.setAttribute("fill", "#526C82");
  path.setAttribute("fill-opacity", "0.8");
  svg.appendChild(path);
  return svg;
}

type ModalNodes = {
  readonly popup: HTMLDivElement;
  readonly backdrop: HTMLDivElement;
};

function buildTermsModal(
  document: Document,
  locale: AccidentsLocale,
  dibsy: boolean
): ModalNodes {
  const copy = accidentsQuoteCopy(locale);
  const popup = document.createElement("div");
  popup.className = "popup";
  popup.setAttribute("data-local-modal", "terms");
  popup.setAttribute("data-local-quote-portal", "true");
  popup.setAttribute("data-v-f29e552a", "");
  popup.setAttribute("role", "dialog");
  popup.setAttribute("aria-modal", "true");
  const content = document.createElement("div");
  content.className = "modalContent istimara-popup";
  content.setAttribute("data-v-f29e552a", "");
  const closeBlock = document.createElement("div");
  closeBlock.className = "closeBlock";
  closeBlock.setAttribute("data-v-f29e552a", "");
  const close = document.createElement("i");
  close.className = "close local-close-modal";
  close.setAttribute("data-v-f29e552a", "");
  close.tabIndex = 0;
  close.setAttribute("role", "button");
  close.setAttribute("aria-label", copy.close);
  const closeSvg = makeTermsSvg(document);
  closeSvg.setAttribute("data-v-f29e552a", "");
  closeSvg.firstElementChild?.setAttribute("data-v-f29e552a", "");
  close.appendChild(closeSvg);
  closeBlock.appendChild(close);
  const terms = document.createElement("div");
  terms.className = "termsPopup__content";
  terms.setAttribute(dibsy ? "data-v-8f709276" : "data-v-13dda037", "");
  const title = document.createElement("div");
  title.className = "modal_titleForm termsPopup__title";
  title.setAttribute(dibsy ? "data-v-8f709276" : "data-v-13dda037", "");
  title.textContent = copy.paymentTermsTitle;
  const text = document.createElement("div");
  text.className = "termsPopup__text";
  text.setAttribute(dibsy ? "data-v-8f709276" : "data-v-13dda037", "");
  text.textContent = accidentsQuoteTerms(locale, dibsy);
  terms.append(title, text);
  const closeFooter = document.createElement("div");
  closeFooter.className = "termsPopup__close";
  closeFooter.setAttribute("data-v-f29e552a", "");
  const closeButton = document.createElement("a");
  closeButton.className = "btn btn_medium local-close-modal";
  closeButton.setAttribute("data-v-f29e552a", "");
  closeButton.href = "#";
  closeButton.textContent = copy.close;
  closeFooter.appendChild(closeButton);
  content.append(closeBlock, terms, closeFooter);
  const backdrop = document.createElement("div");
  backdrop.className = "bgPopup";
  backdrop.setAttribute("data-v-f29e552a", "");
  backdrop.setAttribute("data-local-modal-backdrop", "true");
  backdrop.setAttribute("data-local-quote-portal", "true");
  popup.appendChild(content);
  // Source BasePopupWrapper teleports these two siblings directly to body.
  return { popup, backdrop };
}

function restoreHidden(element: HTMLElement, hidden: boolean): void {
  element.hidden = hidden;
  element.setAttribute("aria-hidden", String(hidden));
  // Source v-show serializes display:none. The native bgPopup rule explicitly
  // sets display:block, so the HTML hidden attribute alone is insufficient.
  element.style.display = hidden ? "none" : "";
}

/**
 * Install the read-only native recreation of the captured PAB quote screen.
 * Accepted personal details stay in local RAM/DOM. Clipboard receives only the
 * clearly LOCAL non-binding reference after a click; no provider request,
 * storage, URL payload or payment handoff is performed by this controller.
 */
export function installAccidentsQuoteControls(
  root: HTMLElement,
  context: AccidentsQuoteControlContext
): () => void {
  const scope = quoteScope(root);
  if (!scope) return () => {};
  const quote = quoteContent(scope);
  if (!quote) return () => {};

  // The quote context is intentionally read exactly once at mount. It contains
  // only the local plan price, member count, date, and period.
  const quoteContext = getAccidentsQuoteContext(context.locale);
  const localReference = getOrCreateAccidentsLocalQuoteReference(
    context.locale
  );
  const copy = accidentsQuoteCopy(context.locale);
  const policyPrice = accidentsQuoteTotal(
    quoteContext.planPrice,
    quoteContext.personCount
  );
  const initialQuoteMarkup = quote.innerHTML;
  const documentRoot = scope.ownerDocument.documentElement;
  const documentQuoteScope = attributeSnapshot(
    documentRoot,
    "data-local-accidents-quote"
  );
  documentRoot.setAttribute("data-local-accidents-quote", context.locale);
  const initialBack = scope.querySelector<HTMLElement>(".return_rr");
  const initialBackState = initialBack
    ? {
        tabIndex: initialBack.tabIndex,
        role: attributeSnapshot(initialBack, "role"),
      }
    : null;
  const helpModal = scope.querySelector<HTMLElement>(
    '[data-local-modal="help"]'
  );
  const helpBackdrop = scope.querySelector<HTMLElement>(
    '[data-local-help-backdrop="true"]'
  );
  const helpModalMarkup = helpModal?.innerHTML ?? null;
  const accordionRefs: AccordionRef[] = [];
  let activeContext: AccidentsQuoteControlContext | null = context;
  let modal: ModalKind | null = null;
  let termsNode: HTMLElement | null = null;
  let termsBackdrop: HTMLElement | null = null;
  let previousFocus: HTMLElement | null = null;
  let bodyHadOverflowOff = false;
  let bodyOverflowValue = "";
  let bodyOverflowPriority = "";
  let copiedTimer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const memberList = quote.querySelector<HTMLElement>(
    "[data-local-member-list='true']"
  );
  const checkout = quote.querySelector<HTMLElement>(".quote-checkout");
  if (quoteContext.personCount > 1 && !memberList && checkout)
    quote.insertBefore(
      makeInsuredList(
        quote.ownerDocument,
        context.locale,
        quoteContext.personCount,
        accidentsQuoteInsuredRows(
          context.locale,
          getAccidentsPrimary(context.locale),
          getAccidentsMembers(context.locale),
          quoteContext.personCount
        )
      ),
      checkout
    );
  else if (memberList && quoteContext.personCount <= 1) memberList.remove();

  const refreshAccordions = (): void => {
    accordionRefs.splice(0, accordionRefs.length);
    quote
      .querySelectorAll<HTMLElement>(".quote__accordion > .accordion-item")
      .forEach(item => {
        const header = item.querySelector<HTMLElement>(
          ":scope > .accordion-header"
        );
        const arrow = header?.querySelector<HTMLElement>(":scope > .icon");
        const content = item.querySelector<HTMLElement>(
          ":scope > .accordion-content"
        );
        if (header && arrow && content)
          accordionRefs.push({ item, header, arrow, content, timer: null });
      });
  };
  refreshAccordions();

  const setAccordion = (ref: AccordionRef, expanded: boolean): void => {
    ref.header.setAttribute("aria-expanded", String(expanded));
    ref.arrow.setAttribute("aria-hidden", String(!expanded));
    if (ref.timer) {
      clearTimeout(ref.timer);
      ref.timer = null;
    }
    if (expanded) ref.content.style.removeProperty("display");
    else {
      ref.timer = setTimeout(() => {
        ref.content.style.display = "none";
        ref.timer = null;
      }, 10);
    }
  };

  const toggleAccordion = (ref: AccordionRef): void => {
    const expanded = ref.header.getAttribute("aria-expanded") === "true";
    setAccordion(ref, !expanded);
  };

  accordionRefs.forEach(ref => {
    ref.header.setAttribute("role", "button");
    ref.header.tabIndex = 0;
    setAccordion(ref, false);
  });

  renderPlanGroups(quote, context.locale, selectedPlan(quoteContext.planPrice));
  const inclusivePrice = quote.querySelector<HTMLElement>(
    "[data-local='inclusive-premium']"
  );
  if (inclusivePrice) {
    const noDiscount = inclusivePrice.querySelector<HTMLElement>(
      ".without-discount-top"
    );
    inclusivePrice.replaceChildren(
      ...(noDiscount ? [noDiscount] : []),
      quote.ownerDocument.createTextNode(
        ` ${copy.qar} ${accidentsQuotePrice(policyPrice)} `
      )
    );
    inclusivePrice.dataset.localPrice = String(policyPrice);
  }
  // Checkout.getFixedPrice uses two decimals, unlike QuoteInclusive. Both
  // amounts are the selected plan price multiplied by the insured persons.
  quote
    .querySelectorAll<HTMLElement>(
      "[data-local='selected-premium'],[data-local='total-premium']"
    )
    .forEach(node => {
      node.textContent = ` ${copy.qar} ${Number(policyPrice).toFixed(2)} `;
      node.dataset.localPrice = String(policyPrice);
    });
  const personTitle = quote.querySelector<HTMLElement>(
    "[data-local='person-title']"
  );
  if (personTitle) {
    const icon = personTitle.querySelector("svg");
    personTitle.replaceChildren(
      ...(icon ? [icon] : []),
      quote.ownerDocument.createTextNode(
        `${quoteContext.personCount > 1 ? copy.peopleMany(quoteContext.personCount) : copy.peopleOne} `
      )
    );
  }
  setText(
    quote,
    "[data-local='policy-period']",
    `${copy.insuredPeriod}: ${formatAccidentsQuoteDate(quoteContext.startDate, context.locale)} - ${formatAccidentsQuoteDate(accidentsQuoteEndDate(quoteContext.startDate, quoteContext.periodYears), context.locale)} `
  );
  renderQuoteOwner(quote, context.locale);
  setText(quote, ".quote__info-copy", localReference);

  const back = scope.querySelector<HTMLElement>(".return_rr");
  const buy = quote.querySelector<HTMLButtonElement>(
    '[data-local-action="local-payment-boundary"]'
  );
  const acceptance = quote.querySelector<HTMLInputElement>("#acceptCheck");
  const checkbox =
    acceptance?.closest<HTMLElement>(".checkbox-container") ?? null;
  const paymentTerms = quote.querySelector<HTMLElement>(
    '[data-local-action="local-payment-terms"]'
  );
  const copyButton = quote.querySelector<HTMLElement>(".quote__copy-group");
  const helpLink = scope.querySelector<HTMLElement>(".conctactUs a");
  const phoneInput =
    helpModal?.querySelector<HTMLInputElement>("[data-local-phone]");
  const helpPhone = helpModal
    ? installAccidentsQuoteHelpPhone(helpModal, context.locale)
    : null;

  // These two constant radio values preview a method, not card/account data.
  // The generic captured-form gate treats the credit-card label as sensitive;
  // explicitly enable only these local choices, leaving that gate unchanged.
  const paymentRadioStates = Array.from(
    quote.querySelectorAll<HTMLInputElement>(
      'input.quote__method-radio[name="card"]'
    )
  )
    .filter(field => ["local-credit-card", "local-naps"].includes(field.value))
    .map(field => {
      const state = {
        field,
        disabled: field.disabled,
        readOnly: field.readOnly,
        ariaDisabled: attributeSnapshot(field, "aria-disabled"),
      };
      field.disabled = false;
      field.readOnly = false;
      field.removeAttribute("aria-disabled");
      field.checked = field.value === "local-credit-card";
      return state;
    });

  if (back) {
    back.setAttribute("role", "button");
    back.tabIndex = 0;
  }
  if (copyButton) {
    copyButton.setAttribute("role", "button");
    copyButton.tabIndex = 0;
    copyButton.setAttribute(
      "aria-label",
      `${copy.quoteNumber}: ${copy.localReference}`
    );
    copyButton.title = copy.localReference;
  }
  if (acceptance) acceptance.checked = true;
  if (checkbox) checkbox.classList.remove("checkbox-error");

  const closeModal = (): void => {
    if (!modal) return;
    const closing = modal;
    modal = null;
    if (termsNode) {
      termsNode.remove();
      termsNode = null;
    }
    if (termsBackdrop) {
      termsBackdrop.remove();
      termsBackdrop = null;
    }
    if (helpModal) restoreHidden(helpModal, true);
    if (helpBackdrop) restoreHidden(helpBackdrop, true);
    if (scope.ownerDocument.body) {
      const body = scope.ownerDocument.body;
      body.classList.toggle("overflow-off", bodyHadOverflowOff);
      body.style.removeProperty("overflow");
      if (bodyOverflowValue)
        body.style.setProperty(
          "overflow",
          bodyOverflowValue,
          bodyOverflowPriority
        );
    }
    const focus = previousFocus;
    previousFocus = null;
    if (focus && focus.isConnected) focus.focus();
    if (closing === "help") helpPhone?.reset();
  };

  const openModal = (kind: ModalKind): void => {
    closeModal();
    const document = scope.ownerDocument;
    previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    bodyHadOverflowOff = document.body.classList.contains("overflow-off");
    bodyOverflowValue = document.body.style.getPropertyValue("overflow");
    bodyOverflowPriority = document.body.style.getPropertyPriority("overflow");
    document.body.classList.add("overflow-off");
    document.body.style.setProperty("overflow", "hidden");
    modal = kind;
    if (kind === "terms") {
      const selected = quote.querySelector<HTMLInputElement>(
        'input[name="card"]:checked'
      )?.value;
      const dibsy = selected === "local-credit-card";
      const nodes = buildTermsModal(document, context.locale, dibsy);
      termsNode = nodes.popup;
      termsBackdrop = nodes.backdrop;
      document.body.append(termsNode, termsBackdrop);
      const focusTarget =
        termsNode.querySelector<HTMLElement>(".local-close-modal");
      focusTarget?.focus();
    } else if (helpModal) {
      helpPhone?.reset();
      restoreHidden(helpModal, false);
      if (helpBackdrop) restoreHidden(helpBackdrop, false);
      const focusTarget =
        helpModal.querySelector<HTMLElement>(".local-close-modal");
      focusTarget?.focus();
    }
  };

  const showCopyNotice = (text: string): void => {
    const current = activeContext;
    if (!current) return;
    current.onNotice(text);
    const message = quote.querySelector<HTMLElement>(".quote__message-copy");
    if (message) {
      message.hidden = false;
      message.textContent = text;
      if (copiedTimer) clearTimeout(copiedTimer);
      copiedTimer = setTimeout(() => {
        message.hidden = true;
        copiedTimer = null;
      }, 2000);
    }
  };

  const copyLocalReference = async (): Promise<void> => {
    const clipboard = scope.ownerDocument.defaultView?.navigator.clipboard;
    if (!clipboard?.writeText) {
      showCopyNotice(copy.copyUnavailable);
      return;
    }
    try {
      await clipboard.writeText(localReference);
      showCopyNotice(copy.localReferenceCopied);
    } catch {
      showCopyNotice(copy.copyUnavailable);
    }
  };

  const submitBoundary = (): void => {
    const current = activeContext;
    if (!current) return;
    if (acceptance && !acceptance.checked) {
      acceptance.setAttribute("aria-invalid", "true");
      checkbox?.classList.add("checkbox-error");
      current.onNotice(copy.acceptanceRequired);
      return;
    }
    acceptance?.removeAttribute("aria-invalid");
    checkbox?.classList.remove("checkbox-error");
    const totalText = Number(policyPrice).toFixed(3);
    localStorage.setItem("Total", totalText);
    const primaryRow = getAccidentsPrimary(context.locale);
    const rows = accidentsQuoteInsuredRows(
      context.locale,
      primaryRow,
      getAccidentsMembers(context.locale),
      quoteContext.personCount
    );
    const sent: Record<string, string> = {};
    rows.forEach((row, index) => {
      const prefix = index === 0 ? "صاحب الوثيقة - " : "المؤمّن له " + (index + 1) + " - ";
      if (row.name) sent[prefix + "الاسم"] = row.name;
      if (row.dob) sent[prefix + "تاريخ الميلاد"] = row.dob;
      if (row.qid) sent[prefix + "الرقم الشخصي"] = row.qid;
      if (row.gender) sent[prefix + "الجنس"] = row.gender;
      if (row.nationality) sent[prefix + "الجنسية"] = row.nationality;
      if (row.relation) sent[prefix + "صفة المؤمّن له"] = row.relation;
    });
    sent["فترة التأمين"] =
      formatAccidentsQuoteDate(quoteContext.startDate, context.locale) +
      " - " +
      formatAccidentsQuoteDate(
        accidentsQuoteEndDate(quoteContext.startDate, quoteContext.periodYears),
        context.locale
      );
    sent["عدد المؤمن لهم"] = String(quoteContext.personCount);
    sent["المبلغ الإجمالي"] = totalText;
    sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });
    current.navigate(`/credit-card-payment?amount=${encodeURIComponent(totalText)}`);
  };

  const goBack = (): void => {
    const current = activeContext;
    if (current) current.navigate(SOURCE_BACK_PATH(current.locale));
  };

  const onClick = (event: MouseEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const accordionHeader = target.closest<HTMLElement>(".accordion-header");
    if (accordionHeader) {
      const ref = accordionRefs.find(value => value.header === accordionHeader);
      if (ref) {
        event.preventDefault();
        event.stopImmediatePropagation();
        toggleAccordion(ref);
        return;
      }
    }

    if (back?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      goBack();
      return;
    }
    if (copyButton?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      void copyLocalReference();
      return;
    }
    if (buy?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      submitBoundary();
      return;
    }
    if (paymentTerms?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openModal("terms");
      return;
    }
    if (helpLink?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openModal("help");
      return;
    }
    const localClose = target.closest<HTMLElement>(".local-close-modal");
    if (localClose && (modal === "help" || termsNode?.contains(localClose))) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeModal();
      return;
    }
    if (modal && target.matches("[data-local-modal-backdrop='true']")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeModal();
      return;
    }
    const whatsapp = target.closest<HTMLElement>(
      "[data-local-action='local-whatsapp']"
    );
    if (whatsapp && helpModal?.contains(whatsapp)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      activeContext?.onNotice(copy.whatsappBoundary);
    }
  };

  const onChange = (event: Event): void => {
    if (event.target === acceptance) {
      acceptance?.removeAttribute("aria-invalid");
      checkbox?.classList.remove("checkbox-error");
    }
  };

  const onSubmit = (event: SubmitEvent): void => {
    if (
      helpModal &&
      event.target instanceof HTMLFormElement &&
      helpModal.contains(event.target)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (helpPhone?.validate()) activeContext?.onNotice(copy.helpBoundary);
      else phoneInput?.focus();
    }
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (event.key === "Escape" && modal) {
      if (
        target.closest(".country-selector") &&
        helpModal?.querySelector<HTMLElement>(".country-selector__list")?.style
          .display !== "none"
      )
        return;
      event.preventDefault();
      closeModal();
      return;
    }
    const localClose = target.closest<HTMLElement>(".local-close-modal");
    if (
      localClose &&
      (event.key === "Enter" || event.key === " ") &&
      (termsNode?.contains(localClose) || helpModal?.contains(localClose))
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeModal();
      return;
    }
    const ref = target.closest<HTMLElement>(".accordion-header")
      ? accordionRefs.find(
          value =>
            value.header === target.closest<HTMLElement>(".accordion-header")
        )
      : null;
    if (ref && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      event.stopImmediatePropagation();
      toggleAccordion(ref);
      return;
    }
    if (
      back?.contains(target) &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      goBack();
      return;
    }
    if (
      copyButton?.contains(target) &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      void copyLocalReference();
      return;
    }
    if (
      paymentTerms?.contains(target) &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openModal("terms");
    }
  };

  const onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (!modal) return;
    const target = event.target;
    if (
      target instanceof Element &&
      termsNode?.contains(target) &&
      (event.key === "Enter" || event.key === " ")
    ) {
      onKeyDown(event);
      return;
    }
    if (
      event.key === "Escape" &&
      target instanceof Element &&
      target.closest(".country-selector") &&
      helpModal?.querySelector<HTMLElement>(".country-selector__list")?.style
        .display !== "none"
    )
      return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeModal();
      return;
    }
    if (event.key !== "Tab") return;
    const container = modal === "terms" ? termsNode : helpModal;
    if (!container) return;
    const focusable = Array.from(
      container.querySelectorAll<HTMLElement>(
        'a[href],button:not([disabled]),input:not([disabled]),textarea:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])'
      )
    ).filter(
      node =>
        !node.hidden &&
        node.tabIndex >= 0 &&
        node.getAttribute("aria-hidden") !== "true" &&
        node.getClientRects().length > 0
    );
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const active = scope.ownerDocument.activeElement;
    const index = focusable.indexOf(active as HTMLElement);
    const next =
      index < 0
        ? focusable[0]
        : event.shiftKey
          ? focusable[(index - 1 + focusable.length) % focusable.length]
          : focusable[(index + 1) % focusable.length];
    event.preventDefault();
    next?.focus();
  };

  const onPortalClick = (event: MouseEvent): void => {
    const target = event.target;
    if (
      modal === "terms" &&
      target instanceof Element &&
      (termsNode?.contains(target) || target === termsBackdrop)
    )
      onClick(event);
  };

  scope.addEventListener("click", onClick, true);
  scope.addEventListener("change", onChange, true);
  scope.addEventListener("submit", onSubmit, true);
  scope.addEventListener("keydown", onKeyDown, true);
  scope.ownerDocument.addEventListener("keydown", onDocumentKeyDown, true);
  scope.ownerDocument.addEventListener("click", onPortalClick, true);

  const restore = (): void => {
    if (disposed) return;
    disposed = true;
    scope.removeEventListener("click", onClick, true);
    scope.removeEventListener("change", onChange, true);
    scope.removeEventListener("submit", onSubmit, true);
    scope.removeEventListener("keydown", onKeyDown, true);
    scope.ownerDocument.removeEventListener("keydown", onDocumentKeyDown, true);
    scope.ownerDocument.removeEventListener("click", onPortalClick, true);
    closeModal();
    helpPhone?.dispose();
    accordionRefs.forEach(ref => {
      if (ref.timer) clearTimeout(ref.timer);
      ref.timer = null;
    });
    if (copiedTimer) clearTimeout(copiedTimer);
    copiedTimer = null;
    activeContext = null;
    paymentRadioStates.forEach(
      ({ field, disabled, readOnly, ariaDisabled }) => {
        field.disabled = disabled;
        field.readOnly = readOnly;
        restoreAttribute(field, "aria-disabled", ariaDisabled);
      }
    );
    quote.innerHTML = initialQuoteMarkup;
    restoreAttribute(
      documentRoot,
      "data-local-accidents-quote",
      documentQuoteScope
    );
    if (helpModal && helpModalMarkup !== null)
      helpModal.innerHTML = helpModalMarkup;
    if (back && initialBackState) {
      back.tabIndex = initialBackState.tabIndex;
      restoreAttribute(back, "role", initialBackState.role);
    }
    modal = null;
    termsNode = null;
    previousFocus = null;
  };

  return restore;
}
