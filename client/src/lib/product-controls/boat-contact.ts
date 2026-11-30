export type BoatContactLocale = "ar" | "en";

export type BoatContactValues = Record<string, string>;

export interface BoatContactOptions {
  locale: BoatContactLocale;
  initialValues?: Record<string, string>;
  onValid: (values: BoatContactValues) => void;
  onNotice: (text: string) => void;
}

const CONTACT_FORM_SELECTOR = "form.boxForm_step8";
const EMAIL_FIELD_SELECTOR =
  'input[data-local-boat-field="email"], input[name="email"]';
const PROMO_ROOT_SELECTOR =
  '.promocodeApplyInput[data-local-boat-field="promo"], .promocodeApplyInput.contact-form__promocode';
const ERROR_SCOPE_ATTRIBUTE = "data-v-78b5afd8";
const EMAIL_MASK_LENGTH = 100;
const PROMO_MASK_LENGTH = 12;

const EMAIL_MASK_CHARACTER = /[a-zA-Z0-9_\-@.+]/;
const EMAIL_VALIDATION_PATTERN =
  /^(?:[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*|"(?:[^"\\]|\\.)+")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}|\[(?:[^\]])+\])$/i;

const COPY: Record<
  BoatContactLocale,
  {
    invalid: string;
    promoUnavailable: string;
  }
> = {
  ar: {
    invalid: "إدخال غير صحيح",
    promoUnavailable:
      "لا يمكن التحقق من الرمز الترويجي محلياً؛ لم تتغير حالة الرمز أو الخصم.",
  },
  en: {
    invalid: "Invalid input",
    promoUnavailable:
      "Promo-code verification is unavailable locally; no code status or discount changed.",
  },
};

const installedForms = new WeakMap<HTMLFormElement, () => void>();

/** The source UserContactsForm email mask: 100 ASCII mask slots. */
export function maskBoatContactEmail(value: string): string {
  return Array.from(value)
    .filter(character => EMAIL_MASK_CHARACTER.test(character))
    .slice(0, EMAIL_MASK_LENGTH)
    .join("");
}

/** Source trim behavior followed by its submit normalization. */
export function normalizeBoatContactEmail(value: string): string {
  return maskBoatContactEmail(value)
    .trim()
    .toLowerCase()
    .replaceAll("+", "%2b");
}

/** The source email validator applied after the 100-slot mask and trim. */
export function isBoatContactEmailValid(value: string): boolean {
  const normalized = maskBoatContactEmail(value).trim();
  return normalized.length > 0 && EMAIL_VALIDATION_PATTERN.test(normalized);
}

/** The source PromoInputWithApply X×12 mask preserves twelve entered slots. */
export function maskBoatContactPromo(value: string): string {
  return Array.from(value).slice(0, PROMO_MASK_LENGTH).join("");
}

export const boatContactEmailEdit = maskBoatContactEmail;
export const boatContactEmailValid = isBoatContactEmailValid;
export const boatContactPromoEdit = maskBoatContactPromo;
export const emailMask = maskBoatContactEmail;
export const promoMask = maskBoatContactPromo;

function findContactForm(root: HTMLElement): HTMLFormElement | null {
  if (root.matches(CONTACT_FORM_SELECTOR)) return root as HTMLFormElement;
  return root.querySelector<HTMLFormElement>(CONTACT_FORM_SELECTOR);
}

function decodeSourceEmail(value: string): string {
  return value.replaceAll("%2b", "+");
}

function setSelection(input: HTMLInputElement, caret: number): void {
  try {
    const next = Math.max(0, Math.min(caret, input.value.length));
    input.setSelectionRange(next, next);
  } catch {
    // Selection APIs are unavailable in a few non-browser test doubles.
  }
}

function sourceAttributeSnapshot(
  element: Element,
  name: string
): { present: boolean; value: string | null } {
  return {
    present: element.hasAttribute(name),
    value: element.getAttribute(name),
  };
}

function restoreAttribute(
  element: Element,
  name: string,
  snapshot: { present: boolean; value: string | null }
): void {
  if (snapshot.present) element.setAttribute(name, snapshot.value ?? "");
  else element.removeAttribute(name);
}

function addPrivateInputAttributes(input: HTMLInputElement): void {
  input.setAttribute("data-private", "true");
  input.setAttribute("data-hj-suppress", "");
  input.setAttribute("autocomplete", "off");
}

