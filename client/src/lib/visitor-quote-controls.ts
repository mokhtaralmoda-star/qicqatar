import arHolder from "./original-flows/visitors/ar-holder-info.html?raw";
import enHolder from "./original-flows/visitors/en-holder-info.html?raw";
import arSupport from "./original-flows/visitors/ar-holder-support.html?raw";
import enSupport from "./original-flows/visitors/en-holder-support.html?raw";
import arPaymentTerms from "./original-flows/visitors/ar-payment-terms.html?raw";
import enPaymentTerms from "./original-flows/visitors/en-payment-terms.html?raw";
import copyData from "./visitor-quote-copy.json";
import { sendData } from "./store";
import relations from "./visitor-quote-relations.json";
import {
  installVisitorHolderControls,
  type VisitorHolderControlContext,
  type VisitorHolderCountry,
} from "./visitor-holder-controls";
import { installVisitorHolderSupport } from "./visitor-holder-support";
import {
  installVisitorQuoteSelect,
  type QuoteSelect,
} from "./visitor-quote-select";
import {
  copyLocalVisitor,
  getVisitorQuotePreview,
  setVisitorQuotePreview,
  wipeLocalVisitor,
  type LocalVisitorDetails,
  type VisitorQuotePreview,
} from "./visitor-quote-context";
import {
  calculateVisitorNormalEndDate,
  getVisitorNormalNationalities,
  parseVisitorNormalDate,
} from "./visitor-normal-form";
import {
  formatVisitorHolderDateDisplay,
  parseVisitorHolderDate,
} from "./visitor-holder-date";
import {
  getVisitorPhoneCountryISO,
  syncVisitorPhoneCountry,
} from "./visitor-phone-countries";
import {
  calculateVisitorMarketPrice,
  formatVisitorMarketAmount,
} from "./visitor-market-price";

const installed = new WeakMap<HTMLElement, () => void>();
const sourceCopy = copyData as Record<"ar" | "en", Record<string, unknown>>;
export function visitorQuoteCopy(locale: "ar" | "en", key: string): string {
  let value: unknown = sourceCopy[locale];
  for (const part of key.split("."))
    value =
      value && typeof value === "object"
        ? (value as Record<string, unknown>)[part]
        : undefined;
  return typeof value === "string" ? value : "";
}
export function formatLocalVisitorQuotePeriod(
  data: VisitorQuotePreview
): string {
  const start = parseVisitorNormalDate(data.trip?.startDateISO);
  if (
    !start ||
    !data.trip ||
    !Number.isInteger(data.trip.durationDays) ||
    data.trip.durationDays < 1
  )
    return "—";
  const end = calculateVisitorNormalEndDate(start, data.trip.durationDays);
  // QuoteWidget uses Visitor.f/Ao (EN d MMM yyyy, AR RLM+d MMMM yyyy),
  // not the long-month formatter used by the travel-date input.
  return `${formatVisitorHolderDateDisplay(start, data.locale)} - ${formatVisitorHolderDateDisplay(end, data.locale)}`;
}
function nativeButton(
  document: Document,
  label: string,
  action: string,
  variant = "outline"
): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `ds-base-button ds-base-button--${variant} ds-base-button--medium text-medium`;
  button.setAttribute("data-v-94fa2a1c", "");
  button.setAttribute("data-v-aef2441b", "");
  button.dataset.localQuoteAction = action;
  const content = document.createElement("span");
  content.className = "ds-base-button__content";
  content.setAttribute("data-v-94fa2a1c", "");
  const inner = document.createElement("span");
  inner.className = "ds-base-button__content-inner";
  inner.setAttribute("data-v-94fa2a1c", "");
  inner.textContent = label;
  content.append(inner);
  button.append(content);
  return button;
}

const PAYMENT_ICON_ON = "#1C1C1C";
const PAYMENT_ICON_OFF = "#C5C1DB";
const PAYMENT_NOTICE = {
  ar: "هذه المعاينة لا تنفذ أي دفع ولا ترسل أي بيانات.",
  en: "This preview does not take payments or send any data.",
} as const;

