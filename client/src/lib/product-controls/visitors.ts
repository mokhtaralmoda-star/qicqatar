import {
  formatProductPhone,
  isCompleteProductPhone,
} from "../source-phone-rules";
import { qatarPhoneDigits } from "../local-phone";
import { installVisitorPhoneFocus } from "../visitor-phone-focus";
import { getVisitorHolderPhonePrefix } from "../visitor-holder-phone";
import { installVisitorPhoneCountries } from "../visitor-phone-countries";
import { installVisitorNormalLanding } from "../visitor-normal-landing";
import { installVisitorHolderControls } from "../visitor-holder-controls";
import { installVisitorHolderSupport } from "../visitor-holder-support";
import { installVisitorQuoteControls } from "../visitor-quote-controls";
import { installVisitorCoverageControls as installNativeVisitorCoverageControls } from "../visitor-coverage-controls";

export type VisitorLocale = "ar" | "en";

export interface VisitorControlContext {
  locale: VisitorLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export type VisitorPhoneValidation = "empty" | "incomplete" | "valid";

/**
 * Only non-private visitor flow keys observed in the compiled source are
 * allowed to cross a local route boundary. Phone, names, emails, documents,
 * OTPs, and payment values are deliberately excluded.
 */
export const visitorFlowQueryKeys = [
  "visitDate",
  "entryValue",
  "nationality",
] as const;

const visitorFlowQueryKeySet = new Set<string>(visitorFlowQueryKeys);
const installedRoots = new WeakMap<HTMLElement, () => void>();
const installedCoverageRoots = new WeakMap<HTMLElement, () => void>();

export type VisitorCoverageModal = "health" | "belongings";

export interface VisitorCoverageItem {
  title: string;
  payout: string | null;
  description: string;
  bullets?: readonly string[];
}

export interface VisitorCoverageSection {
  title: string;
  payoutLabel: string | null;
  items: readonly VisitorCoverageItem[];
}

export interface VisitorCoverageModalCopy {
  title: string;
  subtitle: string;
  sections: readonly VisitorCoverageSection[];
  footerLinks: readonly { label: string; href: string }[];
}

/**
 * Public, source-captured modal copy in the original DOM order. These are
 * informational states only; they contain no quote, customer, or policy state.
 */
export const visitorCoverageModalData: Record<
  VisitorLocale,
  Record<VisitorCoverageModal, VisitorCoverageModalCopy>
> = {
  ar: {
    health: {
      title: "التأمين الصحي",
      subtitle: "تغطية إلزامية تصل إلى 150,000 ر.ق",
      sections: [
        {
          title: "تفاصيل التغطية",
          payoutLabel: "حد التعويضات",
          items: [
            {
              title: "المساعدة الطبية الطارئة",
              payout: "35,000 ر.ق",
              description:
                "تغطية تكلفة النقل بسيارة الإسعاف في حالات الطوارئ داخل قطر والإخلاء الطبي إلى بلد الإقامة إذا كانت حالتك الصحية تتطلب ذلك",
            },
            {
              title: "كوفيد-19",
              payout: "50,000 ر.ق",
              description:
                "تغطية تكلفة العلاج بما في ذلك نفقات الإقامة في المستشفى، وما يصل إلى 10 أيام من الحجر الصحي واختبار واحد للكشف عن العدوى والأدوية",
            },
            {
              title: "الإعادة إلى الوطن",
              payout: "10,000 ر.ق",
              description:
                "تغطية الإخلاء في حالات الطوارئ إلى بلد الإقامة إذا كانت حالتك الصحية تتطلب ذلك",
            },
            {
              title: "التفاقم المفاجئ للأمراض المزمنة",
              payout: null,
              description:
                "يغطي فقط التفاقم المفاجئ للأمراض المزمنة التي تتطلب رعاية طبية طارئة. يرجى العلم أنه لا يغطي أي حالات مرضية موجودة مسبقاً. هذه التغطية مشمولة ضمن الحد الإجمالي للتأمين",
            },
            {
              title: "لا توجد فترة انتظار",
              payout: null,
              description: "ستحصل على تغطية كاملة في لحظة شراء التأمين",
            },
          ],
        },
        {
          title: "ما لا يتم تغطيته",
          payoutLabel: null,
          items: [
            {
              title: "الحالات المرضية المسبقة",
              payout: null,
              description:
                "لا يغطي التأمين النفقات التي تتعلق مباشرة بأي مرض مسبق يعاني منه الشخص المؤمن قبل تاريخ شراء التأمين، باستثناء التفاقم المفاجئ للأمراض المزمنة",
            },
            {
              title: "تغطيات كوفيد-19 الإضافية",
              payout: null,
              description: "",
              bullets: [
                "مستلزمات الوقاية بما في ذلك الكمامات والقفازات والمطهرات",
                "اختبارات تفاعل البوليميراز المتسلسل (PCR) أو اختبارات المستضد السريع للأفراد الذين لا تظهر عليهم أعراض أو المخالطين المقربين أو لأغراض السفر",
                "كشوفات العيادات الخارجية بخلاف تلك المحددة في جدول مزايا التأمين",
                "تكلفة الحجر الصحي للأشخاص المخالطين",
                "الحجر الصحي الإلزامي عند الوصول بسبب حالة التطعيم أو سياسات بلد المغادرة",
              ],
            },
          ],
        },
      ],
      footerLinks: [
        { label: "نص الوثيقة", href: "/pdf/visitors/policy-wording.pdf" },
        { label: "قائمة المزايا", href: "/pdf/visitors/visitors-tob.pdf" },
      ],
    },
    belongings: {
      title: "الممتلكات والرحلات",
      subtitle: "تغطية اختيارية للحماية الشاملة",
      sections: [
        {
          title: "الممتلكات",
          payoutLabel: "حد التعويضات",
          items: [
            {
              title: "فقدان الأمتعة أو تلفها",
              payout: "10,000 ر.ق",
              description:
                "سرقة الأمتعة أو تلفها أثناء السفر نتيجة لجريمة أو حريق أو حادث",
            },
            {
              title: "تأخر وصول الأمتعة",
              payout: "1,000 ر.ق",
              description:
                "أموال لتغطية الاحتياجات الأساسية أثناء انتظار وصول الأمتعة المتأخرة",
            },
            {
              title: "فقدان جواز السفر",
              payout: "1,500 ر.ق",
              description:
                "تغطية تكاليف الاستبدال والنفقات المتعلقة بالسفر والفنادق في حال فقدان أو سرقة جواز السفر",
            },
            {
              title: "فقدان الأجهزة الإلكترونية والنقود",
              payout: "1,000 ر.ق",
              description:
                "فقدان أو تلف الأجهزة الإلكترونية الشخصية، بالإضافة إلى فقدان أو سرقة النقود",
            },
          ],
        },
        {
          title: "الرحلات",
          payoutLabel: "حد التعويضات",
          items: [
            {
              title: "إلغاء الرحلات",
              payout: "1,500 ر.ق",
              description:
                "تغطية تكاليف الرحلة غير القابلة للاسترداد عند الإلغاء نتيجة المرض أو الوفاة أو فقدان الوظيفة أو الحمل، وما إلى ذلك.",
            },
            {
              title: "تأخير الرحلات",
              payout: "1,500 ر.ق",
              description:
                "تغطية الإقامة والوجبات إذا تأخرت رحلتك لأكثر من ساعتين بسبب ظروف غير متوقعة",
            },
            {
              title: "العودة غير المخطط لها",
              payout: "5,000 ر.ق",
              description:
                "تغطية تكاليف العودة إلى الوطن مبكراً بسبب حالة طارئة مثل المرض الخطير أو وفاة أحد الأقارب أو تضرر الممتلكات.",
            },
          ],
        },
        {
          title: "تغطية صحية إضافية",
          payoutLabel: "حد التعويضات",
          items: [
            {
              title: "البحث والإنقاذ",
              payout: "15,000 ر.ق",
              description: "تغطية نفقات البحث والإنقاذ بعد وقوع الحادث",
            },
            {
              title: "الأدوات الطبية",
              payout: "1,000 ر.ق لكل مطالبة",
              description: "على سبيل المثال، العكازات أو الكراسي المتحركة",
            },
            {
              title: "تكاليف المكالمات",
              payout: "100 ر.ق",
              description: "تكاليف المكالمات المتعلقة بالمساعدة الطبية",
            },
          ],
        },
      ],
      footerLinks: [
        { label: "نص الوثيقة", href: "/pdf/visitors/policy-wording.pdf" },
      ],
    },
  },
  en: {
    health: {
      title: "Health",
      subtitle: "Mandatory coverage up to QAR 150,000",
      sections: [
        {
          title: "What’s covered",
          payoutLabel: "Payout limit",
          items: [
            {
              title: "Emergency medical assistance",
              payout: "QAR 35,000",
              description:
                "Covers emergency ambulance transport within Qatar and medical evacuation to a country where you live, if your health condition requires it",
            },
            {
              title: "COVID-19",
              payout: "QAR 50,000",
              description:
                "Cost of your treatment, including hospitalization, up to 10 days of quarantine, 1 rapid antigen test, and medications",
            },
            {
              title: "Body repatriation",
              payout: "QAR 10,000",
              description:
                "Covers emergency evacuation to your home country if your health condition requires it",
            },
            {
              title: "Sudden worsening of chronic disease",
              payout: null,
              description:
                "Covers only sudden worsening of chronic illnesses that require emergency medical care. Please note that it doesn’t cover any other pre-existing conditions. Included in the total limit",
            },
            {
              title: "No waiting period",
              payout: null,
              description: "You get full coverage the moment you buy insurance",
            },
          ],
        },
        {
          title: "What isn’t covered",
          payoutLabel: null,
          items: [
            {
              title: "Pre-existing conditions",
              payout: null,
              description:
                "Your plan won’t cover costs that directly relate to any illness you had in your medical history before you bought an insurance policy. Except sudden worsening of chronic illnesses",
            },
            {
              title: "COVID-19 additional services",
              payout: null,
              description: "",
              bullets: [
                "Prophylactics, including masks, gloves, sanitiser",
                "PCR or rapid antigen tests for asymptomatic individuals, close contacts, or travel purposes",
                "Outpatient diagnostics other than those defined in the Schedule of benefits",
                "Quarantine costs for close contacts",
                "Compulsory quarantine on arrival due to vaccination status or country of departure",
              ],
            },
          ],
        },
      ],
      footerLinks: [
        { label: "Policy wordings", href: "/pdf/visitors/policy-wording.pdf" },
        { label: "Table of benefits", href: "/pdf/visitors/visitors-tob.pdf" },
      ],
    },
    belongings: {
      title: "Belongings and trip",
      subtitle: "Optional coverage for full protection",
      sections: [
        {
          title: "Belongings",
          payoutLabel: "Payout limit",
          items: [
            {
              title: "Baggage loss or damage",
              payout: "QAR 10,000",
              description:
                "Theft or damage to baggage during travel, due to crime, fire, or accidents",
            },
            {
              title: "Delayed baggage",
              payout: "QAR 1,000",
              description:
                "Funds for essential items needed while waiting for delayed baggage",
            },
            {
              title: "Passport loss",
              payout: "QAR 1,500",
              description:
                "Replacement costs and related travel and hotel expenses if passport is lost or stolen",
            },
            {
              title: "Electronics and cash loss",
              payout: "QAR 1,000",
              description:
                "Loss or damage to personal electronic devices, as well as the loss or theft of cash",
            },
          ],
        },
        {
          title: "Trip",
          payoutLabel: "Payout limit",
          items: [
            {
              title: "Trip cancellation",
              payout: "QAR 1,500",
              description:
                "Non-refundable trip costs if cancelled due to illness, death, job loss, pregnancy, etc.",
            },
            {
              title: "Trip delay",
              payout: "QAR 1,500",
              description:
                "Meals and accommodation if your trip is delayed by more than 2 hours due to uncontrollable circumstances",
            },
            {
              title: "Unscheduled return",
              payout: "QAR 5,000",
              description:
                "Extra costs to return home early due to emergency, such as serious illness, death of a relative, or property damage.",
            },
          ],
        },
        {
          title: "Extra health cover",
          payoutLabel: "Payout limit",
          items: [
            {
              title: "Search and rescue",
              payout: "QAR 15,000",
              description:
                "Expenses for search or rescue operations after an accident",
            },
            {
              title: "Medical aids",
              payout: "QAR 1,000 per claim",
              description: "For example, crutches or wheelchairs",
            },
            {
              title: "Telephone expenses",
              payout: "QAR 100",
              description: "Costs for calls related to medical assistance",
            },
          ],
        },
      ],
      footerLinks: [
        { label: "Policy wordings", href: "/pdf/visitors/policy-wording.pdf" },
      ],
    },
  },
};

function mainFor(root: HTMLElement): HTMLElement | null {
  return root.matches('main[data-product-id="visitors"]')
    ? root
    : root.querySelector<HTMLElement>('main[data-product-id="visitors"]');
}

function sourcePhone(root: HTMLElement): HTMLInputElement | null {
  return root.querySelector<HTMLInputElement>(
    '.offer-visitors-prefill input[data-local-field="phone"], .offer-visitors-prefill input[type="tel"], .offer-visitors-prefill input'
  );
}

export function validateVisitorPhone(value: string): VisitorPhoneValidation {
  if (!qatarPhoneDigits(value)) return "empty";
  return isCompleteProductPhone("visitors", value) ? "valid" : "incomplete";
}

/** Return the source-observed Arabic empty-field copy only. */
export function visitorPhoneError(
  locale: VisitorLocale,
  validation: VisitorPhoneValidation
): string | null {
  if (validation !== "empty") return null;
  return locale === "ar" ? "أدخل رقم جوالك" : null;
}

function ensureError(
  form: HTMLElement,
  field: HTMLElement,
  locale: VisitorLocale,
  mobile: boolean
): HTMLParagraphElement {
  const selector = mobile
    ? ".offer-visitors-prefill__error--mobile"
    : ".offer-visitors-prefill__error:not(.offer-visitors-prefill__error--mobile)";
  const existing = form.querySelector<HTMLParagraphElement>(selector);
  if (existing) return existing;

  const error = document.createElement("p");
  error.className = mobile
    ? "offer-visitors-prefill__error offer-visitors-prefill__error--mobile"
    : "offer-visitors-prefill__error";
  error.dataset.localVisitorError = "";
  error.textContent = locale === "ar" ? "أدخل رقم جوالك" : "";
  if (mobile) {
    const button = field.querySelector<HTMLElement>(
      '[data-local-field="submit-preview"]'
    );
    if (button) field.insertBefore(error, button);
    else field.append(error);
  } else {
    const b2b = form.querySelector<HTMLElement>(
      ".offer-visitors-prefill__b2b-link"
    );
    if (b2b) form.insertBefore(error, b2b);
    else form.append(error);
  }
  return error;
}

function setValidationState(
  form: HTMLElement,
  field: HTMLElement,
  input: HTMLInputElement,
  locale: VisitorLocale,
  validation: VisitorPhoneValidation
): void {
  const isInvalid = validation !== "valid";
  field.classList.toggle("offer-visitors-prefill__field--error", isInvalid);
  input.setAttribute("aria-invalid", String(isInvalid));

  const existingMobile = form.querySelector<HTMLParagraphElement>(
    ".offer-visitors-prefill__error--mobile"
  );
  const existingDesktop = form.querySelector<HTMLParagraphElement>(
    ".offer-visitors-prefill__error:not(.offer-visitors-prefill__error--mobile)"
  );
  if (!isInvalid && !existingMobile && !existingDesktop) return;

  const mobileError = ensureError(form, field, locale, true);
  const desktopError = ensureError(form, field, locale, false);
  const copy = visitorPhoneError(locale, validation) ?? "";
  mobileError.textContent = copy;
  desktopError.textContent = copy;
  mobileError.hidden = !copy;
  desktopError.hidden = !copy;

  // Do not invent the unpublished English/incomplete source copy. The
  // semantic state remains exposed for assistive technology and tests.
  if (!copy) {
    mobileError.setAttribute("aria-hidden", "true");
    desktopError.setAttribute("aria-hidden", "true");
  } else {
    mobileError.removeAttribute("aria-hidden");
    desktopError.removeAttribute("aria-hidden");
  }
}

function localNotice(locale: VisitorLocale): string {
  return locale === "ar"
    ? "هذه معاينة محلية فقط؛ لم يتم إرسال رقم الهاتف أو طلب عرض سعر."
    : "Local preview only; the phone number and quote request were not sent.";
}

function visitorLocaleForMain(main: HTMLElement): VisitorLocale {
  return main.getAttribute("lang") === "en" ? "en" : "ar";
}

function coverageElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function buildVisitorCoverageModal(
  locale: VisitorLocale,
  kind: VisitorCoverageModal
): HTMLDivElement {
  const copy = visitorCoverageModalData[locale][kind];
  const modal = coverageElement(
    "div",
    `ds-modal ds-modal--side${locale === "ar" ? " ds-modal--rtl rtl" : ""}`
  );
  modal.dataset.test = "ModalQC";
  modal.dataset.localModal = kind;
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");

  const backdrop = coverageElement("div", "ds-modal__backdrop");
  backdrop.dataset.localModalClose = "true";
  const inner = coverageElement("div", "ds-modal__inner");
  const root = coverageElement("div", "ds-modal__root");
  const content = coverageElement("div", "ds-modal__content");
  const modalContent = coverageElement("div", "modal-content");
  const header = coverageElement("div", "modal-content__header");
  header.append(
    coverageElement("h3", "modal-content__title", copy.title),
    coverageElement("p", "modal-content__subtitle text-regular", copy.subtitle)
  );
  const wrapper = coverageElement("div", "modal-content__wrapper");

  for (const section of copy.sections) {
    const card = coverageElement("div", "info-card-popup");
    const cardHeader = coverageElement("div", "info-card-popup__header");
    const headerCell = coverageElement(
      "div",
      "ds-cell info-card-popup__header-cell"
    );
    const cellInner = coverageElement("div", "ds-cell__inner");
    const cellTitle = coverageElement("div", "ds-cell__title text-medium");
    cellTitle.append(
      coverageElement("h5", "info-card-popup__title", section.title)
    );
    if (section.payoutLabel)
      cellTitle.append(
        coverageElement(
          "div",
          "text-small-medium info-card-popup__payout",
          section.payoutLabel
        )
      );
    cellInner.append(cellTitle);
    headerCell.append(cellInner);
    cardHeader.append(headerCell);
    const cardContent = coverageElement("div", "info-card-popup__content");

    for (const item of section.items) {
      const itemCell = coverageElement(
        "div",
        "ds-cell ds-cell--border info-card-popup__item"
      );
      const itemInner = coverageElement("div", "ds-cell__inner");
      const itemTitle = coverageElement("div", "ds-cell__title text-medium");
      const itemWrapper = coverageElement(
        "div",
        "info-card-popup__item-wrapper"
      );
      itemWrapper.append(
        coverageElement(
          "p",
          "info-card-popup__item-title text-medium",
          item.title
        )
      );
      if (item.payout)
        itemWrapper.append(
          coverageElement(
            "div",
            "info-card-popup__content-value text-small-medium",
            item.payout
          )
        );
      if (item.description)
        itemWrapper.append(
          coverageElement("div", "info-card-popup__item-desc", item.description)
        );
      if (item.bullets?.length) {
        const list = coverageElement("ul", "info-card-popup__item-desc-list");
        for (const bullet of item.bullets)
          list.append(coverageElement("li", undefined, bullet));
        itemWrapper.append(list);
      }
      itemTitle.append(itemWrapper);
      itemInner.append(itemTitle);
      itemCell.append(itemInner);
      cardContent.append(itemCell);
    }
    card.append(cardHeader, cardContent);
    wrapper.append(card);
  }

  const footer = coverageElement("div", "modal-content__footer");
  for (const link of copy.footerLinks) {
    const anchor = coverageElement(
      "a",
      "ds-base-button ds-base-button--large ds-base-button--secondary text-medium modal-content__footer-button",
      link.label
    );
    anchor.href = link.href;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.dataset.test = "policy-wording-link";
    footer.append(anchor);
  }

  modalContent.append(header, wrapper, footer);
  content.append(modalContent);
  root.append(content);
  inner.append(root);
  const close = coverageElement("button", "ds-modal__close-btn", "");
  close.type = "button";
  close.dataset.test = "ModalQC-close";
  close.dataset.localModalClose = "true";
  close.setAttribute("aria-label", locale === "ar" ? "إغلاق" : "Close");
  inner.append(close);
  modal.append(backdrop, inner);
  return modal;
}

/** Bind only the captured public coverage-card modal states; no route or service call is made. */
export function installVisitorCoverageControls(
  root: HTMLElement,
  context: VisitorControlContext
): () => void {
  installedCoverageRoots.get(root)?.();
  const main = mainFor(root);
  if (!main) return () => {};
  void context;

  const triggers = Array.from(
    main.querySelectorAll<HTMLButtonElement>("button[data-local-modal-trigger]")
  );
  const existingCloseButtons = Array.from(
    main.querySelectorAll<HTMLElement>("[data-local-modal-close]")
  );
  if (!triggers.length && !existingCloseButtons.length) return () => {};

  let activeModal: HTMLDivElement | null = null;
  let activeClose: (() => void) | null = null;
  let cleaned = false;

  const closeModal = () => {
    activeClose?.();
    activeClose = null;
    activeModal?.remove();
    activeModal = null;
    main.removeAttribute("data-local-modal-open");
  };

  const openModal = (kind: VisitorCoverageModal) => {
    closeModal();
    const modal = buildVisitorCoverageModal(visitorLocaleForMain(main), kind);
    const closeButtons = Array.from(
      modal.querySelectorAll<HTMLElement>("[data-local-modal-close]")
    );
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeModal();
    };
    closeButtons.forEach(button =>
      button.addEventListener("click", closeModal)
    );
    document.addEventListener("keydown", onKeydown);
    activeClose = () => {
      closeButtons.forEach(button =>
        button.removeEventListener("click", closeModal)
      );
      document.removeEventListener("keydown", onKeydown);
    };
    activeModal = modal;
    main.append(modal);
    main.setAttribute("data-local-modal-open", kind);
    modal.querySelector<HTMLElement>('[data-test="ModalQC-close"]')?.focus();
  };

