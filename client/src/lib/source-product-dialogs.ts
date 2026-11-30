import gadgetSuccessAr from "./source-ui/gadget-callback-success-ar.html?raw";
import gadgetSuccessEn from "./source-ui/gadget-callback-success-en.html?raw";
import billsSuccessAr from "./source-ui/bills-callback-success-ar.html?raw";
import billsSuccessEn from "./source-ui/bills-callback-success-en.html?raw";
import {
  formatProductPhone,
  isCompleteProductPhone,
  sourcePhoneError,
} from "./source-phone-rules";
import { qatarPhoneDigits } from "./local-phone";
import "./source-product-dialogs.css";
import "./source-ui/native-modal-frame.css";

type Locale = "ar" | "en";
type Cleanup = () => void;
const businessTemplates = import.meta.glob<string>(
  "./source-ui/business-native-*.html",
  { eager: true, query: "?raw", import: "default" }
);
const notice = (locale: Locale) =>
  locale === "ar"
    ? "معاينة محلية — لم يتم إرسال طلب فعلي"
    : "Local preview — no request was sent";

function fragment(markup: string): HTMLElement | null {
  const holder = document.createElement("div");
  holder.innerHTML = markup;
  holder
    .querySelectorAll("script,iframe,object,embed")
    .forEach(node => node.remove());
  holder.querySelectorAll<HTMLElement>("*").forEach(node => {
    Array.from(node.attributes).forEach(attr => {
      if (attr.name.toLowerCase().startsWith("on"))
        node.removeAttribute(attr.name);
    });
  });
  holder.querySelectorAll("form").forEach(form => {
    form.removeAttribute("action");
    form.removeAttribute("method");
  });
  return holder.firstElementChild as HTMLElement | null;
}

function phoneWithin(root: HTMLElement): HTMLInputElement | null {
  return root.querySelector(
    'input[data-local-field$="phone"], .ds-base-phone-input input, input[type="tel"]'
  );
}

function addNote(root: HTMLElement, locale: Locale, unavailable = false): void {
  let note = root.querySelector<HTMLElement>("[data-source-preview-note]");
  if (!note) {
    note = document.createElement("p");
    note.className = "qic-source-preview-note";
    note.dataset.sourcePreviewNote = "true";
    note.setAttribute("role", "status");
    root.append(note);
  }
  note.textContent = unavailable
    ? locale === "ar"
      ? "الشاشة التالية لم تُنقل من المصدر بعد؛ لم يتم إرسال أي بيانات."
      : "The following source screen has not been imported; no data was sent."
    : notice(locale);
}

function clearPhoneError(root: HTMLElement): void {
  root
    .querySelectorAll("[data-source-phone-error]")
    .forEach(node => node.remove());
  root
    .querySelectorAll(
      ".ds-base-phone-input--error,.ds-base-input__wrapper--error"
    )
    .forEach(node =>
      node.classList.remove(
        "ds-base-phone-input--error",
        "ds-base-input__wrapper--error"
      )
    );
  const phone = phoneWithin(root);
  phone?.removeAttribute("aria-invalid");
  phone?.setCustomValidity("");
}

function validPhone(
  root: HTMLElement,
  product: string,
  locale: Locale
): boolean {
  const phone = phoneWithin(root);
  if (!phone) return false;
  clearPhoneError(root);
  if (isCompleteProductPhone(product, phone.value)) return true;
  phone.setAttribute("aria-invalid", "true");
  const wrapper = phone.closest(".ds-base-phone-input");
  wrapper?.classList.add("ds-base-phone-input--error");
  phone
    .closest(".ds-base-input__wrapper")
    ?.classList.add("ds-base-input__wrapper--error");
  const errors = document.createElement("ul");
  errors.className = "ds-errors-list text-small-regular";
  errors.dataset.sourcePhoneError = "true";
  const item = document.createElement("li");
  item.className = "ds-errors-list__item";
  item.textContent = sourcePhoneError(product, locale, phone.value);
  errors.append(item);
  wrapper?.append(errors);
  phone.focus({ preventScroll: true });
  return false;
}

