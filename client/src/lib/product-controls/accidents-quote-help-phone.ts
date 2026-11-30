import {
  accidentsContactsPhoneEdit,
  accidentsContactsPhoneFormat,
  accidentsContactsPhonePlaceholder,
  accidentsContactsPhoneValid,
} from "./accidents-contacts-phone";
import { accidentsContactsCountryFromButton } from "./accidents-contacts";

export type AccidentsQuoteHelpPhoneHandle = {
  reset(): void;
  validate(): boolean;
  dispose(): void;
};

export const accidentsQuoteHelpPhoneCopy = {
  ar: { empty: "املأ الحقل", invalid: "صيغة غير صالحة" },
  en: { empty: "Fill in the field", invalid: "Invalid format" },
} as const;

export const accidentsQuoteHelpPhoneDefaultCountry = "qa" as const;

const COUNTRY_ITEM_SELECTOR =
  ".country-selector__list .country-selector__list__item";
const PHONE_SELECTOR =
  'input[data-local-phone-owner="accidents-quote"][data-local-phone], #InputTel';
const COUNTRY_SELECTOR =
  'input[name="callingCode"][readonly], #CountrySelector';

function scopedQuery<T extends Element>(
  scope: HTMLElement,
  selector: string
): T | null {
  if (scope.matches(selector)) return scope as unknown as T;
  return scope.querySelector<T>(selector);
}

function setCaret(input: HTMLInputElement, caret: number): void {
  try {
    input.setSelectionRange(caret, caret);
  } catch {
    // Static DOM fixtures and some type=tel implementations omit selection APIs.
  }
}

function countryButtons(base: HTMLElement): HTMLButtonElement[] {
  return Array.from(
    base.querySelectorAll<HTMLButtonElement>(COUNTRY_ITEM_SELECTOR)
  );
}

function selectedButton(
  buttons: readonly HTMLButtonElement[],
  iso = accidentsQuoteHelpPhoneDefaultCountry
): HTMLButtonElement | null {
  return (
    buttons.find(button => button.classList.contains("selected")) ??
    buttons.find(
      button => accidentsContactsCountryFromButton(button)?.iso === iso
    ) ??
    buttons[0] ??
    null
  );
}

function localPhoneValue(input: HTMLInputElement): void {
  input.value = "";
  input.defaultValue = "";
  input.removeAttribute("value");
  input.setCustomValidity("");
}

/**
 * Install the v47 quote help BaseInputPhone behavior inside one caller-owned
 * DOM scope. This helper deliberately owns only transient phone/dropdown DOM;
 * it never submits, stores, calls a callback, or reaches a Source endpoint.
 */