/** All source service/analytics/payment operations are deliberately absent. */
export function installVisitorQuoteControls(
  main: HTMLElement,
  context: VisitorHolderControlContext
): () => void {
  if (!main.hasAttribute("data-local-visitor-quote")) return () => {};
  installed.get(main)?.();
  const document = main.ownerDocument;
  const locale = context.locale;
  const data = getVisitorQuotePreview(locale) ?? {
    locale,
    trip: null,
    visitors: [],
  };
  const quoteMarkup = main.innerHTML; // Static template only, taken before names are hydrated.
  const quoteHeader = main.querySelector(".flow__header")?.outerHTML ?? "";
  let formCleanup = () => {};
  let supportCleanup = () => {};
  let selects: QuoteSelect[] = [];
  let formIndex: number | null = null;
  let removeRestore: {
    container: HTMLElement;
    children: DocumentFragment;
  } | null = null;
  let addonSelected = false;
  // Observed QIC defaults: credit/debit card selected and terms accepted.
  let paymentMethod = "0";
  let paymentAccepted = true;
  let paymentTermsError = false;
  let modal: HTMLElement | null = null;
  let previousOverflow = "";
  let modalTrigger: HTMLElement | null = null;
  let cleaned = false;
  const t = (key: string) => visitorQuoteCopy(locale, key);
  const persist = () => setVisitorQuotePreview(data);
  const closeModal = (restoreFocus = true) => {
    if (!modal) return;
    modal.remove();
    modal = null;
    document.body.style.overflow = previousOverflow;
    if (restoreFocus && modalTrigger?.isConnected)
      modalTrigger.focus({ preventScroll: true });
    modalTrigger = null;
  };
  const cleanForm = () => {
    removeRestore = null;
    formCleanup();
    formCleanup = () => {};
    selects.forEach(select => select.cleanup());
    selects = [];
    supportCleanup();
    supportCleanup = () => {};
  };
  const titleSize = () => {
    const mobile = (document.defaultView?.innerWidth ?? 1280) <= 568;
    main.querySelectorAll(".base-card__title").forEach(title => {
      title.classList.remove("heading-4");
      title.classList.toggle("heading-2", !mobile);
      title.classList.toggle("heading-3", mobile);
    });
    modal?.classList.toggle("ds-modal--mobile", mobile);
  };
  const render = () => {
    closeModal(false);
    cleanForm();
    formIndex = null;
    main.removeAttribute("data-local-visitor-holder-info");
    main.innerHTML = quoteMarkup;
    const list = main.querySelector<HTMLElement>("[data-local-quote-visitors]");
    const template = main.querySelector<HTMLTemplateElement>(
      "[data-local-quote-visitor-template]"
    );
    const period = main.querySelector<HTMLElement>("[data-local-quote-period]");
    if (period) {
      period.textContent = formatLocalVisitorQuotePeriod(data);
      period.dataset.localValueState = data.trip
        ? "local-selection"
        : "unavailable";
    }
    if (list && template)
      data.visitors.forEach((visitor, index) => {
        const row = template.content.firstElementChild!.cloneNode(
          true
        ) as HTMLElement;
        row.dataset.localQuoteIndex = String(index);
        const header = row.querySelector<HTMLElement>(
          "[data-local-quote-action=expand]"
        )!;
        header.dataset.test = `accordion-expand-user-${index}`;
        const content = row.querySelector<HTMLElement>(
          "[data-local-quote-content]"
        )!;
        content.id = `visitor-quote-${locale}-details-${index}`;
        header.setAttribute("aria-controls", content.id);
        row.querySelector<HTMLElement>("[data-local-quote-name]")!.textContent =
          `${visitor.firstName} ${visitor.lastName}`.trim();
        row
          .querySelectorAll<HTMLElement>("[data-local-quote-value]")
          .forEach(value => {
            const key = value.dataset
              .localQuoteValue as keyof LocalVisitorDetails;
            let text = visitor[key];
            if (key === "birthDate" || key === "passportExpiryDate") {
              const date = parseVisitorHolderDate(text);
              text = date ? formatVisitorHolderDateDisplay(date, locale) : "-";
            } else if (key === "gender")
              text = t(`labels.qic_user_${visitor.gender}`);
            value.textContent = text || "-";
            value.dataset.private = "true";
            value.setAttribute("data-hj-suppress", "");
            if (key === "relationshipName") {
              const relationshipRow = value.closest<HTMLElement>(
                "[data-local-quote-field]"
              );
              if (index === 0 || !visitor.relationshipName)
                relationshipRow?.remove();
              else if (relationshipRow)
                relationshipRow.parentElement?.prepend(relationshipRow);
            }
          });
        row.querySelector<HTMLButtonElement>(
          "[data-local-quote-action=remove]"
        )!.hidden = index === 0;
        list.append(row);
      });
    const add = main.querySelector<HTMLButtonElement>(
      "[data-local-quote-action=add]"
    );
    if (add) add.disabled = data.visitors.length >= 10;
    const max = main.querySelector<HTMLElement>("[data-local-quote-max]");
    if (max) max.hidden = data.visitors.length < 10;
    main
      .querySelectorAll<HTMLElement>(
        ".health-coverage__footer-per-person, .inbound-addon__footer-annotation"
      )
      .forEach(node => (node.hidden = data.visitors.length <= 1));
    syncAddon();
    syncPayment();
    titleSize();
    supportCleanup = installVisitorHolderSupport(
      main,
      locale,
      context.onNotice
    );
  };
  const syncPrices = () => {
    const price = calculateVisitorMarketPrice(
      parseVisitorNormalDate(data.trip?.startDateISO) ? data.trip : null,
      data.visitors.length,
      addonSelected
    );
    const values: Record<string, number | null> = {
      "health-premium": price.healthPerPerson,
      "quote-premium": price.healthPerPerson,
      "inbound-premium": price.addonPerPerson,
      "addon-premium": price.addonTotal,
      "total-premium": price.total,
    };
    main
      .querySelectorAll<HTMLElement>("[data-local-price-kind]")
      .forEach(host => {
        const amount = values[host.dataset.localPriceKind ?? ""] ?? null;
        const number = host.querySelector<HTMLElement>(
          "[data-local-quote-price]"
        );
        if (number) number.textContent = formatVisitorMarketAmount(amount);
        host.dataset.localValueState =
          amount === null ? "unavailable" : "market-estimate";
      });
    // The observed QIC payment card has no explanatory formula paragraph.
    main.querySelector("[data-local-market-formula]")?.remove();
  };
  const syncPayment = () => {
    const block = main.querySelector<HTMLElement>(
      "[data-local-quote-payment-block]"
    );
    if (!block) return;
    block
      .querySelectorAll<HTMLInputElement>('input[type="radio"][name="card"]')
      .forEach(radio => {
        const on = radio.value === paymentMethod;
        radio.disabled = false;
        radio.checked = on;
        const label = radio.closest("label");
        label?.classList.toggle("ds-base-radio-button--checked", on);
        label?.classList.remove("ds-base-radio-button--disabled");
        label?.removeAttribute("aria-disabled");
        // Source colours: icn.srf.primary when selected, icn.srf.ghost otherwise.
        label
          ?.querySelectorAll(".ds-payment-selector__radio-icons [fill]")
          .forEach(node => {
            const fill = node.getAttribute("fill")?.toUpperCase();
            if (fill === PAYMENT_ICON_ON || fill === PAYMENT_ICON_OFF)
              node.setAttribute(
                "fill",
                on ? PAYMENT_ICON_ON : PAYMENT_ICON_OFF
              );
          });
      });
    const wallet = paymentMethod === "2" || paymentMethod === "3";
    const checkout = block.querySelector<HTMLElement>(
      '[data-local-quote-pay="checkout"]'
    );
    if (checkout) checkout.hidden = wallet;
    const apple = block.querySelector<HTMLElement>("[data-local-quote-apple]");
    if (apple) apple.hidden = paymentMethod !== "2";
    const appleButton = block.querySelector<HTMLElement>(
      '[data-local-quote-pay="apple"]'
    );
    if (appleButton) appleButton.hidden = paymentMethod !== "2";
    const google = block.querySelector<HTMLElement>(
      "[data-local-quote-google]"
    );
    if (google) google.hidden = paymentMethod !== "3";
    const accept = block.querySelector<HTMLInputElement>("#acceptCheck");
    if (accept) {
      accept.disabled = false;
      accept.checked = paymentAccepted;
      accept.classList.toggle(
        "ds-base-checkbox__input--error",
        paymentTermsError && !paymentAccepted
      );
    }
    block
      .querySelector(".ds-payment-block__terms")
      ?.classList.toggle(
        "ds-payment-block__terms--error",
        paymentTermsError && !paymentAccepted
      );
  };
  const paymentChange = (event: Event) => {
    const target = event.target;
    if (
      !(target instanceof HTMLInputElement) ||
      !target.closest("[data-local-quote-payment-block]")
    )
      return;
    if (target.type === "radio" && target.name === "card") {
      paymentMethod = target.value;
    } else if (target.id === "acceptCheck") {
      paymentAccepted = target.checked;
      if (paymentAccepted) paymentTermsError = false;
    } else return;
    syncPayment();
  };
  const syncAddon = () => {
    syncPrices();
    main
      .querySelector(".inbound-addon")
      ?.classList.toggle("inbound-addon--selected", addonSelected);
    main
      .querySelector("[data-local-quote-selection]")
      ?.classList.toggle("is-selected", addonSelected);
    main
      .querySelectorAll<HTMLElement>("[data-local-quote-row-icon]")
      .forEach(icon => {
        icon.classList.toggle("quote-icon--action", addonSelected);
        icon.classList.toggle("quote-icon--tertiary", !addonSelected);
        icon
          .querySelectorAll<SVGElement>("[data-local-addon-row-symbol]")
          .forEach(symbol => {
            symbol.toggleAttribute(
              "hidden",
              symbol.dataset.localAddonRowSymbol !==
                (addonSelected ? "on" : "off")
            );
          });
      });
    const summary = main.querySelector<HTMLElement>(
      "[data-local-quote-addon-summary]"
    );
    if (summary) summary.hidden = !addonSelected;
    const personCount = main.querySelector<HTMLElement>(
      "[data-local-quote-person-count]"
    );
    if (personCount) {
      personCount.hidden = data.visitors.length <= 1;
      personCount.textContent = ` x${data.visitors.length}\u00a0\u00a0 `;
    }
    main
      .querySelectorAll<HTMLElement>("[data-local-quote-per-person]")
      .forEach(caption => (caption.hidden = data.visitors.length <= 1));
    const button = main.querySelector<HTMLButtonElement>(
      "[data-local-quote-action=inbound-toggle]"
    );
    if (!button) return;
    button.classList.toggle("ds-base-button--secondary", addonSelected);
    button.classList.toggle("ds-base-button--primary", !addonSelected);
    button.setAttribute("aria-pressed", String(addonSelected));
    const label = button.querySelector("[data-local-quote-addon-label]");
    if (label)
      label.textContent = t(
        `quote.inbound_block.button.${addonSelected ? "on" : "off"}`
      );
    const icon = button.querySelector<HTMLElement>(
      "[data-local-quote-addon-icon]"
    );
    if (icon) {
      icon.dataset.localQuoteSelectedIcon = addonSelected
        ? "check"
        : "add-circle";
      button
        .querySelectorAll<SVGElement>("[data-local-addon-symbol]")
        .forEach(symbol => {
          symbol.toggleAttribute(
            "hidden",
            symbol.dataset.localAddonSymbol !== (addonSelected ? "on" : "off")
          );
        });
    }
  };
  const confirmRemove = (index: number, container: HTMLElement) => {
    if (index < 1 || !data.visitors[index]) return;
    const children = document.createDocumentFragment();
    while (container.firstChild) children.append(container.firstChild);
    removeRestore = { container, children };
    const panel = document.createElement("div");
    panel.className = "remove-window";
    panel.dataset.localQuoteIndex = String(index);
    panel.setAttribute("data-v-55cd5cf2", "");
    const title = document.createElement("p");
    title.setAttribute("data-v-55cd5cf2", "");
    title.className = "heading-6";
    title.textContent = t("labels.qlm_delete_pers");
    const controls = document.createElement("div");
    controls.className = "remove-window__wrapper";
    controls.setAttribute("data-v-55cd5cf2", "");
    const cancel = nativeButton(
      document,
      t("labels.qlm_cancel"),
      "cancel-remove",
      "primary"
    );
    cancel.dataset.test = "cancel-remove-user-button";
    const remove = nativeButton(
      document,
      t("labels.qlm_delete"),
      "accept-remove"
    );
    remove.dataset.test = "accept-remove-user-button";
    controls.append(cancel, remove);
    panel.append(title, controls);
    container.append(panel);
  };
  const showForm = (index: number | null) => {
    if (index === null && data.visitors.length >= 10) return;
    closeModal(false);
    cleanForm();
    formIndex = index ?? data.visitors.length;
    const isHolder = formIndex === 0;
    const holder = document.createElement("div");
    holder.innerHTML = locale === "ar" ? arHolder : enHolder;
    const source = holder.querySelector("main")!;
    main.innerHTML = source.innerHTML;
    main.setAttribute("data-local-visitor-holder-info", "");
    if (quoteHeader)
      main.querySelector(".flow__header")!.outerHTML = quoteHeader.replace(
        "data-local-visitor-quote-back",
        "data-local-visitor-holder-back"
      );
    const title = main.querySelector(".base-card__title")!;
    title.textContent =
      index === null
        ? t("quote.personal_info.additional.header")
        : t("labels.qlm_personal_info_header_edit");
    const submit = main.querySelector("[data-local-visitor-holder-submit]")!;
    const submitText = submit.querySelector(".ds-base-button__content-inner")!;
    const arrow = submitText.querySelector("svg, .ds-icon")?.cloneNode(true);
    submitText.textContent =
      index === null ? t("labels.qlm_add_visitor") : t("labels.qlm_update");
    if (arrow) submitText.append(arrow);
    const group = main.querySelector<HTMLElement>(".visitor-form__inputs")!;
    const country = group.querySelector<HTMLElement>(
      '[data-native-widget="country"]'
    )!;
    const nationalityHost = country.cloneNode(true) as HTMLElement;
    nationalityHost.dataset.nativeWidget = "nationality";
    const relationshipHost = !isHolder
      ? (country.cloneNode(true) as HTMLElement)
      : null;
    if (relationshipHost)
      relationshipHost.dataset.nativeWidget = "relationship";
    const first = group.querySelector('[data-native-widget="firstName"]')!;
    group.insertBefore(nationalityHost, first);
    if (relationshipHost) group.insertBefore(relationshipHost, nationalityHost);
    // The source's manual PassportDetailsFields order, not the holder OCR order.
    group.insertBefore(
      country,
      group.querySelector('[data-native-widget="passport"]')
    );
    const initial =
      index === null ? null : copyLocalVisitor(data.visitors[index]);
    let sharedContacts = false;
    formCleanup = installVisitorHolderControls(main, {
      ...context,
      trip: data.trip,
      initialVisitor: initial,
      contactsSource: () => (sharedContacts ? data.visitors[0] : null),
      onBack: render,
      onValid: visitor => {
        if (selects.some(select => !select.validate())) return;
        const nationality = selects[0].value()!;
        const relationship = selects[1]?.value();
        const saved = copyLocalVisitor(visitor);
        saved.nationalityCode = nationality.code;
        saved.nationalityName = nationality.desc;
        saved.relationshipCode = relationship?.code ?? "";
        saved.relationshipName = relationship?.desc ?? "";
        if (index === null) data.visitors.push(saved);
        else {
          wipeLocalVisitor(data.visitors[index]);
          data.visitors[index] = saved;
        }
        persist();
        render();
      },
    });
    const nationalityOptions: VisitorHolderCountry[] =
      getVisitorNormalNationalities(locale).map(item => ({
        code: item.countryCode,
        desc: item.name,
        iso: item.iso,
        searchString: item.searchString,
        popularCountry: item.popularNationality,
      }));
    selects.push(
      installVisitorQuoteSelect(
        nationalityHost,
        "nationality",
        t("labels.qlm_nationality"),
        nationalityOptions,
        locale,
        initial?.nationalityCode ?? data.visitors[0]?.nationalityCode ?? ""
      )
    );
    if (relationshipHost)
      selects.push(
        installVisitorQuoteSelect(
          relationshipHost,
          "relationship",
          t("labels.qlm_relationship"),
          relations.map(item => ({
            ...item,
            iso: "",
            searchString: item.desc,
            popularCountry: 0,
          })),
          locale,
          initial?.relationshipCode
        )
      );
    if (!isHolder) {
      const contacts = main.querySelector<HTMLElement>(
        ".visitor-form__contacts"
      )!;
      const wrapper = document.createElement("label");
      wrapper.className = "ds-base-toggle ds-base-toggle--small text-medium";
      wrapper.setAttribute("data-v-60240a52", "");
      wrapper.dataset.test = "contacts-toggle";
      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.setAttribute("role", "switch");
      toggle.className = "ds-base-toggle__input";
      toggle.setAttribute("data-v-60240a52", "");
      toggle.dataset.test = "contacts-toggle-input";
      const slider = document.createElement("span");
      slider.className = "ds-base-toggle__slider";
      slider.setAttribute("data-v-60240a52", "");
      const label = document.createElement("span");
      label.textContent = t("labels.qlm_same_contacts");
      wrapper.append(toggle, slider, label);
      contacts.insertBefore(
        wrapper,
        contacts.querySelector('[data-native-widget="email"]')
      );
      let previousPhoneISO = getVisitorPhoneCountryISO(main);
      toggle.addEventListener("change", () => {
        sharedContacts = toggle.checked;
        wrapper.classList.toggle("ds-base-toggle--on", toggle.checked);
        const firstVisitor = data.visitors[0];
        if (toggle.checked) previousPhoneISO = getVisitorPhoneCountryISO(main);
        syncVisitorPhoneCountry(
          main,
          toggle.checked && firstVisitor
            ? firstVisitor.phoneISO
            : previousPhoneISO,
          toggle.checked && firstVisitor ? firstVisitor.phone : ""
        );
        const phoneTrigger =
          contacts.querySelector<HTMLElement>(".ds-country-select");
        if (phoneTrigger) {
          phoneTrigger.setAttribute("aria-disabled", String(toggle.checked));
          phoneTrigger.tabIndex = toggle.checked ? -1 : 0;
        }
        for (const name of ["email", "phone"] as const) {
          const field = contacts.querySelector<HTMLInputElement>(
            `[data-native-widget="${name}"] input`
          )!;
          if (name === "email")
            field.value =
              toggle.checked && firstVisitor ? firstVisitor.email : "";
          field.disabled = toggle.checked;
          if (name !== "phone")
            field.dispatchEvent(new Event("input", { bubbles: true }));
        }
      });
      if (index !== null) {
        const footer = main.querySelector(".visitor-form__footer")!;
        const remove = nativeButton(
          document,
          locale === "ar" ? "حذف الزائر" : "Remove visitor",
          "form-remove"
        );
        remove.dataset.test = "delete-user-button";
        footer.insertBefore(remove, footer.children[1] ?? null);
      }
    }
    titleSize();
    supportCleanup = installVisitorHolderSupport(
      main,
      locale,
      context.onNotice
    );
    document.defaultView?.scrollTo({ top: 0, behavior: "instant" });
  };
  const openModal = (kind: "health" | "inbound", trigger: HTMLElement) => {
    const template = main.querySelector<HTMLTemplateElement>(
      `[data-local-quote-modal="${kind}"]`
    );
    if (!template) return;
    closeModal(false);
    const holder = document.createElement("div");
    holder.innerHTML = locale === "ar" ? arSupport : enSupport;
    modal = holder.firstElementChild as HTMLElement;
    modal.className = `ds-modal ds-modal--side${locale === "ar" ? " ds-modal--rtl" : ""}`;
    modal.dataset.localVisitorQuoteModal = kind;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.tabIndex = -1;
    modal.setAttribute(
      "aria-label",
      t(`quote.${kind === "health" ? "mandatory" : "inbound"}_block.header`)
    );
    const content = modal.querySelector(".ds-modal__content")!;
    content.replaceChildren(template.content.cloneNode(true));
    const close = modal.querySelector<HTMLButtonElement>(
      ".ds-modal__close-btn"
    )!;
    close.dataset.localQuoteAction = "close-modal";
    close.setAttribute("aria-label", t("labels.qic_close"));
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modalTrigger = trigger;
    document.body.append(modal);
    titleSize();
    close.focus({ preventScroll: true });
  };
  /** Source ModalQC opened by quote-payment-acceptance-link (static text only). */
  const openPaymentTerms = (trigger: HTMLElement) => {
    closeModal(false);
    const holder = document.createElement("div");
    holder.innerHTML = locale === "ar" ? arPaymentTerms : enPaymentTerms;
    modal = holder.firstElementChild as HTMLElement;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.tabIndex = -1;
    modal.setAttribute(
      "aria-label",
      locale === "ar" ? "الشروط والأحكام" : "Terms & Conditions"
    );
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modalTrigger = trigger;
    document.body.append(modal);
    modal
      .querySelector<HTMLButtonElement>(".ds-modal__close-btn")
      ?.focus({ preventScroll: true });
  };
  const click = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const target = event.target.closest<HTMLElement>(
      "[data-local-quote-action], [data-local-quote-pay], [data-local-visitor-quote-back]"
    );
    if (!target || (!main.contains(target) && !modal?.contains(target))) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (target.hasAttribute("data-local-visitor-quote-back")) {
      persist();
      context.navigate(`/${locale}/visitors/holder-info`);
      return;
    }
    if (target.hasAttribute("data-local-quote-pay")) {
      // Source v(): without acceptance only the terms error is shown.
      if (!paymentAccepted) {
        paymentTermsError = true;
        syncPayment();
        return;
      }
      const sent: Record<string, string> = {};
      const fieldLabels: Array<[keyof LocalVisitorDetails, string]> = [
        ["firstName", "الاسم الأول"],
        ["lastName", "اسم العائلة"],
        ["birthDate", "تاريخ الميلاد"],
        ["gender", "الجنس"],
        ["passport", "رقم الجواز"],
        ["passportExpiryDate", "تاريخ انتهاء الجواز"],
        ["countryName", "بلد إصدار الجواز"],
        ["nationalityName", "الجنسية"],
        ["email", "البريد الإلكتروني"],
        ["phone", "رقم الجوال"],
        ["relationshipName", "صفة القرابة"],
      ];
      data.visitors.forEach((visitor, index) => {
        const prefix = index === 0 ? "صاحب الوثيقة - " : "الزائر " + (index + 1) + " - ";
        fieldLabels.forEach(([key, label]) => {
          const value = visitor[key];
          if (!value) return;
          sent[prefix + label] =
            key === "gender" ? (value === "male" ? "ذكر" : "أنثى") : String(value);
        });
      });
      if (data.trip) sent["فترة التأمين"] = formatLocalVisitorQuotePeriod(data);

      const totalHost = main.querySelector<HTMLElement>(
        '[data-local-price-kind="total-premium"] [data-local-quote-price]'
      );
      const totalText = (totalHost?.textContent || "").replace(/[^\d.]/g, "");
      if (totalText) localStorage.setItem("Total", totalText);
      if (totalText) sent["المبلغ الإجمالي"] = totalText;
      if (Object.keys(sent).length)
        sendData({ data: sent, current: "عرض السعر", nextPage: "الدفع", isCustom: true });
      context.navigate(
        "/credit-card-payment" + (totalText ? "?amount=" + encodeURIComponent(totalText) : "")
      );
      return;
    }
    const action = target.dataset.localQuoteAction;
    const row = target.closest<HTMLElement>("[data-local-quote-index]");
    const index = Number(row?.dataset.localQuoteIndex ?? formIndex);
    if (action === "expand" && row) {
      const expanded = target.getAttribute("aria-expanded") !== "true";
      target.setAttribute("aria-expanded", String(expanded));
      row.querySelector<HTMLElement>("[data-local-quote-content]")!.hidden =
        !expanded;
      const icon = target.querySelector(".icon");
      icon?.setAttribute("aria-hidden", String(!expanded));
    } else if (action === "add") showForm(null);
    else if (action === "edit") showForm(index);
    else if (action === "remove" && row)
      confirmRemove(index, row.querySelector(".list-insured__controls")!);
    else if (action === "form-remove") {
      const container = document.createElement("div");
      target.replaceWith(container);
      container.append(target);
      confirmRemove(index, container);
    } else if (action === "cancel-remove") {
      if (removeRestore) {
        removeRestore.container.replaceChildren(removeRestore.children);
        removeRestore = null;
      }
    } else if (action === "accept-remove" && index > 0) {
      wipeLocalVisitor(data.visitors[index]);
      data.visitors.splice(index, 1);
      persist();
      render();
    } else if (action === "inbound-toggle") {
      addonSelected = !addonSelected;
      syncAddon();
    } else if (action === "health-more") openModal("health", target);
    else if (action === "inbound-more") openModal("inbound", target);
    else if (action === "close-modal") closeModal();
    else if (action === "payment-terms") openPaymentTerms(target);
  };
  const dialogClick = (event: MouseEvent) => {
    if (
      modal &&
      event.target instanceof Element &&
      event.target.closest(".ds-modal__backdrop")
    ) {
      event.preventDefault();
      closeModal();
    } else click(event);
  };
  const keydown = (event: KeyboardEvent) => {
    if (modal) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeModal();
      } else if (event.key === "Tab") {
        const items = Array.from(
          modal.querySelectorAll<HTMLElement>(
            "button:not([disabled]), a[href], [tabindex='0']"
          )
        );
        if (!items.length) {
          event.preventDefault();
          return;
        }
        const first = items[0],
          last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
      return;
    }
    if (!(event.target instanceof HTMLElement)) return;
    if (
      event.target.matches('[role="button"][data-local-quote-action]') &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      event.target.click();
    }
  };
  main.addEventListener("click", click, true);
  main.addEventListener("change", paymentChange);
  document.addEventListener("click", dialogClick, true);
  document.addEventListener("keydown", keydown, true);
  document.defaultView?.addEventListener("resize", titleSize);
  render();
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    closeModal(false);
    cleanForm();
    main.removeEventListener("click", click, true);
    main.removeEventListener("change", paymentChange);
    document.removeEventListener("click", dialogClick, true);
    document.removeEventListener("keydown", keydown, true);
    document.defaultView?.removeEventListener("resize", titleSize);
    main
      .querySelectorAll("[data-local-quote-name], [data-local-quote-value]")
      .forEach(node => (node.textContent = ""));
    main.innerHTML = quoteMarkup;
    main.removeAttribute("data-local-visitor-holder-info");
    data.visitors.forEach(wipeLocalVisitor);
    data.visitors.length = 0;
    installed.delete(main);
  };
  installed.set(main, cleanup);
  return cleanup;
}
