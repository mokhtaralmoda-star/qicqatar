import type { AccidentsControlContext } from "./accidents";
import { saveAccidentsContacts } from "./accidents-flow-session";
import {
  accidentsContactsNormalizeDigits,
  accidentsContactsPhoneEdit,
  accidentsContactsPhoneFormat,
  accidentsContactsPhonePlaceholder,
  accidentsContactsPhoneValid,
} from "./accidents-contacts-phone";
export {
  accidentsContactsNormalizeDigits,
  accidentsContactsPhoneEdit,
  accidentsContactsPhoneFormat,
  accidentsContactsPhoneValid,
} from "./accidents-contacts-phone";

/** The contacts page owns source-derived masks and a local RAM handoff only; never provider, storage, or network state. */
export type AccidentsContactsCountry = {
  iso: string;
  code: string;
  name: string;
};

export type AccidentsContactsPhoneEdit = {
  value: string;
  caret: number;
};

const fieldCopy = {
  ar: { required: "املأ الحقل", invalid: "صيغة غير صالحة" },
  en: { required: "Fill in the field", invalid: "Invalid format" },
} as const;

export function accidentsContactsPlansPath(locale: "ar" | "en"): string {
  return `/${locale}/personal-accident-insurance/payment-select-plan`;
}

const promoBoundaryCopy = {
  ar: "لم يتم ربط التحقق من الرمز الترويجي؛ لم يحدث خصم أو انتقال.",
  en: "Promo-code verification is not connected; no discount or transition occurred.",
} as const;