function inputForField(
  form: HTMLFormElement,
  key: "email" | "promo"
): HTMLInputElement | null {
  return form.querySelector<HTMLInputElement>(
    `input[data-local-boat-field="${key}"]`
  );
}

function createPromoInput(document: Document, label: string): HTMLElement {
  const section = document.createElement("div");
  section.className = "promocodeApplyInput__input";
  section.setAttribute("data-local-boat-promo-expanded", "true");
  section.innerHTML = `<div class="promocodeApplyInput__wrapper-input"><div class="placeholder-container"><input class="mainInp" type="text" placeholder=" " autocomplete="off" name="promocode" data-local-boat-field="promo" data-private="true" data-hj-suppress="" value=""><label>${label}</label><div><button class="clearInput" type="button" tabindex="-1" hidden></button></div><div class="error-input-message" ${ERROR_SCOPE_ATTRIBUTE}="" hidden></div></div></div>`;
  return section;
}

function createPromoApplyButton(
  document: Document,
  label: string
): HTMLButtonElement {
  const button = document.createElement("button");
  button.className = "promocodeApplyInput__btn";
  button.type = "button";
  button.setAttribute("data-local-boat-promo-apply", "true");
  button.textContent = ` ${label} `;
  return button;
}

/**
 * Install only the native contact form. The shared boat shell, help popup,
 * phone field, route owner, and flow RAM remain outside this controller.
 */
