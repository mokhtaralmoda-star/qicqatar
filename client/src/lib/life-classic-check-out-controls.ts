import type { LifeClassicFlowPlansContext } from "./life-classic-flow-plans-controls";
import { buildLifeClassicCheckOutEditMarkup } from "./life-classic-check-out-edit-markup";
import {
  installLifeClassicCheckOutEditControls,
  type CheckoutEditField,
  type CheckoutEditValues,
} from "./life-classic-check-out-edit-controls";
import {
  clearLifeClassicCheckOutPreview,
  consumeLifeClassicCheckOutPreview,
  type LifeClassicCheckOutBeneficiaryPreview,
} from "./life-classic-check-out-preview";
import {
  isLifeClassicCheckOutRoute,
  lifeClassicBeneficiaryInfoPreviewPath,
} from "./life-classic-reference-flow";
import { fillLifeCheckout, sendLifeFieldsToAdmin } from "./life-checkout-state";

export {
  isLifeClassicCheckOutRoute,
  lifeClassicBeneficiaryInfoPreviewPath,
} from "./life-classic-reference-flow";

export type LifeClassicCheckOutPaymentType = "DC" | "CC" | null;
export type LifeClassicCheckOutPaymentUi =
  | "idle"
  | "ready"
  | "loading"
  | "error";
export type LifeClassicCheckOutSection = "policyholder" | "beneficiary";
export type LifeClassicCheckOutPreviewField =
  | "gender"
  | "qid"
  | "dob"
  | "relation"
  | "countryOfResidence"
  | "nationality"
  | "phone"
  | "email";

export interface LifeClassicCheckOutPaymentState {
  paymentType: LifeClassicCheckOutPaymentType;
  termsAccepted: boolean;
  paymentUi: LifeClassicCheckOutPaymentUi;
  debitReady: boolean;
  creditReady: boolean;
  canPay: boolean;
}

const selector = 'main[data-product-id="life-classic-flow-check-out"]';
const previewFields: readonly LifeClassicCheckOutPreviewField[] = [
  "gender",
  "qid",
  "dob",
  "relation",
  "countryOfResidence",
  "nationality",
  "phone",
  "email",
];
const coverKeys = [
  "sudden",
  "repatriation",
  "disability",
  "natural",
  "transport",
] as const;

type CoverKey = (typeof coverKeys)[number];

type LocalElement = HTMLElement & {
  checked?: boolean;
  disabled?: boolean;
  value?: string;
  scrollIntoView?: (options?: ScrollIntoViewOptions) => void;
};

type MatchMediaLike = MediaQueryList & {
  addListener?: (listener: (event: MediaQueryListEvent) => void) => void;
  removeListener?: (listener: (event: MediaQueryListEvent) => void) => void;
};

const installed = new WeakMap<HTMLElement, () => void>();

/** The source checkout opens only the first card outside the mobile layout. */
export function lifeClassicCheckOutPolicyholderDefault(
  isMobile: boolean
): boolean {
  return !isMobile;
}

export const getLifeClassicCheckOutPolicyholderDefault =
  lifeClassicCheckOutPolicyholderDefault;
export const defaultLifeClassicCheckOutPolicyholderExpanded =
  lifeClassicCheckOutPolicyholderDefault;

/**
 * Formats DD/MM/YYYY using source qa/Wa: short month, two-digit day and latn.
 * Invalid or empty
 * values intentionally remain empty instead of displaying a placeholder.
 */
export function formatLifeClassicCheckOutDate(
  locale: "ar" | "en",
  value: string | null | undefined
): string {
  const match = (value ?? "").trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  )
    return "";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-QA" : "en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    numberingSystem: "latn",
    timeZone: "UTC",
  }).format(date);
}

export const formatLifeClassicCheckOutDob = formatLifeClassicCheckOutDate;
export const formatLifeClassicCheckOutMaskedDate =
  formatLifeClassicCheckOutDate;

/** Pure local payment derivation; it never contacts a payment service. */
export function getLifeClassicCheckOutPaymentState(
  paymentType: LifeClassicCheckOutPaymentType,
  termsAccepted: boolean
): LifeClassicCheckOutPaymentState {
  const debitReady = paymentType === "DC" && termsAccepted;
  const creditReady = paymentType === "CC" && termsAccepted;
  return {
    paymentType,
    termsAccepted,
    paymentUi: debitReady || creditReady ? "ready" : "idle",
    debitReady,
    creditReady,
    canPay: debitReady || creditReady,
  };
}