const emailPattern =
  /^(?:[A-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-z0-9!#$%&'*+/=?^_`{|}~-]+)*|"(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21\x23-\x5b\x5d-\x7f]|[\x01-\x09\x0b\x0c\x0e-\x7f])*")@(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9]{2,}(?:[a-z0-9-]*[a-z0-9])?|\[(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?|[a-z0-9-]*[a-z0-9]:(?:[\x01-\x08\x0b\x0c\x0e-\x1f\x21-\x5a\x53-\x7f]|\\[\x01-\x09\x0b\x0c\x0e-\x7f])+)\])$/i;

/** UserContactsForm emailMask: 100 ASCII letter/digit/_/-/@/./+ slots. */
export function accidentsContactsEmailEdit(value: string): string {
  return value.replace(/[^a-zA-Z0-9_\-@.+]/g, "").slice(0, 100);
}

export function accidentsContactsEmailValid(value: string): boolean {
  return emailPattern.test(value.trim());
}

export function accidentsContactsCountryFromButton(
  button: Element
): AccidentsContactsCountry | null {
  const flag = button.querySelector<HTMLElement>(".iti-flag-small.iti-flag");
  const iso = flag?.className.match(
    /(?:^|\s)iti-flag\s+([a-z]{2})(?:\s|$)/i
  )?.[1];
  const code =
    button
      .querySelector<HTMLElement>(".country-selector__list__item__calling-code")
      ?.textContent?.trim() ?? "";
  const name =
    button.querySelector<HTMLElement>(".dots-text")?.textContent?.trim() ?? "";
  if (!iso || !/^\+\d+$/.test(code) || !name) return null;
  return { iso: iso.toLowerCase(), code, name };
}

function sourceAttributeSnapshot(
  element: Element,
  name: string
): {
  present: boolean;
  value: string | null;
} {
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

function privateInputSnapshot(input: HTMLInputElement) {
  return {
    disabled: input.disabled,
    readOnly: input.readOnly,
    checked: input.checked,
    defaultChecked: input.defaultChecked,
    attributes: new Map(
      [
        "aria-invalid",
        "autocomplete",
        "data-private",
        "data-hj-suppress",
        "placeholder",
        "value",
      ].map(name => [name, sourceAttributeSnapshot(input, name)] as const)
    ),
  };
}

function wipePrivateInput(input: HTMLInputElement): void {
  input.value = "";
  input.defaultValue = "";
  input.removeAttribute("value");
  input.setCustomValidity("");
}

function countryButtonList(scope: HTMLElement): HTMLButtonElement[] {
  return Array.from(
    scope.querySelectorAll<HTMLButtonElement>(
      ".country-selector__list .country-selector__list__item"
    )
  );
}

function selectedCountryButton(
  buttons: readonly HTMLButtonElement[]
): HTMLButtonElement | null {
  return (
    buttons.find(button => button.classList.contains("selected")) ??
    buttons.find(
      button => accidentsContactsCountryFromButton(button)?.iso === "qa"
    ) ??
    buttons[0] ??
    null
  );
}

function contactsScope(root: HTMLElement): HTMLElement | null {
  return root.querySelector<HTMLElement>(
    ".pab-user-contacts > .stepQuote .boxForm_step8 .inputList.contact-form"
  );
}

/**
 * Install only the v44 contacts DOM controller.  It owns the main phone
 * country selector, main phone/email/consent fields, the source promo subtree,
 * and the captured form/back controls. A valid contact edge hands off only the
 * accepted contacts to same-language local flow RAM before navigating to the
 * plans path; no provider, storage, network, URL/history payload, popup, body
 * lock, or source service is used.
 */
export function installAccidentsContactsControls(
  root: HTMLElement,
  context: AccidentsControlContext
): () => void {
  const scope = contactsScope(root);
  const form = scope?.closest<HTMLFormElement>("form.boxForm_step8");
  const phone = scope?.querySelector<HTMLInputElement>(
    "#InputTel[data-accidents-contacts-phone]"
  );
  const country = scope?.querySelector<HTMLInputElement>(
    "#CountrySelector[data-accidents-contacts-country]"
  );
  const countrySelector = country?.closest<HTMLElement>(".country-selector");
  const countryToggle = countrySelector?.querySelector<HTMLElement>(
    ".country-selector__toggle"
  );
  const countryList = scope?.querySelector<HTMLElement>(
    ".country-selector__list"
  );
  const email = scope?.querySelector<HTMLInputElement>(
    'input[name="email"][data-accidents-contacts-email]'
  );
  const consent = scope?.querySelector<HTMLInputElement>(
    'input[name="acceptCheck"][data-accidents-contacts-accept]'
  );
  const continueButton = form?.querySelector<HTMLButtonElement>(
    'button.mainBtn[data-local-action="accidents-contacts-continue"], button.mainBtn'
  );
  const back = root.querySelector<HTMLElement>(
    ".pab-user-contacts > .stepQuote .return_rr"
  );
  if (
    !scope ||
    !form ||
    !phone ||
    !country ||
    !countrySelector ||
    !countryToggle ||
    !countryList ||
    !email ||
    !consent ||
    !continueButton
  )
    return () => {};

  const document = root.ownerDocument;
  const initialMarkup = form.innerHTML;
  const countryButtons = countryButtonList(scope);
  if (!countryButtons.length) return () => {};

  const privateInputs = [phone, country, email, consent];
  const inputSnapshots = new Map(
    privateInputs.map(input => [input, privateInputSnapshot(input)] as const)
  );
  const buttonSnapshot = {
    disabled: continueButton.disabled,
    type: continueButton.type,
    attributes: new Map(
      ["aria-disabled", "data-local-action"].map(
        name => [name, sourceAttributeSnapshot(continueButton, name)] as const
      )
    ),
  };
  const backSnapshot = back
    ? {
        tabIndex: back.tabIndex,
        role: sourceAttributeSnapshot(back, "role"),
      }
    : null;
  const listSnapshot = {
    display: countryList.style.display,
    ariaHidden: sourceAttributeSnapshot(countryList, "aria-hidden"),
  };
  const countryInputSnapshot = {
    value: country.value,
    defaultValue: country.defaultValue,
    placeholder: country.placeholder,
    readOnly: country.readOnly,
    disabled: country.disabled,
  };
  const countryClassSnapshots = countryButtons.map(button => ({
    button,
    className: button.className,
    tabIndex: button.tabIndex,
  }));
  const closedPromoMarkup =
    scope.querySelector<HTMLElement>(".contact-form__promocode")?.outerHTML ??
    null;
  const promoTemplate = root.querySelector<HTMLTemplateElement>(
    `template[data-accidents-contacts-promo][data-locale="${context.locale}"]`
  );
  let promo = scope.querySelector<HTMLElement>(".contact-form__promocode");
  let promoOpen = false;
  let disposed = false;
  let promoValue = "";
  let lastPhoneKey = "";
  let selected = selectedCountryButton(countryButtons);
  let typeahead = "";
  let typeaheadTimer: ReturnType<typeof setTimeout> | null = null;

  const setError = (field: HTMLInputElement, text: string | null): void => {
    const container =
      field.closest<HTMLElement>(".placeholder-container") ??
      field.closest<HTMLElement>(".input-tel") ??
      field.parentElement;
    if (!container) return;
    container.classList.toggle("error", text !== null);
    field.setAttribute("aria-invalid", String(text !== null));
    let message = container.querySelector<HTMLElement>(
      ":scope > .error-input-message"
    );
    if (text === null) {
      message?.remove();
      return;
    }
    if (!message) {
      message = document.createElement("div");
      message.className = "error-input-message";
      message.setAttribute("data-v-17812b4f", "");
      message.setAttribute("role", "alert");
      container.append(message);
    }
    message.textContent = ` ${text} `;
  };

  const setCountryState = (button: HTMLButtonElement | null): void => {
    if (!button) return;
    const next = accidentsContactsCountryFromButton(button);
    if (!next) return;
    selected = button;
    countryButtons.forEach(candidate => {
      candidate.classList.toggle("selected", candidate === button);
      if (candidate !== button) candidate.classList.remove("keyboard-selected");
    });
    country.placeholder = next.code;
    country.value = next.code;
    country.dataset.countryIso = next.iso;
    country.dataset.countryCode = next.code;
    country.dataset.countryName = next.name;
    phone.placeholder = accidentsContactsPhonePlaceholder(next.iso);
    phone.value = accidentsContactsPhoneFormat(phone.value, next.iso);
  };

  const keyboardCountry = (): HTMLButtonElement | null =>
    countryButtons.find(button =>
      button.classList.contains("keyboard-selected")
    ) ?? selected;
  const markKeyboardCountry = (button: HTMLButtonElement | null): void => {
    if (!button) return;
    countryButtons.forEach(candidate =>
      candidate.classList.toggle("keyboard-selected", candidate === button)
    );
    try {
      button.scrollIntoView({ block: "nearest" });
    } catch {
      // jsdom and static test DOMs do not provide layout scrolling.
    }
  };
  const moveKeyboardCountry = (delta: -1 | 1): void => {
    if (countryList.style.display === "none") openCountry();
    const current = keyboardCountry();
    const currentIndex = Math.max(
      0,
      countryButtons.indexOf(current as HTMLButtonElement)
    );
    const nextIndex =
      (currentIndex + delta + countryButtons.length) % countryButtons.length;
    markKeyboardCountry(countryButtons[nextIndex] ?? null);
  };
  const chooseKeyboardCountry = (): void => {
    const button = keyboardCountry();
    if (!button) return;
    setCountryState(button);
    closeCountry();
  };

  const closeCountry = (): void => {
    countryList.style.display = "none";
    restoreAttribute(countryList, "aria-hidden", listSnapshot.ariaHidden);
    if (!listSnapshot.ariaHidden.present)
      countryList.setAttribute("aria-hidden", "true");
  };
  const openCountry = (): void => {
    countryList.style.removeProperty("display");
    countryList.setAttribute("aria-hidden", "false");
    country.focus({ preventScroll: true });
  };

  const replacePromo = (open: boolean): void => {
    if (!promo || open === promoOpen) return;
    const previousInput = promo.querySelector<HTMLInputElement>(
      'input[name="promocode"]'
    );
    if (previousInput) {
      promoValue = previousInput.value;
      wipePrivateInput(previousInput);
    }
    const replacement = document.createElement("template");
    if (open) {
      if (!promoTemplate) return;
      replacement.content.append(promoTemplate.content.cloneNode(true));
    } else if (closedPromoMarkup) replacement.innerHTML = closedPromoMarkup;
    const next = replacement.content.firstElementChild;
    if (!(next instanceof HTMLElement)) return;
    promo.replaceWith(next);
    promo = next;
    promoOpen = open;
    const icon = promo.querySelector<HTMLElement>(".promocodeApplyInput__icon");
    icon?.classList.toggle("promocodeApplyInput__icon_show", open);
    const promoInput = promo.querySelector<HTMLInputElement>(
      'input[name="promocode"]'
    );
    if (promoInput) {
      promoInput.disabled = false;
      promoInput.maxLength = 12;
      promoInput.value = promoValue;
      promoInput.defaultValue = "";
      promoInput.setAttribute("data-private", "true");
      promoInput.setAttribute("data-hj-suppress", "");
      renderPromoApply();
    }
  };

  const renderPromoApply = (): void => {
    if (!promo || !promoOpen) return;
    const input = promo.querySelector<HTMLInputElement>(
      'input[name="promocode"]'
    );
    const host = promo.querySelector<HTMLElement>(
      ".promocodeApplyInput__wrapper-input"
    );
    if (!input || !host) return;
    input.value = input.value.slice(0, 12);
    let apply = host.querySelector<HTMLButtonElement>(
      '[data-local-action="accidents-contacts-promo-apply"]'
    );
    if (!input.value) {
      apply?.remove();
      return;
    }
    if (!apply) {
      apply = document.createElement("button");
      apply.type = "button";
      apply.className = "promocodeApplyInput__btn";
      apply.setAttribute("data-v-68124d50", "");
      apply.dataset.localAction = "accidents-contacts-promo-apply";
      host.append(apply);
    }
    apply.textContent = context.locale === "ar" ? "تفعيل" : "Apply";
  };

  const normalizePhone = (): void => {
    let raw = phone.value;
    if (lastPhoneKey === "Backspace" && /[)-]$/.test(raw.trim()))
      raw = raw.slice(0, -2);
    lastPhoneKey = "";
    const countryIso = country.dataset.countryIso ?? "qa";
    const edit = accidentsContactsPhoneEdit(
      raw,
      phone.selectionStart ?? raw.length,
      countryIso
    );
    phone.value = edit.value;
    try {
      phone.setSelectionRange(edit.caret, edit.caret);
    } catch {
      // Some test DOMs do not implement selection ranges for type=tel.
    }
  };

  const onInput = (event: Event): void => {
    if (event.target === phone) {
      normalizePhone();
      setError(phone, null);
    } else if (event.target === email) {
      const caret = email.selectionStart ?? email.value.length;
      const prefix = accidentsContactsEmailEdit(email.value.slice(0, caret));
      email.value = accidentsContactsEmailEdit(email.value);
      email.setSelectionRange(prefix.length, prefix.length);
      setError(email, null);
    } else if (
      event.target instanceof HTMLInputElement &&
      event.target.name === "promocode"
    )
      renderPromoApply();
  };
  const onPaste = (event: ClipboardEvent): void => {
    if (event.target !== phone) return;
    const text = event.clipboardData?.getData("text") ?? "";
    if (!text) return;
    event.preventDefault();
    const start = phone.selectionStart ?? phone.value.length;
    const end = phone.selectionEnd ?? start;
    const nextRaw = phone.value.slice(0, start) + text + phone.value.slice(end);
    const next = accidentsContactsPhoneEdit(
      nextRaw,
      start + text.length,
      country.dataset.countryIso ?? "qa"
    );
    phone.value = next.value;
    phone.setSelectionRange(next.caret, next.caret);
  };
  const onChange = (event: Event): void => {
    if (event.target === consent) return;
    if (event.target === phone) {
      normalizePhone();
      setError(phone, null);
    }
  };

  const validatePhone = (): boolean => {
    const valid = accidentsContactsPhoneValid(
      phone.value,
      country.dataset.countryIso ?? "qa",
      country.dataset.countryCode
    );
    setError(
      phone,
      valid
        ? null
        : phone.value.trim()
          ? fieldCopy[context.locale].invalid
          : fieldCopy[context.locale].required
    );
    return valid;
  };
  const validateEmail = (): boolean => {
    const valid = accidentsContactsEmailValid(email.value);
    setError(
      email,
      valid
        ? null
        : email.value.trim()
          ? fieldCopy[context.locale].invalid
          : fieldCopy[context.locale].required
    );
    return valid;
  };

  const advance = (): void => {
    closeCountry();
    normalizePhone();
    const phoneValid = validatePhone();
    const emailValid = validateEmail();
    if (!phoneValid || !emailValid) return;
    saveAccidentsContacts(
      context.locale,
      `${country.dataset.countryCode ?? "+974"} ${phone.value}`,
      email.value.trim()
    );
    // Local-only continuation; consent is intentionally not a validation gate.
    context.navigate(accidentsContactsPlansPath(context.locale));
  };

  const onClick = (event: MouseEvent): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const countryItem = target.closest<HTMLButtonElement>(
      ".country-selector__list__item"
    );
    if (countryItem && countryList.contains(countryItem)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      setCountryState(countryItem);
      closeCountry();
      return;
    }
    if (target === country || countryToggle.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (countryList.style.display === "none") openCountry();
      else closeCountry();
      return;
    }
    const apply = target.closest<HTMLButtonElement>(
      '[data-local-action="accidents-contacts-promo-apply"]'
    );
    if (apply && promo?.contains(apply)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      context.onNotice(promoBoundaryCopy[context.locale]);
      return;
    }
    const title = target.closest<HTMLElement>(".promocodeApplyInput__title");
    if (title && promo?.contains(title)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      replacePromo(!promoOpen);
      return;
    }
    if (back?.contains(target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeCountry();
      context.navigate(
        `/${context.locale}/personal-accident-insurance/user-startdate`
      );
      return;
    }
    if (continueButton.contains(target) && form.contains(continueButton)) {
      event.preventDefault();
      event.stopImmediatePropagation();
      advance();
    }
  };
  const onSubmit = (event: SubmitEvent): void => {
    if (event.target !== form) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    advance();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.target === phone) lastPhoneKey = event.key;
    const inCountrySelector =
      event.target instanceof Element && countrySelector.contains(event.target);
    if (inCountrySelector) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        event.stopImmediatePropagation();
        moveKeyboardCountry(event.key === "ArrowDown" ? 1 : -1);
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (countryList.style.display === "none") openCountry();
        else chooseKeyboardCountry();
        return;
      }
      if (/^[A-Za-z ]$/.test(event.key) || event.key === "Backspace") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (countryList.style.display === "none") openCountry();
        typeahead =
          event.key === "Backspace"
            ? typeahead.slice(0, -1)
            : typeahead + event.key.toLowerCase();
        const match = countryButtons.find(button =>
          (accidentsContactsCountryFromButton(button)?.name ?? "")
            .toLowerCase()
            .startsWith(typeahead)
        );
        markKeyboardCountry(match ?? null);
        if (typeaheadTimer) clearTimeout(typeaheadTimer);
        typeaheadTimer = setTimeout(() => {
          typeahead = "";
          typeaheadTimer = null;
        }, 1000);
        return;
      }
    }
    if (event.key === "Escape") {
      if (countryList.style.display !== "none") {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeCountry();
      }
      return;
    }
    if (
      (event.key === "Enter" || event.key === " ") &&
      event.target instanceof Element &&
      back?.contains(event.target)
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      context.navigate(
        `/${context.locale}/personal-accident-insurance/user-startdate`
      );
    }
  };
  const onDocumentClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Node)) return;
    if (
      !scope.contains(event.target) ||
      !countrySelector.contains(event.target)
    )
      closeCountry();
  };
  const onDocumentKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && countryList.style.display !== "none") {
      event.preventDefault();
      event.stopImmediatePropagation();
      closeCountry();
    }
  };

  privateInputs.forEach(input => {
    input.disabled = false;
    input.readOnly = input === country ? true : false;
    input.setAttribute("data-private", "true");
    input.setAttribute("data-hj-suppress", "");
  });
  consent.checked = true;
  consent.defaultChecked = true;
  continueButton.disabled = false;
  continueButton.type = "submit";
  continueButton.setAttribute(
    "data-local-action",
    "accidents-contacts-continue"
  );
  continueButton.removeAttribute("aria-disabled");
  country.tabIndex = -1;
  setCountryState(selected);
  closeCountry();
  if (back) {
    back.tabIndex = 0;
    back.setAttribute("role", "button");
  }

  root.addEventListener("input", onInput, true);
  root.addEventListener("paste", onPaste, true);
  root.addEventListener("change", onChange, true);
  root.addEventListener("click", onClick, true);
  root.addEventListener("submit", onSubmit, true);
  root.addEventListener("keydown", onKeyDown, true);
  document.addEventListener("click", onDocumentClick, true);
  document.addEventListener("keydown", onDocumentKeyDown, true);

  return () => {
    if (disposed) return;
    disposed = true;
    closeCountry();
    root.removeEventListener("input", onInput, true);
    root.removeEventListener("paste", onPaste, true);
    root.removeEventListener("change", onChange, true);
    root.removeEventListener("click", onClick, true);
    root.removeEventListener("submit", onSubmit, true);
    root.removeEventListener("keydown", onKeyDown, true);
    document.removeEventListener("click", onDocumentClick, true);
    document.removeEventListener("keydown", onDocumentKeyDown, true);
    if (typeaheadTimer) clearTimeout(typeaheadTimer);
    typeaheadTimer = null;
    typeahead = "";

    // Clear every private live reference before restoring the blank source DOM.
    privateInputs.forEach(input => {
      wipePrivateInput(input);
      const snapshot = inputSnapshots.get(input);
      if (!snapshot) return;
      input.disabled = snapshot.disabled;
      input.readOnly = snapshot.readOnly;
      input.checked = snapshot.checked;
      input.defaultChecked = snapshot.defaultChecked;
      snapshot.attributes.forEach((attribute, name) =>
        restoreAttribute(input, name, attribute)
      );
    });
    if (promo) {
      const promoInput = promo.querySelector<HTMLInputElement>(
        'input[name="promocode"]'
      );
      if (promoInput) wipePrivateInput(promoInput);
    }
    country.value = "";
    country.defaultValue = "";
    country.removeAttribute("value");
    countryClassSnapshots.forEach(({ button, className, tabIndex }) => {
      button.className = className;
      button.tabIndex = tabIndex;
    });
    country.placeholder = countryInputSnapshot.placeholder;
    country.readOnly = countryInputSnapshot.readOnly;
    country.disabled = countryInputSnapshot.disabled;
    countryList.style.display = listSnapshot.display;
    listSnapshot.ariaHidden.present
      ? restoreAttribute(countryList, "aria-hidden", listSnapshot.ariaHidden)
      : countryList.removeAttribute("aria-hidden");
    continueButton.disabled = buttonSnapshot.disabled;
    continueButton.type = buttonSnapshot.type;
    buttonSnapshot.attributes.forEach((attribute, name) =>
      restoreAttribute(continueButton, name, attribute)
    );
    if (back && backSnapshot) {
      back.tabIndex = backSnapshot.tabIndex;
      restoreAttribute(back, "role", backSnapshot.role);
    }
    selected = null;
    promoOpen = false;
    promoValue = "";
    lastPhoneKey = "";
    promo = null;
    form.innerHTML = initialMarkup;
  };
}