  const existingCloseHandlers = existingCloseButtons.map(button => {
    const onClick = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      button.closest<HTMLElement>(".ds-modal")?.setAttribute("hidden", "");
      main.setAttribute("data-local-modal-closed", "true");
    };
    button.addEventListener("click", onClick, true);
    return { button, onClick };
  });

  const handlers = triggers.map(trigger => {
    const onClick = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      const kind = trigger.dataset.localModalTrigger;
      if (kind === "health" || kind === "belongings") openModal(kind);
    };
    trigger.addEventListener("click", onClick, true);
    return { trigger, onClick };
  });

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    handlers.forEach(({ trigger, onClick }) =>
      trigger.removeEventListener("click", onClick, true)
    );
    existingCloseHandlers.forEach(({ button, onClick }) =>
      button.removeEventListener("click", onClick, true)
    );
    closeModal();
    installedCoverageRoots.delete(root);
  };
  installedCoverageRoots.set(root, cleanup);
  return cleanup;
}

/**
 * Preserve only source-observed, non-private visitor flow parameters.
 * `path` may be absolute or relative; the returned value is always relative.
 */
export function preserveVisitorQuery(
  path: string,
  search: string | URLSearchParams
): string {
  const target = new URL(path, "https://local.invalid");
  const source =
    typeof search === "string" ? new URLSearchParams(search) : search;
  for (const key of visitorFlowQueryKeys) {
    const value = source.get(key);
    if (value !== null && value !== "") target.searchParams.set(key, value);
  }
  const query = target.searchParams.toString();
  return `${target.pathname}${query ? `?${query}` : ""}${target.hash}`;
}