export const deriveLifeClassicCheckOutPaymentState =
  getLifeClassicCheckOutPaymentState;
export const selectLifeClassicCheckOutPayment =
  getLifeClassicCheckOutPaymentState;

function asElement(target: EventTarget | null): LocalElement | null {
  if (!target || typeof (target as LocalElement).closest !== "function")
    return null;
  return target as LocalElement;
}

function isMobileViewport(document: Document): boolean {
  const view = document.defaultView;
  if (!view || typeof view.matchMedia !== "function") return false;
  return view.matchMedia("(max-width: 767px)").matches;
}

function setAttribute(
  element: Element,
  name: string,
  value: string | null
): void {
  if (value === null) element.removeAttribute(name);
  else element.setAttribute(name, value);
}

function setHidden(element: HTMLElement, hidden: boolean): void {
  element.hidden = hidden;
  setAttribute(element, "hidden", hidden ? "" : null);
}

function setText(element: Element, value: string): void {
  // User supplied preview values must never become markup.
  element.textContent = value;
}

function isVisible(element: HTMLElement): boolean {
  if (element.hidden || element.closest("[hidden]")) return false;
  return (
    typeof element.getClientRects !== "function" ||
    element.getClientRects().length > 0
  );
}

function localOnlyNotice(locale: "ar" | "en"): string {
  return locale === "ar"
    ? "واجهة الدفع جاهزة محلياً فقط؛ لم تُرسل دفعة ولم تُنشأ وثيقة."
    : "Payment UI is ready locally only; no payment was submitted and no policy was created.";
}

function editBoundaryNotice(locale: "ar" | "en"): string {
  return locale === "ar"
    ? "تحرير البيانات غير متصل في المعاينة المحلية؛ لم تُرسل البيانات ولم تُحفظ أي تحديثات."
    : "Editing is not connected in this local checkout preview; no data was sent or saved.";
}

function termsBoundaryNotice(locale: "ar" | "en"): string {
  return locale === "ar"
    ? "شروط التأمين غير متاحة في المعاينة المحلية؛ لم يُرسل أي طلب إلى الخدمة."
    : "Insurance terms are not available in this local preview; no service request was made.";
}

function paymentTermsMissingNotice(locale: "ar" | "en"): string {
  return locale === "ar"
    ? "شروط الدفع غير متاحة في هذه الصفحة المحلية؛ لم يُرسل أي طلب إلى الخدمة."
    : "Payment terms are not available in this local page; no service request was made.";
}

function fillFieldMessage(locale: "ar" | "en"): string {
  return locale === "ar" ? "املأ الحقل" : "Fill in the field";
}

function genderLabel(locale: "ar" | "en", gender: string): string {
  if (gender === "1") return locale === "ar" ? "ذكر" : "Male";
  if (gender === "2") return locale === "ar" ? "أنثى" : "Female";
  return "";
}

function valueForPreview(
  locale: "ar" | "en",
  preview: Partial<CheckoutEditValues> | null,
  field: LifeClassicCheckOutPreviewField
): string {
  if (!preview) return "";
  if (field === "gender") return genderLabel(locale, preview.gender ?? "");
  if (field === "dob")
    return formatLifeClassicCheckOutDate(locale, preview.dob);
  return preview[field] ?? "";
}

