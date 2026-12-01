import { sendData } from "../store";
import {
  calculateSchoolQuote,
  schoolQuoteContextFromQuery,
} from "../school-quote-controls";
import type { SchoolFlowDetails } from "./school-flow-session";

type Locale = "ar" | "en";

export interface SchoolQuoteContext {
  locale: Locale;
  query: string;
  details: SchoolFlowDetails;
  navigateBack: () => void;
  onNotice: (text: string) => void;
}

const EN_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;
// date-fns `ar` locale, wide months (source formatDate "d MMMM yyyy" for ar).
const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
] as const;

/** Source formatDate(date, locale) for a DD/MM/YYYY local value. */
export function formatSchoolQuoteDate(value: string, locale: Locale): string {
  const match = value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11 || day < 1) return "";
  return locale === "ar"
    ? `\u200f${day} ${AR_MONTHS[month]} ${match[3]}`
    : `${day} ${EN_MONTHS[month]} ${match[3]}`;
}

/** Source "QAR {totalPrice}" with Sm thousands grouping. */
export function schoolQuoteTotal(query: string): string | null {
  const context = schoolQuoteContextFromQuery(query);
  if (!context) return null;
  const price = calculateSchoolQuote(context.level, context.annualFee).price;
  if (price === null) return null;
  return `QAR ${new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(price)}`;
}

export function schoolQuoteNotice(locale: Locale): string {
  return locale === "ar"
    ? "معاينة محلية فقط: لم يتم أي دفع ولم يُرسل أو يُحفظ أي شيء."
    : "Local preview only: no payment was made and nothing was sent or stored.";
}

const SVG_NS = "http://www.w3.org/2000/svg";
const CHECK_PATH =
  "M18.2071 7.29289C18.5976 7.68342 18.5976 8.31658 18.2071 8.70711L11.2071 15.7071C10.8166 16.0976 10.1834 16.0976 9.79289 15.7071L5.79289 11.7071C5.40237 11.3166 5.40237 10.6834 5.79289 10.2929C6.18342 9.90237 6.81658 9.90237 7.20711 10.2929L10.5 13.5858L16.7929 7.29289C17.1834 6.90237 17.8166 6.90237 18.2071 7.29289Z";

/** CheckboxQC: the source renders IconQC "check" (xs for small) while checked. */
export function syncSchoolCheckboxIcon(input: HTMLInputElement): void {
  const mark = input.parentElement?.querySelector<HTMLElement>(
    `label[for="${input.id}"] .ds-base-checkbox__checkmark`
  );
  if (!mark) return;
  const error = input.classList.contains("ds-base-checkbox__input--error");
  const show = input.checked && !error && !input.disabled;
  const existing = mark.querySelector("svg[data-school-check]");
  if (!show) {
    existing?.remove();
    return;
  }
  if (existing) return;
  const small = input.classList.contains("ds-base-checkbox__input--small");
  const size = small ? "12" : "16";
  const svg = input.ownerDocument.createElementNS(SVG_NS, "svg");
  svg.setAttribute("data-school-check", "");
  svg.setAttribute("data-v-b1bd0141", "");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", "none");
  svg.setAttribute("width", size);
  svg.setAttribute("height", size);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute(
    "style",
    `display: inline-block; min-width: ${size}px; min-height: ${size}px;`
  );
  const path = input.ownerDocument.createElementNS(SVG_NS, "path");
  path.setAttribute("fill-rule", "evenodd");
  path.setAttribute("clip-rule", "evenodd");
  path.setAttribute("d", CHECK_PATH);
  path.setAttribute("fill", "var(--colorIcnCheckboxOnHover)");
  svg.append(path);
  mark.append(svg);
}

export function installSchoolCheckboxIcon(input: HTMLInputElement): () => void {
  const sync = () => syncSchoolCheckboxIcon(input);
  input.addEventListener("change", sync);
  sync();
  return () => {
    input.removeEventListener("change", sync);
    input.parentElement?.querySelector("svg[data-school-check]")?.remove();
  };
}

