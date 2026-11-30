import { formatProductPhone, sourcePhoneError } from "../source-phone-rules";

export type GadgetLocale = "ar" | "en";
export type GadgetControlContext = {
  locale: GadgetLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
};
export type GadgetCleanup = () => void;

export const GADGET_ROUTE = "product/gadget-insurance";
export const GADGET_SOURCE_CALLBACK_ACTION = "callback-preview";
export const GADGET_LOCAL_CALLBACK_ACTION = "source-callback-preview";
const GADGET_PHONE_PLACEHOLDER = "+974 0000 0000";

const installedRoots = new WeakMap<HTMLElement, GadgetCleanup>();

type AttributeSnapshot = {
  present: boolean;
  value: string | null;
};

type PhoneSnapshot = {
  field: HTMLInputElement;
  attributes: Map<string, AttributeSnapshot>;
  dir: AttributeSnapshot;
  classOnlyPlaceholder: boolean;
  wrapperLoadingOverlay: boolean;
  disabled: boolean;
  readOnly: boolean;
  value: string;
};

type ActionSnapshot = {
  button: HTMLButtonElement;
  action: AttributeSnapshot;
  disabled: boolean;
  type: AttributeSnapshot;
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

function routeWithoutLocale(route: string): string {
  const clean = route.split(/[?#]/, 1)[0] ?? "";
  const withoutSlashes = clean.replace(/^\/+|\/+$/g, "");
  return withoutSlashes.replace(/^(?:ar|en)(?:\/|$)/, "");
}

/** Match only the declared gadget landing route, including a localized path. */
export function isGadgetRoute(route: string): boolean {
  return routeWithoutLocale(route) === GADGET_ROUTE;
}

/** Apply the published Qatar phone mask locally; this never sends or stores it. */
export function formatGadgetPhone(value: string): string {
  return formatProductPhone("gadget", value);
}

function exactGadgetSubscriberDigits(value: string): string {
  const digits = value
    .replace(/[٠-٩]/g, digit => String(digit.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, digit => String(digit.charCodeAt(0) - 0x6f0))
    .replace(/\D/g, "");
  if (digits.startsWith("00974")) return digits.slice(5);
  if (
    digits.startsWith("974") &&
    (value.trimStart().startsWith("+") || digits.length > 8)
  )
    return digits.slice(3);
  return digits;
}

/** Use only the source-confirmed 11-digit QA mobile rule for gadget. */
export function isValidGadgetPhone(value: string): boolean {
  const subscriber = exactGadgetSubscriberDigits(value);
  return subscriber.length === 8 && /^[3567]/.test(subscriber);
}

export function gadgetPhoneError(locale: GadgetLocale, value: string): string {
  return sourcePhoneError("gadget", locale, value);
}

function gadgetMain(root: HTMLElement): HTMLElement | null {
  const selector =
    'main[data-product-id="gadget"], main[data-original-flow-product="gadget"]';
  if (root.matches(selector)) return root;
  return root.querySelector<HTMLElement>(selector);
}

function gadgetPhones(main: HTMLElement): HTMLInputElement[] {
  const fields = Array.from(
    main.querySelectorAll<HTMLInputElement>(
      'input[data-local-field="phone"], .ds-base-phone-input input, input[type="tel"]'
    )
  );
  return fields.filter((field, index) => fields.indexOf(field) === index);
}

function gadgetCallbackButtons(main: HTMLElement): HTMLButtonElement[] {
  const buttons = Array.from(
    main.querySelectorAll<HTMLButtonElement>(
      'button[data-local-action="callback-preview"], button[data-local-action="source-callback-preview"]'
    )
  );
  return buttons.filter((button, index) => buttons.indexOf(button) === index);
}

function preparePhone(field: HTMLInputElement): PhoneSnapshot {
  const wrapper = field.closest(".ds-base-input__wrapper");
  const snapshot: PhoneSnapshot = {
    field,
    attributes: new Map(
      [
        "type",
        "inputmode",
        "maxlength",
        "placeholder",
        "autocomplete",
        "aria-disabled",
        "data-private",
        "data-hj-suppress",
      ].map(name => [name, snapshotAttribute(field, name)])
    ),
    dir: snapshotAttribute(field, "dir"),
    classOnlyPlaceholder: field.classList.contains(
      "ds-base-input__field--only-placeholder"
    ),
    wrapperLoadingOverlay: Boolean(
      wrapper?.classList.contains("ds-base-input__wrapper--loading-overlay")
    ),
    disabled: field.disabled,
    readOnly: field.readOnly,
    value: field.value,
  };

  field.disabled = false;
  field.readOnly = false;
  field.type = "text";
  field.inputMode = "numeric";
  field.removeAttribute("maxlength");
  field.placeholder = GADGET_PHONE_PLACEHOLDER;
  field.autocomplete = "off";
  field.dir = "ltr";
  field.removeAttribute("aria-disabled");
  field.dataset.private = "true";
  field.dataset.hjSuppress = "";
  field.classList.remove("ds-base-input__field--only-placeholder");
  wrapper?.classList.remove("ds-base-input__wrapper--loading-overlay");

  const normalized = formatGadgetPhone(field.value);
  if (field.value && field.value !== normalized) field.value = normalized;

  return snapshot;
}

function restorePhone(snapshot: PhoneSnapshot): void {
  const { field } = snapshot;
  field.disabled = snapshot.disabled;
  field.readOnly = snapshot.readOnly;
  field.value = snapshot.value;
  snapshot.attributes.forEach((value, name) =>
    restoreAttribute(field, name, value)
  );
  restoreAttribute(field, "dir", snapshot.dir);
  field.classList.toggle(
    "ds-base-input__field--only-placeholder",
    snapshot.classOnlyPlaceholder
  );
  field
    .closest(".ds-base-input__wrapper")
    ?.classList.toggle(
      "ds-base-input__wrapper--loading-overlay",
      snapshot.wrapperLoadingOverlay
    );
}

function prepareAction(button: HTMLButtonElement): ActionSnapshot {
  const snapshot = {
    button,
    action: snapshotAttribute(button, "data-local-action"),
    disabled: button.disabled,
    type: snapshotAttribute(button, "type"),
  };
  if (button.dataset.localAction === GADGET_SOURCE_CALLBACK_ACTION)
    button.dataset.localAction = GADGET_LOCAL_CALLBACK_ACTION;
  button.disabled = false;
  button.type = "button";
  return snapshot;
}

function restoreAction(snapshot: ActionSnapshot): void {
  restoreAttribute(snapshot.button, "data-local-action", snapshot.action);
  snapshot.button.disabled = snapshot.disabled;
  restoreAttribute(snapshot.button, "type", snapshot.type);
}

function clearGadgetValidation(form: HTMLElement): void {
  form
    .querySelectorAll("[data-source-phone-error]")
    .forEach(node => node.remove());
  form
    .querySelectorAll(
      ".ds-base-phone-input--error, .ds-base-input__wrapper--error"
    )
    .forEach(node =>
      node.classList.remove(
        "ds-base-phone-input--error",
        "ds-base-input__wrapper--error"
      )
    );
  const phone = form.querySelector<HTMLInputElement>(
    'input[data-local-field="phone"]'
  );
  phone?.removeAttribute("aria-invalid");
  phone?.setCustomValidity("");
}

function renderGadgetValidation(form: HTMLElement, locale: GadgetLocale): void {
  clearGadgetValidation(form);
  const phone = form.querySelector<HTMLInputElement>(
    'input[data-local-field="phone"]'
  );
  if (!phone) return;
  phone.setAttribute("aria-invalid", "true");
  const phoneShell = phone.closest<HTMLElement>(".ds-base-phone-input");
  phoneShell?.classList.add("ds-base-phone-input--error");
  phone
    .closest<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.add("ds-base-input__wrapper--error");
  const errors = form.ownerDocument.createElement("ul");
  errors.className = "ds-errors-list text-small-regular";
  errors.dataset.sourcePhoneError = "true";
  const item = form.ownerDocument.createElement("li");
  item.className = "ds-errors-list__item";
  item.textContent = gadgetPhoneError(locale, phone.value);
  errors.append(item);
  phoneShell?.append(errors);
}

function installGadgetAccordions(main: HTMLElement): GadgetCleanup {
  const triggers = Array.from(
    main.querySelectorAll<HTMLButtonElement>("[data-local-accordion-trigger]")
  );
  const snapshots = triggers.map(trigger => ({
    ariaExpanded: snapshotAttribute(trigger, "aria-expanded"),
    trigger,
    panel:
      trigger
        .closest<HTMLElement>("[data-local-accordion-item]")
        ?.querySelector<HTMLElement>("[data-local-accordion-panel]") ?? null,
    panelHidden:
      trigger
        .closest<HTMLElement>("[data-local-accordion-item]")
        ?.querySelector<HTMLElement>("[data-local-accordion-panel]")?.hidden ??
      true,
  }));
  const listeners = snapshots.map(({ trigger, panel }) => {
    const onClick = () => {
      if (!panel) return;
      const open = panel.hidden;
      const group = trigger.closest<HTMLElement>(
        "[data-local-accordion-group]"
      );
      group
        ?.querySelectorAll<HTMLElement>("[data-local-accordion-panel]")
        .forEach(other => {
          if (other !== panel) other.hidden = true;
        });
      group
        ?.querySelectorAll<HTMLButtonElement>("[data-local-accordion-trigger]")
        .forEach(other => {
          if (other !== trigger) other.setAttribute("aria-expanded", "false");
        });
      panel.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
    };
    trigger.addEventListener("click", onClick);
    return { onClick, trigger };
  });
  return () => {
    listeners.forEach(({ trigger, onClick }) =>
      trigger.removeEventListener("click", onClick)
    );
    snapshots.forEach(({ trigger, panel, ariaExpanded, panelHidden }) => {
      restoreAttribute(trigger, "aria-expanded", ariaExpanded);
      if (panel) panel.hidden = panelHidden;
    });
  };
}

function installGadgetCallbackPreview(
  main: HTMLElement,
  locale: GadgetLocale,
  onNotice: (text: string) => void
): GadgetCleanup {
  if (main.dataset.sourceTemplateRecovered !== "true") return () => {};
  const form = main.querySelector<HTMLElement>(".form-wrapper_gadget");
  if (!form || form.dataset.localState) return () => {};
  const phone = form.querySelector<HTMLInputElement>(
    'input[data-local-field="phone"]'
  );
  const buttons = Array.from(
    form.querySelectorAll<HTMLButtonElement>(
      'button[data-local-action="source-callback-preview"]'
    )
  );
  if (!phone || !buttons.length) return () => {};
  const submit = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isValidGadgetPhone(phone.value)) {
      renderGadgetValidation(form, locale);
      phone.focus({ preventScroll: true });
      return;
    }
    clearGadgetValidation(form);
    onNotice(
      locale === "ar"
        ? "تم التحقق محلياً من التنسيق فقط؛ لم يُرسل طلب اتصال أو أي بيانات."
        : "Only the format was checked locally; no callback request or data was sent."
    );
  };
  const onPhoneInput = () => clearGadgetValidation(form);
  buttons.forEach(button => button.addEventListener("click", submit, true));
  phone.addEventListener("input", onPhoneInput);
  return () => {
    buttons.forEach(button =>
      button.removeEventListener("click", submit, true)
    );
    phone.removeEventListener("input", onPhoneInput);
    clearGadgetValidation(form);
  };
}

/** Align the public HeroGadget control shape with a safe local-only preview. */
export function installGadgetControls(
  root: HTMLElement,
  context: GadgetControlContext
): GadgetCleanup {
  installedRoots.get(root)?.();
  if (!isGadgetRoute(context.route)) return () => {};
  const main = gadgetMain(root);
  if (!main) return () => {};

  const phones = gadgetPhones(main);
  const phoneSnapshots = phones.map(preparePhone);
  const phoneListeners = phones.map(field => {
    const onInput = () => {
      const normalized = formatGadgetPhone(field.value);
      if (field.value !== normalized) field.value = normalized;
      field.setCustomValidity("");
      field.removeAttribute("aria-invalid");
    };
    const onBlur = () => {
      const normalized = formatGadgetPhone(field.value);
      if (field.value !== normalized) field.value = normalized;
    };
    // Capture keeps the source mask ahead of generic bubbling handlers.
    field.addEventListener("input", onInput, true);
    field.addEventListener("blur", onBlur, true);
    return { field, onBlur, onInput };
  });
  const actionSnapshots = gadgetCallbackButtons(main)
    .filter(
      button => button.dataset.localAction === GADGET_SOURCE_CALLBACK_ACTION
    )
    .map(prepareAction);
  const cleanupAccordions = installGadgetAccordions(main);
  const cleanupCallback = installGadgetCallbackPreview(
    main,
    context.locale,
    context.onNotice
  );

  const cleanup = () => {
    cleanupCallback();
    cleanupAccordions();
    phoneListeners.forEach(({ field, onBlur, onInput }) => {
      field.removeEventListener("input", onInput, true);
      field.removeEventListener("blur", onBlur, true);
    });
    actionSnapshots.forEach(restoreAction);
    phoneSnapshots.forEach(restorePhone);
    installedRoots.delete(root);
  };
  installedRoots.set(root, cleanup);

  // The context is intentionally accepted for the shared installer contract;
  // gadget has no observed local navigation edge at this phone gate.
  void context.locale;
  void context.navigate;
  void context.onNotice;
  return cleanup;
}