/**
 * Bind only the public visitor prefill gate already present in the source
 * template. The phone remains in module memory, and valid input stops at a
 * local notice rather than invoking the protected source branches.
 */
export function installVisitorControls(
  root: HTMLElement,
  context: VisitorControlContext
): () => void {
  installedRoots.get(root)?.();
  const main = mainFor(root);
  if (!main) return () => {};
  if (main.hasAttribute("data-local-visitor-quote")) {
    const quoteCleanup = installVisitorQuoteControls(main, context);
    const cleanup = () => {
      quoteCleanup();
      installedRoots.delete(root);
    };
    installedRoots.set(root, cleanup);
    return cleanup;
  }
  if (main.hasAttribute("data-local-visitor-holder-info")) {
    const holderCleanup = installVisitorHolderControls(main, context);
    const supportCleanup = installVisitorHolderSupport(
      main,
      context.locale,
      context.onNotice
    );
    const cleanup = () => {
      supportCleanup();
      holderCleanup();
      installedRoots.delete(root);
    };
    installedRoots.set(root, cleanup);
    return cleanup;
  }
  const coverageCleanup = installNativeVisitorCoverageControls(
    root,
    visitorLocaleForMain(main)
  );
  const normalCleanup = installVisitorNormalLanding(main, context);
  const sharedCleanup = () => {
    normalCleanup();
    coverageCleanup();
  };

  const form = main.querySelector<HTMLElement>(".offer-visitors-prefill__form");
  const field = main.querySelector<HTMLElement>(
    ".offer-visitors-prefill__field"
  );
  const input = sourcePhone(main);
  const submit = form?.querySelector<HTMLButtonElement>(
    '[data-local-field="submit-preview"], .offer-visitors-prefill__button'
  );
  if (!form || !field || !input || !submit) {
    const cleanup = () => {
      sharedCleanup();
      installedRoots.delete(root);
    };
    installedRoots.set(root, cleanup);
    return cleanup;
  }

  const attributeSnapshot = new Map<string, string | null>();
  for (const name of [
    "disabled",
    "readonly",
    "aria-disabled",
    "autocomplete",
    "placeholder",
    "type",
    "inputmode",
    "data-local-phone",
    "data-private",
    "data-hj-suppress",
  ])
    attributeSnapshot.set(name, input.getAttribute(name));
  const hadPlaceholderClass = input.classList.contains(
    "ds-base-input__field--only-placeholder"
  );
  const wrapper = input.closest(".ds-base-input__wrapper");
  const wrapperHadLoadingClass = wrapper?.classList.contains(
    "ds-base-input__wrapper--loading-overlay"
  );
  const initialValue = input.value;
  const initialFieldError = field.classList.contains(
    "offer-visitors-prefill__field--error"
  );
  const initialAriaInvalid = input.getAttribute("aria-invalid");
  const initialAction = submit.dataset.localAction;
  const initialPrivate = submit.getAttribute("data-private");
  let cleaned = false;
  const placeholderMask = input.parentElement?.querySelector<HTMLElement>(
    ".ds-base-input__input-placeholder"
  );
  const maskLetters = Array.from(
    placeholderMask?.querySelectorAll<HTMLElement>(
      ".ds-base-input__input-placeholder-letter"
    ) ?? []
  );
  const initialHiddenLetters = maskLetters.map(letter =>
    letter.classList.contains("ds-base-input__input-placeholder-letter--hidden")
  );
  const originallyFocused = form.classList.contains(
    "offer-visitors-prefill__form--focused"
  );

  input.disabled = false;
  input.readOnly = false;
  input.removeAttribute("aria-disabled");
  input.type = "tel";
  input.inputMode = "numeric";
  input.autocomplete = "off";
  input.placeholder = placeholderMask
    ? " "
    : context.locale === "en"
      ? "+974 0000 0000"
      : "0000 0000";
  input.dir = "ltr";
  input.setAttribute("data-local-phone", "true");
  input.setAttribute("data-private", "true");
  input.setAttribute("data-hj-suppress", "");
  if (!placeholderMask)
    input.classList.remove("ds-base-input__field--only-placeholder");
  input
    .closest(".ds-base-input__wrapper")
    ?.classList.remove("ds-base-input__wrapper--loading-overlay");
  submit.type = "button";
  submit.setAttribute("data-private", "true");

  const synchronizeMask = () => {
    if (!placeholderMask) return;
    const nationalDigits = input.value.replace(/\D/g, "");
    const countryCode = countryPicker.selected().callingCode.replace(/\D/g, "");
    input.classList.toggle(
      "ds-base-input__field--only-placeholder",
      !nationalDigits || nationalDigits === countryCode
    );
    const currentLetters = Array.from(
      placeholderMask.querySelectorAll<HTMLElement>(
        ".ds-base-input__input-placeholder-letter"
      )
    );
    currentLetters.forEach((letter, index) => {
      letter.classList.toggle(
        "ds-base-input__input-placeholder-letter--hidden",
        index < input.value.length
      );
    });
  };
  const onFocus = () => {
    form.classList.add("offer-visitors-prefill__form--focused");
  };
  const onBlur = () => {
    form.classList.remove("offer-visitors-prefill__form--focused");
  };

  const clearValidation = () => {
    if (cleaned) return;
    setValidationState(form, field, input, context.locale, "valid");
  };
  const countryPicker = installVisitorPhoneCountries(
    main,
    context.locale,
    input,
    () => {
      input.placeholder = placeholderMask ? " " : input.placeholder;
      synchronizeMask();
      clearValidation();
    }
  );
  const phoneFocusCleanup = installVisitorPhoneFocus(
    input,
    wrapper,
    () => getVisitorHolderPhonePrefix(countryPicker.selected().iso).length
  );
  if (placeholderMask) {
    input.placeholder = " ";
    synchronizeMask();
  }
  const onInput = () => {
    input.value = countryPicker.format(input.value);
    input.setCustomValidity("");
    synchronizeMask();
    clearValidation();
  };
  const onSubmit = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    if (countryPicker.selected().iso !== "qa") {
      clearValidation();
      context.onNotice(localNotice(context.locale));
      return;
    }
    const validation = validateVisitorPhone(input.value);
    if (validation !== "valid") {
      setValidationState(form, field, input, context.locale, validation);
      input.focus({ preventScroll: true });
      return;
    }
    setValidationState(form, field, input, context.locale, "valid");
    context.onNotice(localNotice(context.locale));
  };
  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== "Enter") return;
    onSubmit(event);
  };
  const corporateLink = main.querySelector<HTMLElement>(
    ".offer-visitors-prefill__b2b-link"
  );
  const onCorporate = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    context.onNotice(
      context.locale === "ar"
        ? "واجهة تأمين الشركات والمجموعات للزوار لم تُنقل بعد؛ لا نفتح منتجاً مختلفاً ولا نرسل بيانات."
        : "The visitors corporate/group insurance flow has not been copied yet; no unrelated product is opened and no data is submitted."
    );
  };

  // Capture before the generic product click router, which intentionally does
  // not know the visitor-specific `preview-only` action.
  submit.addEventListener("click", onSubmit, true);
  input.addEventListener("input", onInput, true);
  input.addEventListener("keydown", onKeydown, true);
  input.addEventListener("focus", onFocus);
  input.addEventListener("blur", onBlur);
  corporateLink?.addEventListener("click", onCorporate, true);

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    phoneFocusCleanup();
    countryPicker.cleanup();
    corporateLink?.removeEventListener("click", onCorporate, true);
    submit.removeEventListener("click", onSubmit, true);
    input.removeEventListener("input", onInput, true);
    input.removeEventListener("keydown", onKeydown, true);
    input.removeEventListener("focus", onFocus);
    input.removeEventListener("blur", onBlur);
    form.classList.toggle(
      "offer-visitors-prefill__form--focused",
      originallyFocused
    );
    maskLetters.forEach((letter, index) =>
      letter.classList.toggle(
        "ds-base-input__input-placeholder-letter--hidden",
        initialHiddenLetters[index]
      )
    );
    input.value = "";
    input.classList.toggle(
      "ds-base-input__field--only-placeholder",
      hadPlaceholderClass
    );
    wrapper?.classList.toggle(
      "ds-base-input__wrapper--loading-overlay",
      Boolean(wrapperHadLoadingClass)
    );
    for (const [name, value] of attributeSnapshot) {
      if (value === null) input.removeAttribute(name);
      else input.setAttribute(name, value);
    }
    input.setCustomValidity("");
    if (initialAriaInvalid === null) input.removeAttribute("aria-invalid");
    else input.setAttribute("aria-invalid", initialAriaInvalid);
    field.classList.toggle(
      "offer-visitors-prefill__field--error",
      initialFieldError
    );
    const generated = form.querySelectorAll<HTMLElement>(
      "[data-local-visitor-error]"
    );
    generated.forEach(node => node.remove());
    if (initialValue) input.value = initialValue;
    if (initialAction === undefined)
      submit.removeAttribute("data-local-action");
    else submit.dataset.localAction = initialAction;
    if (initialPrivate === null) submit.removeAttribute("data-private");
    else submit.setAttribute("data-private", initialPrivate);
    sharedCleanup();
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}