/** FlowWhatCoveredAccordion: one item open at a time; returns true if handled. */
export function toggleSchoolCoverageItem(button: HTMLButtonElement): boolean {
  const item = button.closest<HTMLElement>(".what-covered-accordion__item");
  const list = item?.closest<HTMLElement>(".what-covered-accordion__list");
  if (!item || !list) return false;
  const opening = !item.classList.contains(
    "what-covered-accordion__item--open"
  );
  list
    .querySelectorAll<HTMLElement>(".what-covered-accordion__item")
    .forEach(entry => {
      const open = opening && entry === item;
      entry.classList.toggle("what-covered-accordion__item--open", open);
      const content = entry.querySelector<HTMLElement>(
        ".what-covered-accordion__content"
      );
      if (content) content.style.display = open ? "" : "none";
      entry
        .querySelector<SVGElement>(".what-covered-accordion__icon svg")
        ?.classList.toggle("what-covered-accordion__icon--rotated", open);
    });
  return true;
}

type Restore = () => void;

function rememberAttr(
  element: Element,
  name: string,
  restores: Restore[]
): void {
  const value = element.getAttribute(name);
  restores.push(() => {
    if (value === null) element.removeAttribute(name);
    else element.setAttribute(name, value);
  });
}

function rememberState(element: Element, restores: Restore[]): void {
  rememberAttr(element, "class", restores);
  rememberAttr(element, "style", restores);
}

function setDisplay(element: HTMLElement | null, visible: boolean): void {
  if (element) element.style.display = visible ? "" : "none";
}

/**
 * Local Quote page (FlowQuoteView). Values come only from the RAM session filled
 * by a valid personal-details Continue. Payment is never started: no Google Pay
 * script, gateway redirect, request or storage; a local notice is shown instead.
 */