export function installAccidentsQuoteHelpPhone(
  scope: HTMLElement,
  locale: "ar" | "en"
): AccidentsQuoteHelpPhoneHandle {
  const base =
    scopedQuery<HTMLElement>(
      scope,
      ".vue-phone-number-input.maskInp, #BaseInputPhone"
    ) ?? scope;
  const phone = scopedQuery<HTMLInputElement>(base, PHONE_SELECTOR);
  const country = scopedQuery<HTMLInputElement>(base, COUNTRY_SELECTOR);
  const countrySelector = country?.closest<HTMLElement>(".country-selector");
  const countryToggle = countrySelector?.querySelector<HTMLElement>(
    ".country-selector__toggle"
  );
  const countryLabel = countrySelector?.querySelector<HTMLElement>(
    ".country-selector__label"
  );
  const list = base.querySelector<HTMLElement>(".country-selector__list");
  const allButtons = countryButtons(base);
  const outerContact =
    base.closest<HTMLElement>(".contact-form") ?? base.parentElement ?? base;
  const phoneContainer = phone?.closest<HTMLElement>(".input-tel");
  const phoneRow = phoneContainer?.parentElement;
  let clearHost = phoneRow?.nextElementSibling as HTMLElement | null;
  let createdClearHost = false;

  if (
    clearHost &&
    clearHost !== list &&
    !clearHost.classList.contains("country-selector__list")
  ) {
    // The native BaseInputPhone already has this empty sibling for its clear
    // control. Keep it caller-owned and only add/remove our transient button.
  } else if (list && phoneRow) {
    clearHost = phoneRow.ownerDocument.createElement("div");
    phoneRow.insertAdjacentElement("afterend", clearHost);
    createdClearHost = true;
  }

  let clearButton: HTMLButtonElement | null = null;
  let selected = selectedButton(allButtons);
  let focused = false;
  let typeahead = "";
  let typeaheadTimer: ReturnType<typeof setTimeout> | null = null;
  let lastPhoneKey = "";
  let disposed = false;

  const noop: AccidentsQuoteHelpPhoneHandle = {
    reset: () => undefined,
    validate: () => false,
    dispose: () => undefined,
  };

  if (!phone || !country || !countrySelector || !list || !selected) return noop;

  const document = base.ownerDocument;

  // The recovered contacts template is inert by design and carries disabled
  // attributes. The live quote BaseInputPhone does not; this helper owns the
  // transient controls and makes the cloned fields interactive without
  // changing any parent controller or template.
  phone.disabled = false;
  country.disabled = false;
  country.readOnly = true;

  const clearTypeahead = (): void => {
    typeahead = "";
    if (typeaheadTimer) clearTimeout(typeaheadTimer);
    typeaheadTimer = null;
  };

  const closeCountry = (): void => {
    list.style.display = "none";
    list.setAttribute("aria-hidden", "true");
    allButtons.forEach(button => button.classList.remove("keyboard-selected"));
    clearTypeahead();
  };

  const markFocused = (value: boolean): void => {
    focused = value;
    base.classList.toggle("focus", value);
    renderClearButton();
  };

  const renderClearButton = (): void => {
    if (!clearHost) return;
    const shouldShow = focused && phone.value.length > 0;
    if (!shouldShow) {
      clearButton?.remove();
      clearButton = null;
      return;
    }
    if (clearButton) return;
    clearButton = document.createElement("button");
    clearButton.type = "button";
    clearButton.tabIndex = -1;
    clearButton.className = "clearInput";
    clearButton.setAttribute("aria-label", locale === "ar" ? "مسح" : "Clear");
    clearButton.setAttribute("data-local-phone-clear", "true");
    clearHost.append(clearButton);
  };

  const clearError = (): void => {
    base.classList.remove("error");
    phone.removeAttribute("aria-invalid");
    const message = outerContact.querySelector<HTMLElement>(
      ":scope > .error-input-message[data-v-2a99813f]"
    );
    message?.remove();
  };

  const setError = (messageText: string | null): void => {
    if (!messageText) {
      clearError();
      return;
    }
    base.classList.add("error");
    phone.setAttribute("aria-invalid", "true");
    let message = outerContact.querySelector<HTMLElement>(
      ":scope > .error-input-message[data-v-2a99813f]"
    );
    if (!message) {
      message = document.createElement("div");
      message.className = "error-input-message";
      message.setAttribute("data-v-2a99813f", "");
      outerContact.append(message);
    }
    message.textContent = ` ${messageText} `;
  };

  const currentIso = (): string =>
    country.dataset.countryIso?.toLowerCase() ||
    accidentsQuoteHelpPhoneDefaultCountry;

  const setCountryState = (button: HTMLButtonElement | null): void => {
    if (!button) return;
    const next = accidentsContactsCountryFromButton(button);
    if (!next) return;
    selected = button;
    allButtons.forEach(candidate => {
      candidate.classList.toggle("selected", candidate === button);
      if (candidate !== button) candidate.classList.remove("keyboard-selected");
    });
    country.value = next.code;
    country.placeholder = next.code;
    country.dataset.countryIso = next.iso;
    country.dataset.countryCode = next.code;
    country.dataset.countryName = next.name;
    phone.placeholder = accidentsContactsPhonePlaceholder(next.iso);
    const edit = accidentsContactsPhoneEdit(
      phone.value,
      phone.selectionStart ?? phone.value.length,
      next.iso
    );
    phone.value = edit.value;
    setCaret(phone, edit.caret);
    clearError();
    renderClearButton();
  };

  const keyboardButton = (): HTMLButtonElement =>
    allButtons.find(button => button.classList.contains("keyboard-selected")) ??
    selected ??
    allButtons[0]!;

  const markKeyboardButton = (button: HTMLButtonElement | null): void => {
    if (!button) return;
    allButtons.forEach(candidate =>
      candidate.classList.toggle("keyboard-selected", candidate === button)
    );
    try {
      button.scrollIntoView({ block: "nearest" });
    } catch {
      // jsdom/static DOMs do not provide layout scrolling.
    }
  };

  const openCountry = (): void => {
    if (disposed) return;
    country.focus({ preventScroll: true });
    list.style.display = "";
    list.setAttribute("aria-hidden", "false");
    markFocused(true);
    markKeyboardButton(selected);
  };

  const normalizePhone = (): void => {
    if (disposed) return;
    let raw = phone.value;
    if (lastPhoneKey === "Backspace" && /[)-]$/.test(raw.trim()))
      raw = raw.slice(0, -2);
    lastPhoneKey = "";
    const edit = accidentsContactsPhoneEdit(
      raw,
      phone.selectionStart ?? raw.length,
      currentIso()
    );
    phone.value = edit.value;
    setCaret(phone, edit.caret);
    renderClearButton();
  };

  const chooseKeyboardButton = (): void => {
    setCountryState(keyboardButton());
    closeCountry();
  };

  const moveKeyboardButton = (delta: -1 | 1): void => {
    if (list.style.display === "none") openCountry();
    const current = keyboardButton();
    const index = Math.max(0, allButtons.indexOf(current));
    const next = (index + delta + allButtons.length) % allButtons.length;
    setCountryState(allButtons[next] ?? null);
    markKeyboardButton(allButtons[next] ?? null);
  };

  const typeaheadKey = (key: string): void => {
    if (list.style.display === "none") openCountry();
    if (key === "Backspace") typeahead = typeahead.slice(0, -1);
    else typeahead += key.toLowerCase();
    const match = allButtons.find(button =>
      (accidentsContactsCountryFromButton(button)?.name ?? "")
        .toLowerCase()
        .startsWith(typeahead)
    );
    markKeyboardButton(match ?? null);
    if (typeaheadTimer) clearTimeout(typeaheadTimer);
    typeaheadTimer = setTimeout(clearTypeahead, 1000);
  };

  const onPhoneFocus = (): void => {
    markFocused(true);
    closeCountry();
  };
  const onPhoneBlur = (): void => {
    markFocused(false);
    closeCountry();
  };
  const onCountryFocus = (): void => markFocused(true);
  const onCountryBlur = (): void => {
    if (document.activeElement !== phone) markFocused(false);
  };

  const onInput = (event: Event): void => {
    if (event.target !== phone) return;
    normalizePhone();
    clearError();
  };

  const onPaste = (event: ClipboardEvent): void => {
    if (event.target !== phone) return;
    const text = event.clipboardData?.getData("text") ?? "";
    if (!text) return;
    event.preventDefault();
    const start = phone.selectionStart ?? phone.value.length;
    const end = phone.selectionEnd ?? start;
    const next = accidentsContactsPhoneEdit(
      phone.value.slice(0, start) + text + phone.value.slice(end),
      start + text.length,
      currentIso()
    );
    phone.value = next.value;
    setCaret(phone, next.caret);
    clearError();
    renderClearButton();
  };

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.target === phone) {
      lastPhoneKey = event.key;
      return;
    }
    if (
      !(event.target instanceof Element) ||
      !countrySelector.contains(event.target)
    )
      return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      moveKeyboardButton(event.key === "ArrowDown" ? 1 : -1);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      if (list.style.display === "none") openCountry();
      else chooseKeyboardButton();
      return;
    }
    if (event.key === "Escape") {
      if (list.style.display !== "none") {
        event.preventDefault();
        event.stopPropagation();
        closeCountry();
      }
      return;
    }
    if (/^[A-Za-z -]$/.test(event.key) || event.key === "Backspace") {
      event.preventDefault();
      event.stopPropagation();
      typeaheadKey(event.key);
    }
  };

  const onClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Element)) return;
    const target = event.target;
    const item = target.closest<HTMLButtonElement>(COUNTRY_ITEM_SELECTOR);
    if (item && list.contains(item)) {
      event.preventDefault();
      event.stopPropagation();
      setCountryState(item);
      closeCountry();
      return;
    }
    const clear = clearButton;
    if (clear && clear.contains(target)) {
      event.preventDefault();
      event.stopPropagation();
      phone.value = "";
      clearError();
      renderClearButton();
      phone.focus({ preventScroll: true });
      return;
    }
    if (
      target === country ||
      countryToggle?.contains(target) ||
      countryLabel?.contains(target)
    ) {
      event.preventDefault();
      event.stopPropagation();
      if (list.style.display === "none") openCountry();
      else closeCountry();
    }
  };

  const onClearMouseDown = (event: MouseEvent): void => {
    if (clearButton?.contains(event.target as Node)) event.preventDefault();
  };

  const onDocumentClick = (event: MouseEvent): void => {
    if (!(event.target instanceof Node) || !base.contains(event.target))
      closeCountry();
  };
  const onDocumentFocusIn = (event: FocusEvent): void => {
    if (!(event.target instanceof Node) || !base.contains(event.target))
      closeCountry();
  };

  const reset = (): void => {
    if (!phone || !country || !list || (disposed && !selected)) return;
    localPhoneValue(phone);
    clearError();
    markFocused(false);
    closeCountry();
    list.style.display = "none";
    list.classList.remove("has-calling-code");
    allButtons.forEach(button => {
      button.classList.remove("keyboard-selected");
      button.tabIndex = -1;
    });
    const qa =
      allButtons.find(
        button =>
          accidentsContactsCountryFromButton(button)?.iso ===
          accidentsQuoteHelpPhoneDefaultCountry
      ) ??
      selected ??
      allButtons[0]!;
    setCountryState(qa);
    phone.value = "";
    phone.placeholder = accidentsContactsPhonePlaceholder("qa");
    country.value = "+974";
    country.placeholder = "+974";
    country.dataset.countryIso = "qa";
    country.dataset.countryCode = "+974";
    country.dataset.countryName =
      accidentsContactsCountryFromButton(qa)?.name ?? "Qatar";
    base.classList.remove("focus", "error");
    phone.removeAttribute("aria-invalid");
    renderClearButton();
  };

  const validate = (): boolean => {
    const valid = accidentsContactsPhoneValid(
      phone.value,
      currentIso(),
      country.dataset.countryCode
    );
    setError(
      valid
        ? null
        : phone.value.trim()
          ? accidentsQuoteHelpPhoneCopy[locale].invalid
          : accidentsQuoteHelpPhoneCopy[locale].empty
    );
    return valid;
  };

  phone.placeholder = accidentsContactsPhonePlaceholder("qa");
  list.classList.remove("has-calling-code");
  allButtons.forEach(button => {
    button.tabIndex = -1;
    button.classList.remove("keyboard-selected");
  });
  setCountryState(
    allButtons.find(
      button =>
        accidentsContactsCountryFromButton(button)?.iso ===
        accidentsQuoteHelpPhoneDefaultCountry
    ) ?? selected
  );
  closeCountry();

  phone.addEventListener("focus", onPhoneFocus);
  phone.addEventListener("blur", onPhoneBlur);
  phone.addEventListener("keydown", onKeyDown);
  phone.addEventListener("input", onInput);
  phone.addEventListener("paste", onPaste);
  country.addEventListener("focus", onCountryFocus);
  country.addEventListener("blur", onCountryBlur);
  country.addEventListener("keydown", onKeyDown);
  base.addEventListener("click", onClick);
  base.addEventListener("mousedown", onClearMouseDown);
  document.addEventListener("click", onDocumentClick, true);
  document.addEventListener("focusin", onDocumentFocusIn, true);

  return {
    reset,
    validate,
    dispose: (): void => {
      if (disposed) return;
      disposed = true;
      phone.removeEventListener("focus", onPhoneFocus);
      phone.removeEventListener("blur", onPhoneBlur);
      phone.removeEventListener("keydown", onKeyDown);
      phone.removeEventListener("input", onInput);
      phone.removeEventListener("paste", onPaste);
      country.removeEventListener("focus", onCountryFocus);
      country.removeEventListener("blur", onCountryBlur);
      country.removeEventListener("keydown", onKeyDown);
      base.removeEventListener("click", onClick);
      base.removeEventListener("mousedown", onClearMouseDown);
      document.removeEventListener("click", onDocumentClick, true);
      document.removeEventListener("focusin", onDocumentFocusIn, true);
      if (typeaheadTimer) clearTimeout(typeaheadTimer);
      typeaheadTimer = null;
      reset();
      clearButton?.remove();
      clearButton = null;
      if (createdClearHost) clearHost?.remove();
      list.style.display = "none";
      list.setAttribute("aria-hidden", "true");
      list.classList.remove("has-calling-code");
      // Do not restore or retain any private phone value after disposal.
      localPhoneValue(phone);
    },
  };
}

export { accidentsContactsCountryFromButton };
export {
  accidentsContactsPhoneEdit,
  accidentsContactsPhoneFormat,
  accidentsContactsPhonePlaceholder,
  accidentsContactsPhoneValid,
};
