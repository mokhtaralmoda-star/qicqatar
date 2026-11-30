import { formatQatarPhone, qatarPhoneDigits } from "../local-phone";

const PREFIX = "+974 ";
const asciiDigits = (value: string) =>
  value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0));

/** Native Qatar mask, including its empty prefix, with logical caret positions. */
export function formatHomePhoneEdit(
  raw: string,
  start = raw.length,
  end = start
) {
  const normalized = asciiDigits(raw);
  const allDigits = normalized.replace(/\D/g, "");
  const prefixDigits = allDigits.startsWith("00974")
    ? 5
    : allDigits.startsWith("974") &&
        (normalized.trimStart().startsWith("+") || allDigits.length > 8)
      ? 3
      : 0;
  const digits = qatarPhoneDigits(raw);
  const value = formatQatarPhone(raw) || PREFIX;
  const position = (offset: number) => {
    if (normalized === value)
      return Math.min(value.length, Math.max(PREFIX.length, offset));
    const count = Math.min(
      digits.length,
      Math.max(
        0,
        normalized.slice(0, Math.max(0, offset)).replace(/\D/g, "").length -
          prefixDigits
      )
    );
    const afterSeparator =
      count === 4 && digits.length > 4 && /\s$/.test(raw.slice(0, offset));
    return PREFIX.length + count + (count > 4 || afterSeparator ? 1 : 0);
  };
  return { value, start: position(start), end: position(end) };
}

export function homePhonePasteDigits(value: string): string {
  return qatarPhoneDigits(value);
}

export function isValidHomePhone(value: string): boolean {
  return /^[3567]\d{7}$/.test(qatarPhoneDigits(value));
}

function snapshot(element: Element, names: string[]) {
  const attributes = new Map(
    names.map(name => [name, element.getAttribute(name)])
  );
  return () => {
    attributes.forEach((value, name) => {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    });
  };
}

export type HomePhoneInput = {
  phone: HTMLInputElement;
  setValue: (value: string) => void;
  showError: (message: string) => void;
  cleanup: () => void;
};