export function installBoatContact(
  root: HTMLElement,
  options: BoatContactOptions
): () => void {
  const form = findContactForm(root);
  if (!form) return () => {};

  const existing = installedForms.get(form);
  if (existing) existing();

  const document = form.ownerDocument;
  const email = form.querySelector<HTMLInputElement>(EMAIL_FIELD_SELECTOR);
  const promoRoot = form.querySelector<HTMLElement>(PROMO_ROOT_SELECTOR);
  const acceptance = form.querySelector<HTMLInputElement>("#acceptCheck");
  const proceed = form.querySelector<HTMLButtonElement>(
    "[data-local-boat-proceed], button.btn"
  );
  const emailField = email?.closest<HTMLElement>(".placeholder-container");
  const emailError = emailField?.querySelector<HTMLElement>(
    ".error-input-message"
  );
  if (!email || !promoRoot || !acceptance || !proceed || !emailField) {
    return () => {};
  }

  const originalMarkup = form.innerHTML;
  const originalAttributes = Array.from(form.attributes).map(attribute => ({
    name: attribute.name,
    value: attribute.value,
  }));
  const originalEmailAttributes = new Map(
    ["data-private", "data-hj-suppress", "autocomplete"].map(
      name => [name, sourceAttributeSnapshot(email, name)] as const
    )
  );
  const originalPromoAttributes = new Map(
    Array.from(
      promoRoot.querySelectorAll<HTMLInputElement>(
        'input[data-local-boat-field="promo"]'
      )
    ).map(input => [
      input,
      new Map(
        ["data-private", "data-hj-suppress", "autocomplete"].map(
          name => [name, sourceAttributeSnapshot(input, name)] as const
        )
      ),
    ])
  );

  let emailValue = maskBoatContactEmail(
    decodeSourceEmail(options.initialValues?.email ?? email.value)
  ).trim();
  let promoValue = maskBoatContactPromo(
    options.initialValues?.promo ??
      options.initialValues?.promocode ??
      inputForField(form, "promo")?.value ??
      ""
  );
  let promoExpanded = Boolean(
    promoRoot.querySelector<HTMLElement>(".promocodeApplyInput__input")
  );
  let emailTouched = false;
  let emailFocused = false;
  let promoFocused = false;
  let disposed = false;
  let onValid = options.onValid;
  let onNotice = options.onNotice;

  email.disabled = false;
  acceptance.disabled = false;
  addPrivateInputAttributes(email);
  const initialPromoInput = inputForField(form, "promo");
  if (initialPromoInput) addPrivateInputAttributes(initialPromoInput);
  if (!acceptance.hasAttribute("checked") && !acceptance.checked) {
    acceptance.checked = true;
    acceptance.defaultChecked = true;
  }

  const currentPromoSection = (): HTMLElement | null =>
    promoRoot.querySelector<HTMLElement>(".promocodeApplyInput__input");

  const currentPromoInput = (): HTMLInputElement | null =>
    inputForField(form, "promo");

  const renderEmail = (): void => {
    email.value = emailValue;
    const valid = isBoatContactEmailValid(emailValue);
    const invalid = emailTouched && !valid;
    email.classList.toggle("acceptInp", valid);
    emailField.classList.toggle("error", invalid);
    email.setAttribute("aria-invalid", String(invalid));
    if (emailError) {
      emailError.hidden = !invalid;
      emailError.textContent = invalid ? COPY[options.locale].invalid : "";
      if (invalid && emailError.id)
        email.setAttribute("aria-describedby", emailError.id);
      else email.removeAttribute("aria-describedby");
    }
    const clear =
      emailField.querySelector<HTMLButtonElement>("button.clearInput");
    if (clear) clear.hidden = !emailFocused || emailValue.length === 0;
  };

  const renderPromo = (): void => {
    const input = currentPromoInput();
    if (!input) return;
    input.value = promoValue;
    addPrivateInputAttributes(input);
    const field = input.closest<HTMLElement>(".placeholder-container");
    const clear = field?.querySelector<HTMLButtonElement>("button.clearInput");
    if (clear) clear.hidden = !promoFocused || promoValue.length === 0;
    const wrapper = input.closest<HTMLElement>(
      ".promocodeApplyInput__wrapper-input"
    );
    if (!wrapper) return;
    let apply = wrapper.querySelector<HTMLButtonElement>(
      "[data-local-boat-promo-apply]"
    );
    if (promoValue.length > 0 && !apply) {
      apply = createPromoApplyButton(
        document,
        options.locale === "ar" ? "تفعيل" : "Apply"
      );
      wrapper.append(apply);
    } else if (promoValue.length === 0) {
      apply?.remove();
    }
  };

  const render = (): void => {
    renderEmail();
    if (promoExpanded) renderPromo();
  };

  const expandPromo = (): void => {
    if (disposed || promoExpanded) return;
    promoExpanded = true;
    const section = createPromoInput(
      document,
      options.locale === "ar" ? "الرمز الترويجي" : "Promo Code"
    );
    promoRoot.append(section);
    promoRoot
      .querySelector<HTMLElement>(".promocodeApplyInput__icon")
      ?.classList.add("promocodeApplyInput__icon_show");
    renderPromo();
  };

  const collapsePromo = (): void => {
    if (disposed || !promoExpanded) return;
    promoExpanded = false;
    promoFocused = false;
    promoRoot
      .querySelector<HTMLElement>(".promocodeApplyInput__icon")
      ?.classList.remove("promocodeApplyInput__icon_show");
    currentPromoSection()?.remove();
  };

  const togglePromo = (): void => {
    if (promoExpanded) collapsePromo();
    else expandPromo();
  };

  const clearField = (input: HTMLInputElement): void => {
    if (input === email) {
      emailValue = "";
      renderEmail();
      return;
    }
    if (input === currentPromoInput()) {
      promoValue = "";
      renderPromo();
    }
  };

  const submitLocally = (): void => {
    if (disposed) return;
    emailTouched = true;
    emailValue = maskBoatContactEmail(email.value).trim();
    renderEmail();
    // The source validates email only. The acceptance checkbox is retained as
    // UI state and is intentionally absent from this local values payload.
    if (!isBoatContactEmailValid(emailValue)) return;
    const values: BoatContactValues = {
      email: normalizeBoatContactEmail(emailValue),
      promo: promoValue,
    };
    onValid(values);
  };

  const onInput = (event: Event): void => {
    if (disposed || !(event.target instanceof HTMLInputElement)) return;
    if (event.target === email) {
      const raw = event.target.value;
      const caret = event.target.selectionStart ?? raw.length;
      emailValue = maskBoatContactEmail(raw);
      emailTouched = false;
      renderEmail();
      setSelection(email, maskBoatContactEmail(raw.slice(0, caret)).length);
      return;
    }
    if (event.target === currentPromoInput()) {
      promoValue = maskBoatContactPromo(event.target.value);
      renderPromo();
      const raw = event.target.value;
      const caret = event.target.selectionStart ?? raw.length;
      setSelection(
        event.target,
        maskBoatContactPromo(raw.slice(0, caret)).length
      );
    }
  };

  const onChange = (event: Event): void => {
    if (disposed || !(event.target instanceof HTMLInputElement)) return;
    if (event.target === email || event.target === currentPromoInput())
      onInput(event);
  };

  const onFocus = (event: FocusEvent): void => {
    if (!(event.target instanceof HTMLInputElement)) return;
    if (event.target === email) {
      emailFocused = true;
      renderEmail();
    } else if (event.target === currentPromoInput()) {
      promoFocused = true;
      renderPromo();
    }
  };

  const onBlur = (event: FocusEvent): void => {
    if (!(event.target instanceof HTMLInputElement)) return;
    if (event.target === email) {
      emailFocused = false;
      emailValue = maskBoatContactEmail(event.target.value).trim();
      emailTouched = true;
      renderEmail();
    } else if (event.target === currentPromoInput()) {
      promoFocused = false;
      promoValue = maskBoatContactPromo(event.target.value);
      renderPromo();
    }
  };

  const onMouseDown = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const clear = event.target.closest<HTMLButtonElement>("button.clearInput");
    if (!clear || !form.contains(clear)) return;
    event.preventDefault();
    event.stopPropagation();
  };

  const onClick = (event: MouseEvent): void => {
    if (disposed || !(event.target instanceof Element)) return;
    const title = event.target.closest<HTMLElement>(
      ".promocodeApplyInput__title"
    );
    if (title && promoRoot.contains(title)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      togglePromo();
      return;
    }
    const clear = event.target.closest<HTMLButtonElement>("button.clearInput");
    if (clear && form.contains(clear)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      const input = clear
        .closest<HTMLElement>(".placeholder-container")
        ?.querySelector<HTMLInputElement>("input");
      if (input) clearField(input);
      return;
    }
    const apply = event.target.closest<HTMLButtonElement>(
      "[data-local-boat-promo-apply]"
    );
    if (apply && form.contains(apply)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      if (promoValue.length > 0)
        onNotice(COPY[options.locale].promoUnavailable);
      return;
    }
    const button = event.target.closest<HTMLButtonElement>(
      "[data-local-boat-proceed], button.btn"
    );
    if (button && button === proceed) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      submitLocally();
    }
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (disposed || event.isComposing) return;
    if (
      (event.key === "Enter" || event.key === " ") &&
      event.target instanceof Element &&
      event.target.closest(".promocodeApplyInput__title")
    ) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      togglePromo();
      return;
    }
    if (event.key !== "Enter") return;
    if (event.target === email || event.target === currentPromoInput()) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      submitLocally();
    }
  };

  const onSubmit = (event: SubmitEvent): void => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
    submitLocally();
  };

  form.addEventListener("input", onInput);
  form.addEventListener("change", onChange);
  form.addEventListener("focus", onFocus, true);
  form.addEventListener("blur", onBlur, true);
  form.addEventListener("mousedown", onMouseDown, true);
  form.addEventListener("click", onClick, true);
  form.addEventListener("keydown", onKeyDown, true);
  form.addEventListener("submit", onSubmit, true);

  email.value = emailValue;
  if (promoExpanded) renderPromo();
  renderEmail();

  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    form.removeEventListener("input", onInput);
    form.removeEventListener("change", onChange);
    form.removeEventListener("focus", onFocus, true);
    form.removeEventListener("blur", onBlur, true);
    form.removeEventListener("mousedown", onMouseDown, true);
    form.removeEventListener("click", onClick, true);
    form.removeEventListener("keydown", onKeyDown, true);
    form.removeEventListener("submit", onSubmit, true);
    form.innerHTML = originalMarkup;
    for (const attribute of Array.from(form.attributes))
      form.removeAttribute(attribute.name);
    for (const attribute of originalAttributes)
      form.setAttribute(attribute.name, attribute.value);
    for (const [name, snapshot] of originalEmailAttributes)
      restoreAttribute(email, name, snapshot);
    for (const [input, attributes] of originalPromoAttributes)
      for (const [name, snapshot] of attributes)
        restoreAttribute(input, name, snapshot);
    installedForms.delete(form);
    emailValue = "";
    promoValue = "";
    onValid = () => {};
    onNotice = () => {};
  };

  installedForms.set(form, dispose);
  return dispose;
}

export const BOAT_CONTACT_CONTRACT = {
  formSelector: CONTACT_FORM_SELECTOR,
  emailField: "email",
  promoField: "promo",
  emailMaskSlots: EMAIL_MASK_LENGTH,
  promoMaskSlots: PROMO_MASK_LENGTH,
  acceptance: {
    id: "acceptCheck",
    defaultChecked: true,
    sourceIsUiStateOnly: true,
  },
  sourceDeltas: [
    "data-local-boat-field hooks on email and promo inputs",
    "data-local-boat-proceed on the native Proceed button",
    "data-private/data-hj-suppress on email and promo inputs",
    "promo Apply reports unavailable local validation without asserting a result",
    "email callback normalization lowercases and encodes plus as %2b",
  ],
} as const;