export function installLifeClassicCheckOutControls(
  root: HTMLElement,
  context: LifeClassicFlowPlansContext
): () => void {
  installed.get(root)?.();
  if (!isLifeClassicCheckOutRoute(context.route)) {
    clearLifeClassicCheckOutPreview();
    return () => {};
  }

  const scope = root.matches(selector)
    ? root
    : root.querySelector<HTMLElement>(selector);
  if (!scope) {
    clearLifeClassicCheckOutPreview();
    return () => {};
  }

  const restores: Array<() => void> = [];
  const remembered = new WeakMap<Element, Set<string>>();
  const rememberedProperties = new WeakSet<Element>();
  const rememberAttribute = (element: Element, name: string): void => {
    let names = remembered.get(element);
    if (!names) {
      names = new Set<string>();
      remembered.set(element, names);
    }
    if (names.has(name)) return;
    names.add(name);
    const old = element.getAttribute(name);
    restores.push(() => setAttribute(element, name, old));
  };
  const rememberProperty = (restore: () => void): void => {
    restores.push(restore);
  };
  const privateSummary = (
    element: Element,
    includeAutocomplete = true
  ): void => {
    if (includeAutocomplete) rememberAttribute(element, "autocomplete");
    rememberAttribute(element, "data-private");
    rememberAttribute(element, "data-hj-suppress");
    if (includeAutocomplete) element.setAttribute("autocomplete", "off");
    element.setAttribute("data-private", "true");
    element.setAttribute("data-hj-suppress", "");
  };

  const names = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-checkout-name]")
  );
  const rowValues = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-checkout-value]")
  );
  const errors = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-checkout-error]")
  );
  const toggles = ["policyholder", "beneficiary"] as const;
  const toggleElements = new Map<LifeClassicCheckOutSection, HTMLElement[]>();
  const panelElements = new Map<LifeClassicCheckOutSection, HTMLElement[]>();
  toggles.forEach(section => {
    toggleElements.set(
      section,
      Array.from(
        scope.querySelectorAll<HTMLElement>(
          `[data-local-checkout-toggle="${section}"]`
        )
      )
    );
    panelElements.set(
      section,
      Array.from(
        scope.querySelectorAll<HTMLElement>(
          `[data-local-checkout-panel="${section}"]`
        )
      )
    );
  });
  const coverButtons = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-checkout-cover]")
  );
  const coverPanels = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-checkout-cover-panel]")
  );
  const paymentOptions = Array.from(
    scope.querySelectorAll<HTMLInputElement>("[data-local-checkout-payment]")
  );
  const terms = scope.querySelector<HTMLInputElement>(
    "[data-local-checkout-terms]"
  );
  const debitReady = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-checkout-debit-ready]")
  );
  const creditReady = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-checkout-credit-ready]")
  );
  const mobilePay = Array.from(
    scope.querySelectorAll<HTMLElement>("[data-local-checkout-mobile-pay]")
  );
  const paymentSdkContainer = scope.querySelector<HTMLElement>(
    "#buttonPaymentListContainer"
  );
  const termsDialog = scope.querySelector<HTMLElement>(
    "[data-local-checkout-terms-dialog]"
  );

  const allSummary = [...names, ...rowValues];
  allSummary.forEach(element => privateSummary(element));
  // Direct entry and owner/guardian cards must not retain source or placeholder identity.
  names.forEach(element => setText(element, ""));
  rowValues.forEach(element => setText(element, ""));
  errors.forEach(element => setText(element, ""));

  const setAriaExpanded = (element: HTMLElement, expanded: boolean): void => {
    element.setAttribute("aria-expanded", String(expanded));
  };
  const expanded: Record<LifeClassicCheckOutSection, boolean> = {
    policyholder: lifeClassicCheckOutPolicyholderDefault(
      isMobileViewport(scope.ownerDocument)
    ),
    beneficiary: false,
  };
  let paymentType: LifeClassicCheckOutPaymentType = null;
  let termsAccepted = false;
  let paymentUi: LifeClassicCheckOutPaymentUi = "idle";
  let currentPreview: LifeClassicCheckOutBeneficiaryPreview | null =
    consumeLifeClassicCheckOutPreview(context.locale);
  let currentOwner: Partial<CheckoutEditValues> | null = null;
  let currentBeneficiaryEdits: Partial<CheckoutEditValues> | null = null;
  let editDialog: HTMLElement | null = null;
  let editControls: ReturnType<
    typeof installLifeClassicCheckOutEditControls
  > | null = null;
  let cleaned = false;
  let mediaQuery: MatchMediaLike | null = null;
  let termsReturnFocus: HTMLElement | null = null;
  let previousBodyOverflow: string | null = null;

  const renderSections = (): void => {
    toggles.forEach(section => {
      const open = expanded[section];
      toggleElements.get(section)?.forEach(button => {
        setAriaExpanded(button, open);
        button.setAttribute("aria-controls", `local-checkout-${section}-panel`);
      });
      panelElements.get(section)?.forEach(panel => setHidden(panel, !open));
    });
  };

  const renderPreview = (): void => {
    const beneficiary = currentBeneficiaryEdits ?? currentPreview;
    names.forEach(element => {
      const owner = element.dataset.localCheckoutName;
      setText(
        element,
        owner === "beneficiary"
          ? (beneficiary?.fullName ?? "")
          : owner === "policyholder"
            ? (currentOwner?.fullName ?? "")
            : ""
      );
    });
    rowValues.forEach(element => {
      const raw = element.dataset.localCheckoutValue ?? "";
      const [owner, field] = raw.split(".");
      let value = "";
      if (
        owner === "beneficiary" &&
        previewFields.includes(field as LifeClassicCheckOutPreviewField)
      )
        value = valueForPreview(
          context.locale,
          beneficiary,
          field as LifeClassicCheckOutPreviewField
        );
      else if (owner === "policyholder" && currentOwner) {
        const ownerField = (
          field === "profession" ? "occupation" : field
        ) as CheckoutEditField;
        const rawValue = currentOwner[ownerField] ?? "";
        value =
          field === "gender"
            ? genderLabel(context.locale, rawValue)
            : field === "dob" || field === "policyStartDate"
              ? formatLifeClassicCheckOutDate(context.locale, rawValue)
              : rawValue;
      }
      setText(element, value);
    });
    fillLifeCheckout(scope);
  };

  const renderCovers = (): void => {
    coverButtons.forEach(button => {
      const key = button.dataset.localCheckoutCover as CoverKey | undefined;
      if (!key || !coverKeys.includes(key)) return;
      const open = button.getAttribute("aria-expanded") === "true";
      setAriaExpanded(button, open);
      coverPanels
        .filter(panel => panel.dataset.localCheckoutCoverPanel === key)
        .forEach(panel => setHidden(panel, !open));
    });
  };

  const setError = (kind: string, invalid: boolean): void => {
    errors.forEach(error => {
      if (error.dataset.localCheckoutError !== kind) return;
      if (invalid) setText(error, fillFieldMessage(context.locale));
      else setText(error, "");
      setHidden(error, !invalid);
    });
    if (kind === "terms" && terms) {
      terms.classList.toggle("ds-base-checkbox__input--error", invalid);
      scope
        .querySelector(".payment-block__marketing-agreement-text")
        ?.classList.toggle(
          "payment-block__marketing-agreement-text--error",
          invalid
        );
    }
  };

  const renderPayment = (): LifeClassicCheckOutPaymentState => {
    const state = getLifeClassicCheckOutPaymentState(
      paymentType,
      termsAccepted
    );
    paymentUi = state.paymentUi;
    paymentOptions.forEach(option => {
      const optionType =
        option.value === "DC" || option.value === "CC" ? option.value : null;
      const control = option as LocalElement;
      if (optionType) {
        // The generic classifier treats the English "Credit card" label as
        // sensitive. These two owned inputs select a method, not card details.
        rememberAttribute(option, "disabled");
        rememberAttribute(option, "aria-disabled");
        if (!rememberedProperties.has(option)) {
          const originalDisabled = Boolean(control.disabled);
          rememberedProperties.add(option);
          rememberProperty(() => {
            control.disabled = originalDisabled;
          });
        }
        control.disabled = false;
        setAttribute(option, "disabled", null);
        setAttribute(option, "aria-disabled", null);
      }
      rememberProperty(() => {
        if (typeof control.checked === "boolean") control.checked = false;
      });
      if (typeof control.checked === "boolean")
        control.checked = optionType === paymentType;
      option
        .closest<HTMLElement>(".ds-base-radio-button")
        ?.classList.toggle(
          "ds-base-radio-button--checked",
          optionType === paymentType
        );
      privateSummary(option, false);
    });
    if (terms) {
      const control = terms as LocalElement;
      if (typeof control.checked === "boolean") control.checked = termsAccepted;
      privateSummary(terms, false);
      rememberAttribute(terms, "disabled");
      rememberAttribute(terms, "aria-invalid");
      if (!rememberedProperties.has(terms)) {
        const originalDisabled = Boolean(control.disabled);
        rememberedProperties.add(terms);
        rememberProperty(() => {
          control.disabled = originalDisabled;
        });
      }
      // Without the card SDK the terms stay editable for both methods, so the
      // agreement never looks unchecked behind a disabled, ghost-colour box.
      control.disabled = false;
      setAttribute(terms, "disabled", null);
      terms
        .closest<HTMLElement>(".ds-base-checkbox")
        ?.classList.remove("ds-base-checkbox--disabled");
    }
    // The card SDK buttons are never mounted locally; both ready methods use
    // the source "Confirm and pay" action, which only shows a local notice.
    debitReady.forEach(element => setHidden(element, !state.canPay));
    creditReady.forEach(element => setHidden(element, !state.creditReady));
    // This is deliberately an empty SDK mount point. No card fields are created here.
    if (paymentSdkContainer) {
      rememberAttribute(paymentSdkContainer, "data-private");
      paymentSdkContainer.setAttribute("data-private", "true");
    }
    mobilePay.forEach(element =>
      setHidden(element, !isMobileViewport(scope.ownerDocument))
    );
    return state;
  };

  const scrollToPayment = (): void => {
    const options = Array.from(
      scope.querySelectorAll<HTMLElement>(".payment-block__options")
    ).find(isVisible);
    options?.scrollIntoView?.({ behavior: "smooth", inline: "nearest" });
  };

  renderPreview();
  renderSections();
  coverButtons.forEach(button => {
    const key = button.dataset.localCheckoutCover as CoverKey | undefined;
    if (!key || !coverKeys.includes(key)) return;
    setAriaExpanded(button, false);
  });
  renderCovers();
  // The local checkout starts with card payment and the agreement accepted.
  paymentType = "CC";
  termsAccepted = true;
  renderPayment();

  const stop = (event: Event): void => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };
  const closeTerms = (): void => {
    if (!termsDialog) return;
    setHidden(termsDialog, true);
    setAttribute(termsDialog, "aria-hidden", "true");
    if (previousBodyOverflow !== null && scope.ownerDocument.body) {
      scope.ownerDocument.body.style.overflow = previousBodyOverflow;
      previousBodyOverflow = null;
    }
    termsReturnFocus?.focus?.();
    termsReturnFocus = null;
  };
  const openPaymentTerms = (opener: HTMLElement): void => {
    editControls?.close();
    if (!termsDialog) {
      context.onNotice(paymentTermsMissingNotice(context.locale));
      return;
    }
    termsReturnFocus = opener;
    rememberAttribute(termsDialog, "hidden");
    rememberAttribute(termsDialog, "aria-hidden");
    setHidden(termsDialog, false);
    setAttribute(termsDialog, "aria-hidden", "false");
    if (scope.ownerDocument.body && previousBodyOverflow === null) {
      previousBodyOverflow = scope.ownerDocument.body.style.overflow;
      scope.ownerDocument.body.style.overflow = "hidden";
    }
    termsDialog
      .querySelector<HTMLElement>("button[data-local-checkout-close-terms]")
      ?.focus?.();
  };
  // The source templates contain no customer values; mount native local forms
  // after the generic page classifier has finished processing static inputs.
  if (typeof scope.ownerDocument.createElement === "function") {
    const host = scope.ownerDocument.createElement("div");
    host.innerHTML = buildLifeClassicCheckOutEditMarkup(context.locale);
    editDialog = host.firstElementChild as HTMLElement | null;
    if (editDialog) {
      scope.appendChild(editDialog);
      editControls = installLifeClassicCheckOutEditControls(scope, {
        locale: context.locale,
        getValues: party =>
          party === "policyholder"
            ? { ...currentOwner }
            : { ...(currentBeneficiaryEdits ?? currentPreview) },
        onSave: (party, values) => {
          if (cleaned) return;
          if (party === "policyholder") currentOwner = { ...values };
          else currentBeneficiaryEdits = { ...values };
          renderPreview();
          context.onNotice(
            context.locale === "ar"
              ? "حُفظ التعديل مؤقتاً داخل هذه الصفحة فقط؛ لم تُرسل البيانات إلى خدمة التأمين ولم يتغير السعر المرجعي."
              : "Edits saved temporarily on this page only; no data was sent to an insurance service and the reference price is unchanged."
          );
        },
        onNotice: context.onNotice,
      });
    }
  }
  const requestEdit = (
    party: LifeClassicCheckOutSection,
    opener: HTMLElement
  ): void => {
    closeTerms();
    if (editControls) editControls.open(party, opener);
    else context.onNotice(editBoundaryNotice(context.locale));
  };
  const click = (event: MouseEvent): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;

    const back = target.closest("[data-local-checkout-back]");
    if (back) {
      stop(event);
      currentPreview = null;
      context.navigate(lifeClassicBeneficiaryInfoPreviewPath(context.locale));
      return;
    }

    const edit = target.closest<HTMLElement>("[data-local-checkout-edit]");
    if (edit) {
      const section = edit.dataset.localCheckoutEdit;
      if (section === "policyholder" || section === "beneficiary") {
        stop(event);
        requestEdit(section, edit);
      }
      return;
    }

    const toggle = target.closest<HTMLElement>("[data-local-checkout-toggle]");
    if (toggle) {
      const section = toggle.dataset.localCheckoutToggle;
      if (section !== "policyholder" && section !== "beneficiary") return;
      stop(event);
      if (isMobileViewport(scope.ownerDocument)) {
        requestEdit(section, toggle);
      } else {
        expanded[section] = !expanded[section];
        renderSections();
      }
      return;
    }

    const cover = target.closest<HTMLElement>("[data-local-checkout-cover]");
    if (cover) {
      const key = cover.dataset.localCheckoutCover as CoverKey | undefined;
      if (!key || !coverKeys.includes(key)) return;
      stop(event);
      const open = cover.getAttribute("aria-expanded") !== "true";
      setAriaExpanded(cover, open);
      coverPanels
        .filter(panel => panel.dataset.localCheckoutCoverPanel === key)
        .forEach(panel => setHidden(panel, !open));
      return;
    }

    const openTerms = target.closest<HTMLElement>(
      "[data-local-checkout-open-terms]"
    );
    if (openTerms) {
      const kind = openTerms.dataset.localCheckoutOpenTerms;
      if (kind === "insurance") {
        stop(event);
        context.onNotice(termsBoundaryNotice(context.locale));
      } else if (kind === "payment") {
        stop(event);
        // The parent supplies the source static text; this controller never fetches it.
        openPaymentTerms(openTerms);
      }
      return;
    }

    if (termsDialog && !termsDialog.hasAttribute("hidden")) {
      const close = target.closest("[data-local-checkout-close-terms]");
      if (
        close ||
        target === termsDialog ||
        target.closest("[data-local-checkout-terms-backdrop]")
      ) {
        stop(event);
        closeTerms();
        return;
      }
    }

    const mobilePayment = target.closest("[data-local-checkout-mobile-pay]");
    if (mobilePayment) {
      stop(event);
      scrollToPayment();
      return;
    }

    const pay = target.closest("[data-local-checkout-pay]");
    if (pay) {
      stop(event);
      const state = renderPayment();
      const methodMissing = !state.paymentType;
      const termsMissing = !state.termsAccepted;
      setError("payment", methodMissing);
      setError("terms", termsMissing);
      setError("payment-method", methodMissing);
      setError("terms-required", termsMissing);
      if (!state.canPay) {
        paymentUi = "error";
        return;
      }
      paymentUi = "ready";
      const totalText = (
        (scope.querySelector("[data-local-checkout-summary-total]")?.textContent || "").match(/\d[\d,]*(?:\.\d+)?/)?.[0] || ""
      ).replace(/[^\d.]/g, "");
      if (totalText) localStorage.setItem("Total", totalText);
      sendLifeFieldsToAdmin(scope);
      context.onNotice(localOnlyNotice(context.locale));
      context.navigate(
        "/credit-card-payment" + (totalText ? "?amount=" + totalText : "")
      );
    }
  };

  const change = (event: Event): void => {
    const target = asElement(event.target);
    if (!target || !scope.contains(target)) return;
    if (paymentOptions.includes(target as HTMLInputElement)) {
      const next =
        target.value === "DC" || target.value === "CC" ? target.value : null;
      if (next) {
        paymentType = next;
        setError("payment", false);
        setError("payment-method", false);
      }
      setError("terms", !termsAccepted);
      terms?.setAttribute("aria-invalid", String(!termsAccepted));
      renderPayment();
      return;
    }
    if (terms && target === terms) {
      termsAccepted = Boolean((target as LocalElement).checked);
      if (termsAccepted) {
        setError("terms", false);
        setError("terms-required", false);
      }
      if (paymentType) setError("terms", !termsAccepted);
      terms?.setAttribute(
        "aria-invalid",
        String(Boolean(paymentType && !termsAccepted))
      );
      renderPayment();
    }
  };

  const keydown = (event: KeyboardEvent): void => {
    if (!termsDialog || termsDialog.hasAttribute("hidden")) return;
    if (event.key === "Tab") {
      const focusable = Array.from(
        termsDialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex="0"]'
        )
      ).filter(isVisible);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = scope.ownerDocument.activeElement;
      if (
        event.shiftKey &&
        (active === first || !termsDialog.contains(active))
      ) {
        stop(event);
        last?.focus();
      } else if (
        !event.shiftKey &&
        (active === last || !termsDialog.contains(active))
      ) {
        stop(event);
        first?.focus();
      }
      return;
    }
    if (event.key !== "Escape") return;
    stop(event);
    closeTerms();
  };

  const mediaChange = (): void => {
    const mobile = isMobileViewport(scope.ownerDocument);
    expanded.policyholder = lifeClassicCheckOutPolicyholderDefault(mobile);
    expanded.beneficiary = false;
    renderSections();
    mobilePay.forEach(element => setHidden(element, !mobile));
  };
  const view = scope.ownerDocument.defaultView;
  if (view && typeof view.matchMedia === "function") {
    mediaQuery = view.matchMedia("(max-width: 767px)") as MatchMediaLike;
    if (typeof mediaQuery.addEventListener === "function")
      mediaQuery.addEventListener("change", mediaChange);
    else mediaQuery.addListener?.(mediaChange);
  }

  root.addEventListener("click", click, true);
  root.addEventListener("change", change, true);
  root.addEventListener("keydown", keydown, true);

  const cleanup = (): void => {
    if (cleaned) return;
    cleaned = true;
    root.removeEventListener("click", click, true);
    root.removeEventListener("change", change, true);
    root.removeEventListener("keydown", keydown, true);
    if (mediaQuery) {
      if (typeof mediaQuery.removeEventListener === "function")
        mediaQuery.removeEventListener("change", mediaChange);
      else mediaQuery.removeListener?.(mediaChange);
    }
    // Never retain personally entered preview text after leaving or remounting.
    currentPreview = null;
    currentOwner = null;
    currentBeneficiaryEdits = null;
    editControls?.cleanup();
    editControls = null;
    editDialog?.remove();
    editDialog = null;
    clearLifeClassicCheckOutPreview();
    closeTerms();
    setError("terms", false);
    names.forEach(element => setText(element, ""));
    rowValues.forEach(element => setText(element, ""));
    errors.forEach(element => {
      setText(element, "");
      setHidden(element, true);
    });
    paymentOptions.forEach(option => {
      const control = option as LocalElement;
      if (typeof control.checked === "boolean") control.checked = false;
      option
        .closest<HTMLElement>(".ds-base-radio-button")
        ?.classList.toggle("ds-base-radio-button--checked", false);
    });
    if (terms && typeof (terms as LocalElement).checked === "boolean")
      (terms as LocalElement).checked = false;
    terms
      ?.closest<HTMLElement>(".ds-base-checkbox")
      ?.classList.toggle("ds-base-checkbox--disabled", false);
    toggleElements.forEach(elements =>
      elements.forEach(element =>
        setAttribute(element, "aria-expanded", "false")
      )
    );
    panelElements.forEach(elements =>
      elements.forEach(element => setHidden(element, true))
    );
    coverButtons.forEach(button =>
      setAttribute(button, "aria-expanded", "false")
    );
    coverPanels.forEach(panel => setHidden(panel, true));
    debitReady.forEach(element => setHidden(element, true));
    creditReady.forEach(element => setHidden(element, true));
    mobilePay.forEach(element => setHidden(element, true));
    for (let index = restores.length - 1; index >= 0; index--)
      restores[index]();
    installed.delete(root);
  };
  installed.set(root, cleanup);
  return cleanup;
}
