import callbackSuccessAr from "../products/education/callback-success-ar.html?raw";
import callbackSuccessEn from "../products/education/callback-success-en.html?raw";
import {
  formatProductPhone,
  isCompleteProductPhone,
  sourcePhoneError,
} from "../source-phone-rules";
import "./education.css";

export type EducationLocale = "ar" | "en";

export interface EducationControlsContext {
  locale: EducationLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export type EducationFieldValues = {
  fullName: string;
  phone: string;
  email: string;
  consent: boolean;
};

export type EducationValidation = {
  fullName: boolean;
  phone: boolean;
  email: boolean;
  consent: boolean;
  valid: boolean;
};

export const EDUCATION_ROUTE = "education-insurance";
export const EDUCATION_CALLBACK_ACTION = "request-callback-body";

const FULL_NAME_PATTERN = /^[\p{Script=Latin}\p{Script=Arabic}\s-]+$/u;
const EMAIL_PATTERN =
  /^[A-Za-z0-9](?:[A-Za-z0-9._-]*[A-Za-z0-9])?@[A-Za-z0-9-]+\.[A-Za-z]{2,4}$/;

const COPY = {
  ar: {
    fullNameRequired: "املأ الحقل",
    phoneRequired: "أدخل رقم جوالك",
    consentRequired: "يرجى الموافقة على الشروط للمتابعة",
    quoteBoundary: "معاينة محلية — لم يتم إرسال طلب عرض سعر فعلي",
    callbackBoundary: "معاينة محلية — لم يتم إرسال طلب معاودة اتصال فعلي",
  },
  en: {
    // The public capture did not expose English inline validation values. Native
    // required UI remains available; no unobserved English copy is fabricated.
    fullNameRequired: "",
    phoneRequired: "",
    consentRequired: "",
    quoteBoundary: "Local preview — no quote request was sent",
    callbackBoundary: "Local preview — no callback was sent",
  },
} as const;

const installedRoots = new WeakMap<HTMLElement, () => void>();

type AttributeSnapshot = { present: boolean; value: string | null };

type FieldSnapshot = {
  field: HTMLInputElement;
  disabled: boolean;
  readOnly: boolean;
  value: string;
  checked: boolean;
  type: string;
  inputMode: string;
  required: boolean;
  attributes: Map<string, AttributeSnapshot>;
  onlyPlaceholder: boolean;
  loadingOverlay: boolean;
};

function snapshotAttribute(element: Element, name: string): AttributeSnapshot {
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

function normalizeRoute(route: string): string {
  return route
    .split(/[?#]/, 1)[0]
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(?:ar|en)(?:\/|$)/, "");
}

export function isEducationRoute(route: string): boolean {
  return normalizeRoute(route) === EDUCATION_ROUTE;
}

/** The exact source full-name character rule, kept separate for unit testing. */
export function isEducationFullName(value: string): boolean {
  return value.trim().length > 0 && FULL_NAME_PATTERN.test(value);
}

/** The optional source email rule: empty is valid, non-empty must match exactly. */
export function isEducationEmail(value: string): boolean {
  return value.length === 0 || EMAIL_PATTERN.test(value);
}

/** Source phone rule after removing the optional Qatar prefix and separators. */
export function isEducationPhone(value: string): boolean {
  return isCompleteProductPhone("education", value);
}

export function validateEducationFields(
  values: EducationFieldValues
): EducationValidation {
  const fullName = isEducationFullName(values.fullName);
  const phone = isEducationPhone(values.phone);
  const email = isEducationEmail(values.email);
  const consent = values.consent;
  return {
    fullName,
    phone,
    email,
    consent,
    valid: fullName && phone && email && consent,
  };
}

function educationMain(root: HTMLElement): HTMLElement | null {
  if (root.matches('main[data-product-id="education"]')) return root;
  return root.querySelector<HTMLElement>('main[data-product-id="education"]');
}

function educationForm(main: HTMLElement): HTMLElement | null {
  return main.querySelector<HTMLElement>(
    ".offer-education__form .form-wrapper"
  );
}

function findFields(scope: HTMLElement): {
  fullName: HTMLInputElement | null;
  phone: HTMLInputElement | null;
  email: HTMLInputElement | null;
  consent: HTMLInputElement | null;
} {
  return {
    fullName:
      scope.querySelector<HTMLInputElement>(
        'input[data-local-field="full-name"]'
      ) ?? scope.querySelector<HTMLInputElement>('input[data-test="InputQC"]'),
    phone:
      scope.querySelector<HTMLInputElement>(
        'input[data-local-field="phone"]'
      ) ??
      scope.querySelector<HTMLInputElement>(
        '[data-test="PhoneQC"] input, .ds-base-phone-input input, input[type="tel"]'
      ),
    email:
      scope.querySelector<HTMLInputElement>(
        'input[data-local-field="email"]'
      ) ??
      scope.querySelector<HTMLInputElement>(
        'input[data-test="InputEmailQC-input"]'
      ),
    consent:
      scope.querySelector<HTMLInputElement>(
        'input[data-local-field="consent"]'
      ) ??
      scope.querySelector<HTMLInputElement>('input[data-test="CheckboxQC"]'),
  };
}

function fieldSnapshot(field: HTMLInputElement): FieldSnapshot {
  return {
    field,
    disabled: field.disabled,
    readOnly: field.readOnly,
    value: field.value,
    checked: field.checked,
    type: field.type,
    inputMode: field.inputMode,
    required: field.required,
    attributes: new Map(
      [
        "aria-disabled",
        "aria-invalid",
        "autocomplete",
        "data-local-field",
        "data-private",
        "data-hj-suppress",
        "dir",
        "placeholder",
        "maxlength",
      ].map(name => [name, snapshotAttribute(field, name)])
    ),
    onlyPlaceholder: field.classList.contains(
      "ds-base-input__field--only-placeholder"
    ),
    loadingOverlay: Boolean(
      field
        .closest(".ds-base-input__wrapper")
        ?.classList.contains("ds-base-input__wrapper--loading-overlay")
    ),
  };
}

function prepareField(
  field: HTMLInputElement,
  localField: "full-name" | "phone" | "email" | "consent"
): FieldSnapshot {
  const snapshot = fieldSnapshot(field);
  field.disabled = false;
  field.readOnly = false;
  field.setAttribute("data-local-field", localField);
  field.setAttribute("autocomplete", "off");
  field.setAttribute("data-private", "true");
  field.setAttribute("data-hj-suppress", "");
  field.removeAttribute("aria-disabled");
  field.removeAttribute("aria-invalid");

  if (localField === "phone") {
    // The source locks the country selector to QA/+974 and uses numeric input.
    field.type = "text";
    field.inputMode = "numeric";
    field.dir = "ltr";
    field.required = true;
    if (!field.placeholder.trim()) field.placeholder = "+974 0000 0000";
    field.classList.remove("ds-base-input__field--only-placeholder");
    field
      .closest(".ds-base-input__wrapper")
      ?.classList.remove("ds-base-input__wrapper--loading-overlay");
  } else if (localField === "full-name") {
    field.required = true;
  } else if (localField === "consent") {
    field.required = true;
  }
  return snapshot;
}

function restoreField(snapshot: FieldSnapshot): void {
  const { field } = snapshot;
  field.disabled = snapshot.disabled;
  field.readOnly = snapshot.readOnly;
  field.value = snapshot.value;
  field.checked = snapshot.checked;
  field.type = snapshot.type;
  field.inputMode = snapshot.inputMode;
  field.required = snapshot.required;
  snapshot.attributes.forEach((value, name) =>
    restoreAttribute(field, name, value)
  );
  field.classList.toggle(
    "ds-base-input__field--only-placeholder",
    snapshot.onlyPlaceholder
  );
  field
    .closest(".ds-base-input__wrapper")
    ?.classList.toggle(
      "ds-base-input__wrapper--loading-overlay",
      snapshot.loadingOverlay
    );
}

function formValues(scope: HTMLElement): EducationFieldValues {
  const fields = findFields(scope);
  return {
    fullName: fields.fullName?.value ?? "",
    phone: fields.phone?.value ?? "",
    email: fields.email?.value ?? "",
    consent: fields.consent?.checked ?? false,
  };
}

function baseInput(field: HTMLInputElement): HTMLElement | null {
  return field.closest<HTMLElement>(".ds-base-input");
}

function clearFieldError(field: HTMLInputElement): void {
  field.removeAttribute("aria-invalid");
  field.setCustomValidity("");
  baseInput(field)
    ?.querySelectorAll<HTMLElement>("[data-education-error]")
    .forEach(node => node.remove());
  field
    .closest<HTMLElement>(".ds-base-input")
    ?.querySelector<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.remove("ds-base-input__wrapper--error");
  field
    .closest<HTMLElement>(".ds-base-input")
    ?.querySelector<HTMLElement>(".ds-base-input__label")
    ?.classList.remove("ds-base-input__label--error");
  field
    .closest<HTMLElement>(".ds-base-phone-input")
    ?.classList.remove("ds-base-phone-input--error");
}

function clearValidation(
  fields: ReturnType<typeof findFields>,
  consentErrorHost: HTMLElement | null
): void {
  [fields.fullName, fields.phone, fields.email, fields.consent]
    .filter((field): field is HTMLInputElement => Boolean(field))
    .forEach(clearFieldError);
  consentErrorHost
    ?.querySelectorAll<HTMLElement>("[data-education-error]")
    .forEach(node => node.remove());
}

function showFieldError(
  field: HTMLInputElement,
  message: string,
  document: Document
): void {
  field.setAttribute("aria-invalid", "true");
  if (message) field.setCustomValidity(message);
  const component = field.closest<HTMLElement>(".ds-base-phone-input");
  const base = baseInput(field);
  const wrapper = base?.querySelector<HTMLElement>(".ds-base-input__wrapper");
  const label = base?.querySelector<HTMLElement>(".ds-base-input__label");
  wrapper?.classList.add("ds-base-input__wrapper--error");
  label?.classList.add("ds-base-input__label--error");
  component?.classList.add("ds-base-phone-input--error");
  if (!message || !base) return;
  const list = document.createElement("ul");
  list.className = "ds-errors-list text-small-regular";
  list.dataset.educationError = "true";
  const item = document.createElement("li");
  item.className = "ds-errors-list__item";
  item.textContent = message;
  list.append(item);
  base.append(list);
}

function showConsentError(
  field: HTMLInputElement,
  host: HTMLElement | null,
  message: string,
  document: Document
): void {
  field.setAttribute("aria-invalid", "true");
  if (message) field.setCustomValidity(message);
  if (!host || !message) return;
  const error = document.createElement("span");
  error.className = "form-wrapper__buttons-text-error text-small-regular";
  error.dataset.educationError = "true";
  error.textContent = message;
  host.prepend(error);
}

function renderValidation(
  scope: HTMLElement,
  locale: EducationLocale,
  callbackVariant: boolean
): EducationValidation {
  const fields = findFields(scope);
  const values = formValues(scope);
  const validation = validateEducationFields({
    ...values,
    // The callback source omits email; no email is validated in that variant.
    email: callbackVariant ? "" : values.email,
  });
  const document = scope.ownerDocument;
  const consentField = fields.consent;
  const consentHost = consentField
    ? consentField.closest<HTMLElement>(".form-wrapper__buttons")
    : null;
  clearValidation(fields, consentHost);
  const messages = COPY[locale];
  if (!validation.fullName && fields.fullName)
    showFieldError(
      fields.fullName,
      values.fullName.trim() ? "" : messages.fullNameRequired,
      document
    );
  if (!validation.phone && fields.phone)
    showFieldError(
      fields.phone,
      values.phone.trim()
        ? locale === "ar"
          ? sourcePhoneError("education", locale, values.phone)
          : ""
        : messages.phoneRequired,
      document
    );
  if (!validation.email && fields.email)
    showFieldError(fields.email, "", document);
  if (!validation.consent && consentField)
    showConsentError(
      consentField,
      consentHost,
      messages.consentRequired,
      document
    );
  return validation;
}

function focusFirstInvalid(
  scope: HTMLElement,
  validation: EducationValidation
): void {
  const fields = findFields(scope);
  const first = !validation.fullName
    ? fields.fullName
    : !validation.phone
      ? fields.phone
      : !validation.email
        ? fields.email
        : !validation.consent
          ? fields.consent
          : null;
  first?.focus({ preventScroll: true });
}

function setPrivatePreviewField(field: HTMLInputElement): void {
  field.disabled = false;
  field.readOnly = false;
  field.autocomplete = "off";
  field.dataset.private = "true";
  field.dataset.hjSuppress = "";
  field.removeAttribute("aria-disabled");
}

function callbackFormFrom(
  sourceForm: HTMLElement,
  locale: EducationLocale
): HTMLElement {
  const callbackForm = sourceForm.cloneNode(true) as HTMLElement;
  callbackForm.dataset.localState = "callback-form";
  callbackForm.dataset.localCallbackForm = "true";
  const emailComponent = callbackForm.querySelector<HTMLElement>(
    '[data-test="InputEmailQC"], .ds-input-email'
  );
  emailComponent?.remove();
  const title = callbackForm.querySelector<HTMLElement>(
    ".form-wrapper__header"
  );
  if (title) {
    title.textContent = "";
    title.dataset.copyKey = "callback_popup.heading";
  }
  const consent = callbackForm.querySelector<HTMLInputElement>(
    'input[data-local-field="consent"], input[data-test="CheckboxQC"]'
  );
  if (consent) {
    const previousId = consent.id;
    consent.id = `education-callback-consent-${locale}`;
    consent.checked = false;
    consent.disabled = false;
    consent.removeAttribute("aria-disabled");
    consent.dataset.localField = "consent";
    const label = Array.from(
      callbackForm.querySelectorAll<HTMLLabelElement>("label")
    ).find(candidate => candidate.htmlFor === previousId);
    label?.setAttribute("for", consent.id);
  }
  const submit = callbackForm.querySelector<HTMLButtonElement>(
    'button[data-local-action="quote"]'
  );
  if (submit) {
    submit.dataset.localAction = "callback-submit";
    submit.setAttribute("aria-label", "qic.common.send.button");
    submit.querySelector(".ds-base-button__content-inner")?.replaceChildren();
  }
  callbackForm.querySelectorAll<HTMLInputElement>("input").forEach(field => {
    field.value = "";
    field.checked = false;
    setPrivatePreviewField(field);
    field.removeAttribute("aria-invalid");
  });
  const phone = findFields(callbackForm).phone;
  if (phone) {
    phone.type = "text";
    phone.inputMode = "numeric";
    phone.dir = "ltr";
    phone.required = true;
    phone.placeholder = phone.placeholder.trim()
      ? phone.placeholder
      : "+974 0000 0000";
  }
  return callbackForm;
}

const INLINE_SUCCESS_COPY = {
  ar: {
    heading: "تم إرسال طلب معاودة الاتصال",
    subheading: "سنعاود الاتصال بك خلال يوم عمل واحد",
    close: "إغلاق",
  },
  en: {
    heading: "Callback request sent",
    subheading: "Our operators will contact you within a business day",
    close: "Close",
  },
} as const;
const INLINE_CHECK_PATH =
  "M18.2071 7.29289C18.5976 7.68342 18.5976 8.31658 18.2071 8.70711L11.2071 15.7071C10.8166 16.0976 10.1834 16.0976 9.79289 15.7071L5.79289 11.7071C5.40237 11.3166 5.40237 10.6834 5.79289 10.2929C6.18342 9.90237 6.81658 9.90237 7.20711 10.2929L10.5 13.5858L16.7929 7.29289C17.1834 6.90237 17.8166 6.90237 18.2071 7.29289Z";
/** In-place success state of the source EducationForm (same card as the popup). */
function inlineSuccessMarkup(locale: EducationLocale): string {
  const copy = INLINE_SUCCESS_COPY[locale];
  return (
    '<div class="education-form grid-group-small" data-v-0f9a3768="" data-local-state="inline-success">' +
    '<div class="education-form__state-icon education-form__state-icon--success" data-v-0f9a3768="">' +
    '<svg aria-hidden="true" data-v-0f9a3768="" fill="none" height="24" style="display:inline-block;min-width:24px;min-height:24px;color:var(--colorIcnSrfSuccessGreen);" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg">' +
    `<path clip-rule="evenodd" d="${INLINE_CHECK_PATH}" fill="currentColor" fill-rule="evenodd"></path></svg></div>` +
    '<div class="education-form__body" data-v-0f9a3768="">' +
    `<div class="education-form__header heading-3" data-v-0f9a3768="">${copy.heading}</div>` +
    `<div class="education-form__subheader text-regular" data-v-0f9a3768="">${copy.subheading}</div></div>` +
    '<div class="education-form__buttons" data-v-0f9a3768="">' +
    '<button class="ds-base-button ds-base-button--medium ds-base-button--outline text-medium education-form__button" data-local-action="education-inline-close" data-v-94fa2a1c="" data-v-0f9a3768="" type="button">' +
    `<div class="ds-base-button__content" data-v-94fa2a1c=""><span class="ds-base-button__content-inner" data-v-94fa2a1c="">${copy.close}</span></div></button></div></div>`
  );
}
function successFragment(
  document: Document,
  locale: EducationLocale,
  boundary: string
): HTMLElement {
  const template = document.createElement("template");
  template.innerHTML = (
    locale === "ar" ? callbackSuccessAr : callbackSuccessEn
  ).trim();
  const success = template.content.firstElementChild as HTMLElement;
  const close = success.querySelector<HTMLButtonElement>(
    '[data-local-action="close"]'
  );
  close?.removeAttribute("aria-disabled");
  close?.setAttribute("aria-label", "qic.close.button");
  if (close) close.disabled = false;
  const note = document.createElement("p");
  note.className = "education-local-notice text-small-regular";
  note.dataset.sourcePreviewNote = "true";
  note.setAttribute("role", "status");
  note.textContent = boundary;
  success.querySelector(".education-form__body")?.append(note);
  return success;
}

function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), a[href], [tabindex="0"]'
    )
  ).filter(element => element.getClientRects().length > 0);
}