function inlineCallback(
  main: HTMLElement,
  product: "gadget" | "bills",
  locale: Locale
): Cleanup {
  const form = main.querySelector<HTMLElement>(
    product === "gadget" ? ".form-wrapper_gadget" : ".form-car"
  );
  if (!form) return () => {};
  const buttons = Array.from(
    form.querySelectorAll<HTMLButtonElement>(
      'button[data-local-action="source-callback-preview"]'
    )
  );
  buttons.forEach(button => {
    button.disabled = false;
    button.type = "button";
  });
  const phone = phoneWithin(form);
  let result: HTMLElement | null = null;
  let resetButton: HTMLButtonElement | null = null;
  // Source HeroForm swaps the form-car block and its privacy line together
  // for form-result; keep a detached sibling privacy line to restore it.
  let detachedPrivacy: HTMLElement | null = null;
  const restorePrivacy = () => {
    if (detachedPrivacy && form.isConnected && !detachedPrivacy.isConnected)
      form.after(detachedPrivacy);
    detachedPrivacy = null;
  };
  const reset = (event?: Event) => {
    event?.preventDefault();
    event?.stopPropagation();
    if (result?.isConnected) result.replaceWith(form);
    restorePrivacy();
    resetButton?.removeEventListener("click", reset);
    result = null;
    resetButton = null;
    if (phone) {
      phone.value = "";
      phone.dispatchEvent(new Event("input", { bubbles: true }));
    }
    clearPhoneError(form);
    buttons[0]?.focus({ preventScroll: true });
  };
  const submit = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!validPhone(form, product, locale)) return;
    const source = fragment(
      product === "bills"
        ? locale === "ar"
          ? billsSuccessAr
          : billsSuccessEn
        : locale === "ar"
          ? gadgetSuccessAr
          : gadgetSuccessEn
    );
    if (!source) return;
    if (product === "gadget")
      source
        .querySelectorAll<HTMLElement>(".ds-base-button, .ds-base-button *")
        .forEach(node => node.setAttribute("data-v-94fa2a1c", ""));
    addNote(source, locale);
    resetButton = source.querySelector("button");
    if (resetButton) {
      resetButton.disabled = false;
      resetButton.type = "button";
      resetButton.addEventListener("click", reset);
    }
    form.querySelector("[data-source-preview-note]")?.remove();
    if (product === "bills") {
      const sibling = form.nextElementSibling;
      if (
        sibling instanceof HTMLElement &&
        sibling.matches(".form-car__privacy")
      ) {
        detachedPrivacy = sibling;
        sibling.remove();
      }
    }
    form.replaceWith(source);
    result = source;
    resetButton?.focus({ preventScroll: true });
  };
  const changed = () => clearPhoneError(form);
  const keydown = (event: KeyboardEvent) => {
    if (product === "bills" && event.key === "Enter") submit(event);
  };
  buttons.forEach(button => button.addEventListener("click", submit, true));
  form.addEventListener("submit", submit, true);
  phone?.addEventListener("input", changed);
  phone?.addEventListener("keydown", keydown);
  return () => {
    buttons.forEach(button =>
      button.removeEventListener("click", submit, true)
    );
    form.removeEventListener("submit", submit, true);
    phone?.removeEventListener("input", changed);
    phone?.removeEventListener("keydown", keydown);
    resetButton?.removeEventListener("click", reset);
    if (result?.isConnected) result.replaceWith(form);
    restorePrivacy();
    form.querySelector("[data-source-preview-note]")?.remove();
  };
}