/** Owns one of the source's two instances. Changes stay in this DOM only. */
export function installHomePhoneInput(
  phone: HTMLInputElement,
  locale: "ar" | "en",
  onChange: (value: string, origin: HTMLInputElement) => void
): HomePhoneInput {
  const document = phone.ownerDocument;
  const component = phone.closest<HTMLElement>(".ds-base-phone-input");
  const base = phone.closest<HTMLElement>(".ds-base-input");
  const wrapper = phone.closest<HTMLElement>(".ds-base-input__wrapper");
  const country = component?.querySelector<HTMLElement>(
    ".ds-base-phone-input__country-select"
  );
  const letters = Array.from(
    component?.querySelectorAll<HTMLElement>(
      ".ds-base-input__input-placeholder-letter"
    ) ?? []
  );
  const originalValue = phone.value;
  const originalValidity = phone.validity.customError
    ? phone.validationMessage
    : "";
  const restore = [
    snapshot(phone, [
      "class",
      "type",
      "disabled",
      "readonly",
      "aria-disabled",
      "aria-invalid",
      "aria-label",
      "data-local-field",
      "autocomplete",
      "dir",
      "inputmode",
      "maxlength",
      "placeholder",
      "required",
      "data-private",
      "data-hj-suppress",
    ]),
    ...[component, base, wrapper, country, ...letters]
      .filter((element): element is HTMLElement => Boolean(element))
      .map(element =>
        snapshot(element, [
          "class",
          "data-client-phone",
          "aria-disabled",
          "tabindex",
          "data-country-lock",
        ])
      ),
  ];
  phone.type = "text";
  phone.inputMode = "numeric";
  phone.placeholder = " ";
  phone.maxLength = 14;
  phone.autocomplete = "off";
  phone.dir = "ltr";
  phone.disabled = false;
  phone.readOnly = false;
  phone.required = true;
  phone.removeAttribute("aria-disabled");
  phone.setAttribute("data-local-field", "phone");
  phone.setAttribute("data-private", "true");
  phone.setAttribute("data-hj-suppress", "");
  phone.setAttribute(
    "aria-label",
    locale === "ar"
      ? "رقم الهاتف — معاينة محلية فقط"
      : "Phone number — local preview only"
  );
  base?.removeAttribute("data-client-phone");
  country?.setAttribute("aria-disabled", "true");
  country?.setAttribute("tabindex", "-1");
  country?.setAttribute("data-country-lock", "");

  const existingError =
    component?.querySelector<HTMLElement>("ul.ds-errors-list");
  const errorText = existingError?.innerHTML;
  const errorHidden = existingError?.hidden;
  let error: HTMLElement | null = null;
  const clearError = () => {
    component?.classList.remove("ds-base-phone-input--error");
    wrapper?.classList.remove("ds-base-input__wrapper--error");
    country?.classList.remove("ds-base-phone-input__country-select--error");
    phone.removeAttribute("aria-invalid");
    phone.setCustomValidity("");
    if (error && error !== existingError) error.remove();
    error = null;
    if (existingError) {
      existingError.innerHTML = errorText ?? "";
      existingError.hidden = errorHidden ?? false;
    }
  };
  const render = (preserveSelection = false) => {
    const edit = formatHomePhoneEdit(
      phone.value,
      phone.selectionStart ?? phone.value.length,
      phone.selectionEnd ?? phone.value.length
    );
    phone.value = edit.value;
    phone.classList.toggle(
      "ds-base-input__field--only-placeholder",
      edit.value === PREFIX
    );
    letters.forEach((letter, index) =>
      letter.classList.toggle(
        "ds-base-input__input-placeholder-letter--hidden",
        index < edit.value.length
      )
    );
    if (preserveSelection && document.activeElement === phone)
      phone.setSelectionRange(edit.start, edit.end);
  };
  const clamp = () => {
    const start = phone.selectionStart ?? PREFIX.length;
    const end = phone.selectionEnd ?? start;
    if (start < PREFIX.length)
      phone.setSelectionRange(PREFIX.length, Math.max(PREFIX.length, end));
  };
  const focus = () => {
    phone.classList.add("ds-base-input__field--focus");
    wrapper?.classList.add("ds-base-input__wrapper--focus");
    country?.classList.add("ds-base-phone-input__country-select--focus");
    clamp();
  };
  const blur = () => {
    render();
    phone.classList.remove("ds-base-input__field--focus");
    wrapper?.classList.remove("ds-base-input__wrapper--focus");
    country?.classList.remove("ds-base-phone-input__country-select--focus");
  };
  const input = () => {
    render(true);
    clearError();
    onChange(phone.value, phone);
  };
  const clickWrapper = (event: MouseEvent) => {
    if (event.target !== phone) {
      phone.focus({ preventScroll: true });
      phone.setSelectionRange(phone.value.length, phone.value.length);
    } else clamp();
  };
  const beforeInput = (event: InputEvent) => {
    if (event.isComposing) return;
    const start = phone.selectionStart ?? PREFIX.length;
    const end = phone.selectionEnd ?? start;
    if (
      event.inputType.startsWith("delete") &&
      start === end &&
      (start < PREFIX.length ||
        (start === PREFIX.length && event.inputType.endsWith("Backward")))
    ) {
      event.preventDefault();
      phone.setSelectionRange(PREFIX.length, PREFIX.length);
    } else clamp();
  };
  const paste = (event: ClipboardEvent) => {
    const text = event.clipboardData?.getData("text");
    if (text === undefined) return;
    event.preventDefault();
    const digits = homePhonePasteDigits(text);
    if (!digits) return;
    clamp();
    const start = phone.selectionStart ?? phone.value.length;
    const end = phone.selectionEnd ?? start;
    phone.setRangeText(digits, start, end, "end");
    input();
  };
  const showError = (message: string) => {
    clearError();
    component?.classList.add("ds-base-phone-input--error");
    wrapper?.classList.add("ds-base-input__wrapper--error");
    country?.classList.add("ds-base-phone-input__country-select--error");
    phone.setAttribute("aria-invalid", "true");
    phone.setCustomValidity(message);
    error = existingError ?? document.createElement("ul");
    if (!existingError) {
      error.className = "ds-errors-list text-small-regular";
      error.setAttribute("data-v-71767c25", "");
      error.setAttribute("data-v-aef2441b", "");
      error.setAttribute("data-local-home-phone-error", "");
      base?.insertAdjacentElement("afterend", error);
    }
    const item = document.createElement("li");
    item.className = "ds-errors-list__item";
    item.setAttribute("data-v-71767c25", "");
    item.setAttribute("data-test", "ErrorsListItem");
    item.textContent = message;
    error.replaceChildren(item);
    error.hidden = false;
  };
  render();
  clearError();
  phone.addEventListener("input", input);
  phone.addEventListener("focus", focus);
  phone.addEventListener("blur", blur);
  phone.addEventListener("click", clamp);
  phone.addEventListener("select", clamp);
  phone.addEventListener("beforeinput", beforeInput);
  phone.addEventListener("paste", paste);
  wrapper?.addEventListener("click", clickWrapper);
  return {
    phone,
    setValue: value => {
      phone.value = value;
      render();
      clearError();
    },
    showError,
    cleanup: () => {
      phone.removeEventListener("input", input);
      phone.removeEventListener("focus", focus);
      phone.removeEventListener("blur", blur);
      phone.removeEventListener("click", clamp);
      phone.removeEventListener("select", clamp);
      phone.removeEventListener("beforeinput", beforeInput);
      phone.removeEventListener("paste", paste);
      wrapper?.removeEventListener("click", clickWrapper);
      clearError();
      restore.forEach(action => action());
      phone.value = originalValue;
      phone.setCustomValidity(originalValidity);
    },
  };
}