/**
 * Install the public EducationForm boundary locally.
 *
 * The source has one quote-entry form and a CustomerCare callback variant. This
 * adapter enables only ordinary preview fields, validates the published rules,
 * keeps QA/+974 locked, and never navigates, stores, submits, or calls a lead
 * service. The callback success skeleton retains the source i18n keys and adds
 * an explicit local no-request notice.
 */
export function installEducationControls(
  root: HTMLElement,
  context: EducationControlsContext
): () => void {
  installedRoots.get(root)?.();
  if (!isEducationRoute(context.route)) return () => {};
  const main = educationMain(root);
  const form = main ? educationForm(main) : null;
  if (!main || !form) return () => {};

  const fields = findFields(form);
  const fieldEntries: Array<
    [HTMLInputElement | null, "full-name" | "phone" | "email" | "consent"]
  > = [
    [fields.fullName, "full-name"],
    [fields.phone, "phone"],
    [fields.email, "email"],
    [fields.consent, "consent"],
  ];
  const fieldSnapshots = fieldEntries
    .filter((entry): entry is [HTMLInputElement, (typeof entry)[1]] =>
      Boolean(entry[0])
    )
    .map(([field, localField]) => prepareField(field, localField));
  const listenerRemovals: Array<() => void> = [];
  const validationHosts = [
    fields.fullName,
    fields.phone,
    fields.email,
    fields.consent,
  ].filter((field): field is HTMLInputElement => Boolean(field));
  validationHosts.forEach(field => {
    const clear = () => clearFieldError(field);
    field.addEventListener("input", clear, true);
    field.addEventListener("change", clear, true);
    listenerRemovals.push(() => {
      field.removeEventListener("input", clear, true);
      field.removeEventListener("change", clear, true);
    });
  });
  if (fields.phone) {
    const phone = fields.phone;
    const onBlur = () => {
      phone.value = formatProductPhone("education", phone.value);
    };
    phone.addEventListener("blur", onBlur, true);
    listenerRemovals.push(() =>
      phone.removeEventListener("blur", onBlur, true)
    );
  }

  let popup: HTMLElement | null = null;
  let popupTrigger: HTMLElement | null = null;
  let previousBodyOverflow = "";

  const closePopup = () => {
    if (!popup) return;
    popup.remove();
    popup = null;
    const body = main.ownerDocument.body;
    if (body) body.style.overflow = previousBodyOverflow;
    popupTrigger?.focus({ preventScroll: true });
    popupTrigger = null;
  };

  let inlineSuccess: HTMLElement | null = null;
  let inlineHidden: HTMLElement | null = null;
  let inlineHiddenDisplay = "";
  const closeInlineSuccess = () => {
    inlineSuccess?.remove();
    inlineSuccess = null;
    if (inlineHidden) inlineHidden.style.display = inlineHiddenDisplay;
    inlineHidden = null;
    validationHosts.forEach(clearFieldError);
    // The values are local only; they are dropped when the card is closed.
    for (const field of [fields.fullName, fields.phone, fields.email]) {
      if (field) field.value = "";
    }
  };
  const showInlineSuccess = () => {
    const view = form.querySelector<HTMLElement>(":scope > .grid-group-small");
    if (!view || inlineSuccess) return;
    const template = form.ownerDocument.createElement("template");
    template.innerHTML = inlineSuccessMarkup(context.locale);
    const node = template.content.firstElementChild as HTMLElement | null;
    if (!node) return;
    node.setAttribute("dir", context.locale === "ar" ? "rtl" : "ltr");
    const note = form.ownerDocument.createElement("p");
    note.className = "education-local-notice text-small-regular";
    note.dataset.sourcePreviewNote = "true";
    note.setAttribute("role", "status");
    note.textContent = COPY[context.locale].quoteBoundary;
    node.querySelector(".education-form__body")?.append(note);
    inlineHidden = view;
    inlineHiddenDisplay = view.style.display;
    view.style.display = "none";
    view.parentElement?.insertBefore(node, view.nextSibling);
    inlineSuccess = node;
    const close = node.querySelector<HTMLButtonElement>(
      'button[data-local-action="education-inline-close"]'
    );
    close?.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      closeInlineSuccess();
    });
  };
  const openPopup = (trigger: HTMLElement) => {
    closePopup();
    const document = main.ownerDocument;
    const wrapper = document.createElement("div");
    wrapper.className = "education-local-popup ds-modal";
    wrapper.dataset.educationCallbackPopup = "true";
    wrapper.dataset.localState = "callback-form";
    wrapper.dir = context.locale === "ar" ? "rtl" : "ltr";
    wrapper.lang = context.locale;
    wrapper.setAttribute("role", "dialog");
    wrapper.setAttribute("aria-modal", "true");
    const backdrop = document.createElement("div");
    backdrop.className = "education-local-popup__backdrop ds-modal__backdrop";
    backdrop.dataset.localAction = "close";
    const inner = document.createElement("div");
    inner.className = "education-local-popup__inner ds-modal__root";
    inner.tabIndex = -1;
    const content = document.createElement("div");
    content.className = "education-local-popup__content ds-modal__content";
    content.append(callbackFormFrom(form, context.locale));
    const closeButton = document.createElement("button");
    closeButton.className = "education-local-popup__close ds-modal__close-btn";
    closeButton.type = "button";
    closeButton.dataset.localAction = "close";
    closeButton.setAttribute("aria-label", "qic.close.button");
    closeButton.textContent = "×";
    inner.append(content, closeButton);
    wrapper.append(backdrop, inner);
    popupTrigger = trigger;
    popup = wrapper;
    previousBodyOverflow = document.body?.style.overflow ?? "";
    if (document.body) document.body.style.overflow = "hidden";
    main.append(wrapper);
    inner.focus({ preventScroll: true });
  };

  const handlePopupClick = (event: MouseEvent) => {
    if (!popup) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const close = target.closest<HTMLElement>('[data-local-action="close"]');
    if (close && popup.contains(close)) {
      event.preventDefault();
      event.stopPropagation();
      closePopup();
      return;
    }
    const submit = target.closest<HTMLElement>(
      '[data-local-action="callback-submit"]'
    );
    if (!submit || !popup.contains(submit)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const callbackForm = popup.querySelector<HTMLElement>(
      '[data-local-callback-form="true"]'
    );
    if (!callbackForm) return;
    const validation = renderValidation(callbackForm, context.locale, true);
    if (!validation.valid) {
      focusFirstInvalid(callbackForm, validation);
      return;
    }
    const success = successFragment(
      popup.ownerDocument,
      context.locale,
      COPY[context.locale].callbackBoundary
    );
    popup.dataset.localState = "success";
    popup
      .querySelector<HTMLElement>(".education-local-popup__content")
      ?.replaceChildren(success);
    context.onNotice(COPY[context.locale].callbackBoundary);
    success
      .querySelector<HTMLButtonElement>('[data-local-action="close"]')
      ?.focus({ preventScroll: true });
  };

  const handlePopupKeydown = (event: KeyboardEvent) => {
    if (!popup) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closePopup();
      return;
    }
    if (event.key !== "Tab") return;
    const focusable = focusableIn(popup);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && event.target === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && event.target === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleClick = (event: MouseEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || !main.contains(target)) return;
    const callbackTrigger = target.closest<HTMLElement>(
      `[data-auto-test="${EDUCATION_CALLBACK_ACTION}"]`
    );
    if (callbackTrigger && main.contains(callbackTrigger)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      openPopup(callbackTrigger);
      return;
    }
    const action = target.closest<HTMLElement>(
      'button[data-local-action="quote"]'
    );
    if (!action || !main.contains(action)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    if (action.closest(".education__benefits-button-wrapper")) {
      form.scrollIntoView?.({ behavior: "smooth", block: "center" });
      fields.fullName?.focus({ preventScroll: false });
      return;
    }
    const validation = renderValidation(form, context.locale, false);
    if (!validation.valid) {
      focusFirstInvalid(form, validation);
      return;
    }
    showInlineSuccess();
  };

  const handleSubmit = (event: SubmitEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLFormElement) || !main.contains(target)) return;
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    const validation = renderValidation(form, context.locale, false);
    if (!validation.valid) focusFirstInvalid(form, validation);
    else showInlineSuccess();
  };

  main.addEventListener("click", handleClick, true);
  main.addEventListener("submit", handleSubmit, true);
  main.addEventListener("click", handlePopupClick, true);
  main.addEventListener("keydown", handlePopupKeydown, true);
  listenerRemovals.push(() =>
    main.removeEventListener("click", handleClick, true)
  );
  listenerRemovals.push(() =>
    main.removeEventListener("submit", handleSubmit, true)
  );
  listenerRemovals.push(() =>
    main.removeEventListener("click", handlePopupClick, true)
  );
  listenerRemovals.push(() =>
    main.removeEventListener("keydown", handlePopupKeydown, true)
  );

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    listenerRemovals.forEach(remove => remove());
    closePopup();
    closeInlineSuccess();
    fieldSnapshots.forEach(restoreField);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);
  void context.navigate;
  return cleanup;
}