function businessCoverages(main: HTMLElement, locale: Locale): Cleanup {
  const buttons = Array.from(
    main.querySelectorAll<HTMLButtonElement>(".property-covers__item button")
  );
  let opened: HTMLElement | null = null;
  let overflow = "";
  let trigger: HTMLElement | null = null;
  const close = () => {
    if (!opened) return;
    opened.remove();
    opened = null;
    document.body.style.overflow = overflow;
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
    trigger = null;
  };
  const clickInDialog = (event: Event) => {
    const target = event.target;
    if (!(target instanceof Element) || !opened) return;
    if (
      target.closest(
        ".ds-modal__close-btn,.ds-modal__footer-close,.ds-modal__backdrop"
      )
    ) {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    const callback = target.closest(".contacts-form__btn");
    if (!callback) return;
    event.preventDefault();
    event.stopPropagation();
    const company = opened.querySelector<HTMLInputElement>(
      'input[data-local-field="modal-company-name"]'
    );
    if (company && !company.value.trim()) {
      company.required = true;
      company.reportValidity();
      company.focus({ preventScroll: true });
      return;
    }
    if (validPhone(opened, "business", locale))
      addNote(
        opened.querySelector<HTMLElement>(".contacts-form") ?? opened,
        locale,
        true
      );
  };
  const keydown = (event: KeyboardEvent) => {
    if (!opened) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== "Tab") return;
    const fields = Array.from(
      opened.querySelectorAll<HTMLElement>(
        'button:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]'
      )
    ).filter(node => node.getClientRects().length);
    if (!fields.length) return;
    if (event.shiftKey && document.activeElement === fields[0]) {
      event.preventDefault();
      fields.at(-1)?.focus();
    } else if (!event.shiftKey && document.activeElement === fields.at(-1)) {
      event.preventDefault();
      fields[0].focus();
    }
  };
  const handlers = buttons.map((button, index) => {
    button.dataset.localAction = "source-business-coverage";
    const open = (event: Event) => {
      event.preventDefault();
      event.stopPropagation();
      close();
      const markup =
        businessTemplates[
          `./source-ui/business-native-${locale}-${index}.html`
        ];
      const source = markup ? fragment(markup) : null;
      if (!source) return;
      trigger = button;
      opened = source;
      source.dir = locale === "ar" ? "rtl" : "ltr";
      source
        .querySelectorAll<HTMLInputElement>(
          'input[data-local-field="modal-company-name"]'
        )
        .forEach(field => {
          field.disabled = false;
          field.readOnly = false;
          field.autocomplete = "off";
          field.dataset.private = "true";
          field.removeAttribute("value");
          field.value = "";
        });
      const phone = phoneWithin(source);
      if (phone) {
        phone.disabled = false;
        phone.readOnly = false;
        phone.type = "tel";
        phone.inputMode = "tel";
        phone.dir = "ltr";
        phone.autocomplete = "off";
        phone.maxLength = 20;
        phone.placeholder = "0000 0000";
        phone.value = "";
        phone.dataset.private = "true";
        phone.dataset.hjSuppress = "";
        phone.classList.remove("ds-base-input__field--only-placeholder");
        phone.closest(".ds-base-input")?.setAttribute("data-client-phone", "");
        phone
          .closest(".ds-base-input__wrapper")
          ?.classList.remove("ds-base-input__wrapper--loading-overlay");
        phone.addEventListener("input", () => {
          if (opened) clearPhoneError(opened);
        });
        phone.addEventListener("blur", () => {
          phone.value = formatProductPhone(
            "business",
            qatarPhoneDigits(phone.value)
          );
        });
      }
      source.addEventListener("click", clickInDialog, true);
      source.addEventListener("submit", clickInDialog, true);
      source.addEventListener("keydown", keydown);
      overflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      main.append(source);
      const nativeRoot =
        source.querySelector<HTMLElement>(".ds-modal__root") ?? source;
      nativeRoot.tabIndex = -1;
      nativeRoot.setAttribute("role", "dialog");
      nativeRoot.setAttribute("aria-modal", "true");
      nativeRoot.focus({ preventScroll: true });
    };
    button.addEventListener("click", open, true);
    return { button, open };
  });
  return () => {
    close();
    handlers.forEach(({ button, open }) =>
      button.removeEventListener("click", open, true)
    );
  };
}

export function installSourceProductDialogs(
  root: HTMLElement,
  productId: string,
  locale: Locale
): Cleanup {
  if (!["business", "gadget", "bills"].includes(productId)) return () => {};
  const main = root.matches(`main[data-product-id="${productId}"]`)
    ? root
    : root.querySelector<HTMLElement>(`main[data-product-id="${productId}"]`);
  if (!main) return () => {};
  return productId === "business"
    ? businessCoverages(main, locale)
    : inlineCallback(main, productId as "gadget" | "bills", locale);
}