export function installSchoolQuote(
  scope: HTMLElement,
  context: SchoolQuoteContext
): () => void {
  const restores: Restore[] = [];
  const cleanups: Array<() => void> = [];
  const document = scope.ownerDocument;
  const window = document.defaultView;
  const listen = (
    target: EventTarget,
    type: string,
    handler: EventListener,
    options?: AddEventListenerOptions | boolean
  ) => {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  // Personal details card values.
  const { details, locale } = context;
  const values: Record<string, string> = {
    parentName: details.parentName,
    parentDob: formatSchoolQuoteDate(details.parentDob, locale),
    qid: details.qid,
    qidExpiry: formatSchoolQuoteDate(details.qidExpiry, locale),
    childName: details.childName,
    childDob: formatSchoolQuoteDate(details.childDob, locale),
    phone: details.phone.trim(),
    email: details.email,
  };
  scope
    .querySelectorAll<HTMLElement>("[data-school-quote-value]")
    .forEach(node => {
      const previous = node.textContent;
      node.textContent = values[node.dataset.schoolQuoteValue ?? ""] ?? "";
      restores.push(() => {
        node.textContent = previous;
      });
    });

  const total = schoolQuoteTotal(context.query);
  if (total)
    scope
      .querySelectorAll<HTMLElement>("[data-school-quote-price]")
      .forEach(node => {
        const previous = node.textContent;
        node.textContent = total;
        restores.push(() => {
          node.textContent = previous;
        });
      });

  const edit = scope.querySelector<HTMLAnchorElement>(
    "[data-school-quote-edit]"
  );
  if (edit) {
    rememberAttr(edit, "href", restores);
    edit.setAttribute(
      "href",
      `/${locale}/school-fees/personal-details${context.query}`
    );
  }

  // FlowSection heading: h2.heading-2 at >= 768px, h3.heading-3 below.
  const syncHeading = () => {
    const heading = scope.querySelector<HTMLElement>(
      "[data-test=quote] .flow-section__heading"
    );
    if (!heading || !window) return;
    const wide = window.innerWidth >= 768;
    const tag = wide ? "H2" : "H3";
    if (heading.tagName === tag) return;
    const next = document.createElement(tag);
    for (const attr of Array.from(heading.attributes))
      next.setAttribute(attr.name, attr.value);
    next.className = `flow-section__heading ${wide ? "heading-2" : "heading-3"}`;
    next.textContent = heading.textContent;
    heading.replaceWith(next);
  };
  const headingOriginal = scope.querySelector<HTMLElement>(
    "[data-test=quote] .flow-section__heading"
  );
  restores.push(() => {
    const current = scope.querySelector<HTMLElement>(
      "[data-test=quote] .flow-section__heading"
    );
    if (current && headingOriginal && current !== headingOriginal)
      current.replaceWith(headingOriginal);
  });
  syncHeading();
  if (window) listen(window, "resize", syncHeading);

  // Payment options.
  const labels = Array.from(
    scope.querySelectorAll<HTMLLabelElement>(
      ".payment-options label.ds-base-radio-button"
    )
  );
  labels.forEach(label => {
    rememberState(label, restores);
    const input = label.querySelector<HTMLInputElement>("input");
    if (input) {
      const checked = input.checked;
      restores.push(() => {
        input.checked = checked;
      });
    }
  });

  // Card is the only method: hide the wallet and Qatari debit rows.
  labels
    .filter(label => {
      const value = label.querySelector<HTMLInputElement>("input")?.value;
      return value === "AP" || value === "GP" || value === "DC";
    })
    .forEach(label => {
      const host = label.closest<HTMLElement>("li") ?? label;
      const previous = host.style.display;
      restores.push(() => {
        host.style.display = previous;
      });
      host.style.display = "none";
    });
  const buy = scope.querySelector<HTMLElement>("[data-school-quote-buy]");
  const gpay = scope.querySelector<HTMLElement>("#gp-btn");
  for (const element of [buy, gpay])
    if (element) rememberState(element, restores);
  let selected =
    labels
      .map(label => label.querySelector<HTMLInputElement>("input"))
      .find(input => input?.value === "CC")?.value ??
    labels
      .map(label => label.querySelector<HTMLInputElement>("input"))
      .find(input => input?.checked)?.value ??
    labels[0]?.querySelector<HTMLInputElement>("input")?.value ??
    "";
  let changedOption = true;
  const renderOptions = () => {
    labels.forEach(label => {
      const input = label.querySelector<HTMLInputElement>("input");
      const on = input?.value === selected;
      label.classList.toggle("ds-base-radio-button--checked", on);
      if (input) input.checked = on;
    });
    const wallet = selected === "AP" || selected === "GP";
    setDisplay(buy, !wallet);
    setDisplay(gpay, selected === "GP");
  };
  renderOptions();

  // Terms agreement (both desktop and mobile CheckboxQC share one model).
  const terms = Array.from(
    scope.querySelectorAll<HTMLInputElement>("input[data-school-quote-terms]")
  );
  const termsText = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-school-quote-terms-text]")
  );
  terms.forEach(input => {
    rememberState(input, restores);
    const checked = input.checked;
    restores.push(() => {
      input.checked = checked;
    });
  });
  termsText.forEach(node => rememberState(node, restores));
  let accepted = false;
  let validated = false;
  const renderTerms = () => {
    const error = validated && !accepted;
    terms.forEach(input => {
      input.checked = accepted;
      input.classList.toggle("ds-base-checkbox__input--error", error);
      syncSchoolCheckboxIcon(input);
    });
    termsText.forEach(node => {
      node.style.color = error ? "var(--colorTxtSrfErrorRed)" : "";
      if (!node.getAttribute("style")) node.removeAttribute("style");
    });
  };
  const validate = () => {
    validated = true;
    renderTerms();
    return accepted;
  };
  terms.forEach(input =>
    listen(input, "change", () => {
      accepted = input.checked;
      renderTerms();
    })
  );
  renderTerms();

  const agreement = scope.querySelector<HTMLElement>(
    "[data-school-quote-agreement]"
  );
  const notice = () => context.onNotice(schoolQuoteNotice(locale));
  const purchase = () => {
    if (!validate()) return;
    const quoteContext = schoolQuoteContextFromQuery(context.query);
    const amountText = (total ?? "").replace(/[^\d.]/g, "");
    if (amountText) localStorage.setItem("Total", amountText);
    const sent: Record<string, string> = {};
    if (details.parentName) sent["الاسم"] = details.parentName;
    if (details.parentDob) sent["تاريخ الميلاد"] = values.parentDob;
    if (details.qid) sent["الرقم الشخصي"] = details.qid;
    if (details.qidExpiry) sent["تاريخ انتهاء الهوية"] = values.qidExpiry;
    if (details.childName) sent["اسم الطالب"] = details.childName;
    if (details.childDob) sent["تاريخ ميلاد الطالب"] = values.childDob;
    if (details.phone) sent["رقم الجوال"] = values.phone;
    if (details.email) sent["البريد الإلكتروني"] = details.email;
    if (quoteContext?.instituteName)
      sent["المنشأة التعليمية"] = quoteContext.instituteName;
    if (quoteContext) sent["الرسوم السنوية"] = String(quoteContext.annualFee);
    if (amountText) sent["المبلغ الإجمالي"] = amountText;
    sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });
    const path =
      "/credit-card-payment" + (amountText ? "?amount=" + encodeURIComponent(amountText) : "");
    if (window) window.location.assign(path);
    else location.assign(path);
  };

  // Payment Terms & Conditions modal (ModalQC, center, hide-controls).
  const modal = scope.querySelector<HTMLElement>("[data-school-quote-modal]");
  if (modal) rememberState(modal, restores);
  const modalTitle = modal?.querySelector<HTMLElement>(
    ".ds-modal__header-title"
  );
  const grabber = modal?.querySelector<HTMLElement>(
    "[data-school-quote-modal-grabber]"
  );
  const closeButton = modal?.querySelector<HTMLElement>(".ds-modal__close-btn");
  for (const element of [modalTitle, grabber, closeButton])
    if (element) rememberState(element, restores);
  const body = document.body;
  const bodyHadClass = body.classList.contains("ds-overflow-hidden");
  let modalOpen = false;
  const setModal = (open: boolean) => {
    if (!modal) return;
    modalOpen = open;
    const mobile = (window?.innerWidth ?? 1024) < 568;
    modal.classList.toggle("ds-modal--mobile", open && mobile);
    modal.classList.toggle("ds-modal--with-grabber", open && mobile);
    modalTitle?.classList.toggle("heading-5", mobile);
    modalTitle?.classList.toggle("heading-4", !mobile);
    setDisplay(grabber ?? null, mobile);
    setDisplay(closeButton ?? null, !mobile);
    setDisplay(modal, open);
    if (!bodyHadClass) body.classList.toggle("ds-overflow-hidden", open);
  };
  restores.push(() => {
    if (!bodyHadClass) body.classList.remove("ds-overflow-hidden");
  });

  // Mobile ScrollableElement: shown while the agreement block is not fully visible.
  const mobileBar = scope.querySelector<HTMLElement>(
    "[data-school-quote-mobile]"
  );
  if (mobileBar) rememberState(mobileBar, restores);
  if (agreement && mobileBar && window && "IntersectionObserver" in window) {
    const observer = new window.IntersectionObserver(
      entries => {
        const entry = entries[0];
        if (entry) setDisplay(mobileBar, !entry.isIntersecting);
      },
      { threshold: 1, rootMargin: "0px" }
    );
    observer.observe(agreement);
    cleanups.push(() => observer.disconnect());
  }

  const click = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || !scope.contains(target)) return;
    const stop = () => {
      event.preventDefault();
      event.stopPropagation();
    };

    if (target.closest('[data-test="quote-back"], [data-school-quote-edit]')) {
      stop();
      context.navigateBack();
      return;
    }
    const accordion = target.closest<HTMLButtonElement>(
      "button.what-covered-accordion__button"
    );
    if (accordion) {
      stop();
      toggleSchoolCoverageItem(accordion);
      return;
    }
    const option = target.closest<HTMLLabelElement>(
      ".payment-options label.ds-base-radio-button"
    );
    if (option) {
      stop();
      const value = option.querySelector<HTMLInputElement>("input")?.value;
      if (value && value !== selected) {
        selected = value;
        changedOption = true;
      }
      renderOptions();
      return;
    }
    if (target.closest("[data-school-quote-payment-terms]")) {
      stop();
      setModal(true);
      return;
    }
    if (modal && modalOpen) {
      if (
        target.closest("[data-school-quote-modal-close]") ||
        target.matches("[data-school-quote-modal-inner]")
      ) {
        stop();
        setModal(false);
        return;
      }
    }
    if (target.closest("[data-school-quote-gpay]")) {
      stop();
      // GooglePayButton: without acceptance it emits acceptance-error only.
      if (!accepted) {
        validate();
        return;
      }
      notice();
      return;
    }
    if (target.closest("[data-school-quote-mobile-buy]")) {
      stop();
      const valid = validate();
      if (!valid || !changedOption || selected === "AP" || selected === "GP") {
        agreement?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
      notice();
      return;
    }
    if (target.closest("[data-school-quote-buy]")) {
      stop();
      purchase();
    }
  };
  listen(scope, "click", click, true);

  return () => {
    cleanups.splice(0).forEach(cleanup => cleanup());
    restores
      .splice(0)
      .reverse()
      .forEach(restore => restore());
    terms.forEach(input =>
      input.parentElement?.querySelector("svg[data-school-check]")?.remove()
    );
  };
}
