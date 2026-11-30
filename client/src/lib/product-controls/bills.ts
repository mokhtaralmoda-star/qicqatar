export type BillsLocale = "ar" | "en";

export interface BillsControlsContext {
  locale: BillsLocale;
  route: string;
  navigate: (path: string) => void;
  onNotice: (text: string) => void;
}

export type BillsRecoveredStep = "callback-entry" | "callback-empty-validation";

export const BILLS_CALLBACK_PHONE_RULE = {
  countryCode: "+974",
  inputType: "text",
  inputMode: "numeric",
  visualMask: "+974 0000 0000",
  requiredDigits: 11,
  pattern: null,
  maxLength: null,
} as const;

export const BILLS_RECOVERED_LOCALE_ROUTES: Record<BillsLocale, string> = {
  ar: "/ar/product/bill-protect",
  en: "/en/product/bill-protect",
};

export interface BillsPrivacyCopy {
  text: string;
  linkText: string;
  targetBlank: boolean;
}

export const BILLS_PRIVACY_URL =
  "https://qic.online/pdf/QIC_Data_Privacy_Notice.pdf";

const PRIVACY_COPY: Record<BillsLocale, BillsPrivacyCopy> = {
  ar: {
    text: "المتابعة تعني موافقتك على",
    linkText: "سياسة الخصوصية",
    targetBlank: false,
  },
  en: {
    text: "By continuing, you agree to our",
    linkText: "Privacy Policy",
    targetBlank: true,
  },
};

type Cleanup = () => void;

const installedRoots = new WeakMap<HTMLElement, Cleanup>();
const recoveredInstalledRoots = new WeakMap<HTMLElement, Cleanup>();

export function billsPrivacyCopy(locale: BillsLocale): BillsPrivacyCopy {
  return PRIVACY_COPY[locale];
}

/** Accept the local product route, with or without a locale prefix/query. */
export function isBillsProductRoute(route: string): boolean {
  const path = route.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, "");
  return (
    path === "bills" ||
    path === "product/bill-protect" ||
    path === "ar/product/bill-protect" ||
    path === "en/product/bill-protect"
  );
}

export function billsCallbackValidationCopy(
  locale: BillsLocale
): string | null {
  return locale === "ar" ? "يجب أن يتكون من 11 رقم" : null;
}

function findBillsRecoveredScope(root: HTMLElement): HTMLElement | null {
  if (
    root.matches(
      'main[data-original-flow-product="bills"][data-source-template-recovered="true"]'
    )
  ) {
    return root;
  }
  return root.querySelector<HTMLElement>(
    'main[data-original-flow-product="bills"][data-source-template-recovered="true"]'
  );
}

function showArabicEmptyPhoneValidation(form: HTMLElement): void {
  const phone = form.querySelector<HTMLElement>('[data-test="PhoneQC"]');
  if (!phone) return;

  phone.classList.add("ds-base-phone-input--error");
  phone
    .querySelector<HTMLElement>(".ds-base-input__wrapper")
    ?.classList.add("ds-base-input__wrapper--error");
  phone
    .querySelector<HTMLElement>('[data-test="PhoneQC-country-select"]')
    ?.classList.add("ds-base-phone-input__country-select--error");

  if (phone.querySelector("ul.ds-errors-list")) return;
  const document = phone.ownerDocument;
  const list = document.createElement("ul");
  list.className = "ds-errors-list text-small-regular";
  list.dataset.v71767c25 = "";
  const item = document.createElement("li");
  item.className = "ds-errors-list__item";
  item.dataset.test = "ErrorsListItem";
  item.dataset.v71767c25 = "";
  item.textContent = billsCallbackValidationCopy("ar") ?? "";
  list.append(item);
  phone.append(list);
}

/**
 * Add only the source-proven local controls to recovered callback pages.
 * The disabled phone field cannot submit data; Arabic empty-click validation
 * is the only recovered callback transition. English has no observed error
 * translation, so its callback button remains inert at the public boundary.
 */
export function installBillsRecoveredControls(
  root: HTMLElement,
  context: BillsControlsContext
): Cleanup {
  const previous = recoveredInstalledRoots.get(root);
  if (previous) previous();

  if (context.route && !isBillsProductRoute(context.route)) return () => {};

  const scope = findBillsRecoveredScope(root);
  if (!scope) return () => {};

  const step = scope.dataset.recoveredStep as BillsRecoveredStep | undefined;
  if (!step) return () => {};

  const cleanupListeners: Array<() => void> = [];
  const callback = scope.querySelector<HTMLButtonElement>(
    '[data-local-preview="callback"]'
  );
  if (callback && context.locale === "ar" && step === "callback-entry") {
    const onCallback = () => {
      const form = scope.querySelector<HTMLElement>(
        ".form-car.row-group.position_scroll.is_bill, .form-car.is_bill"
      );
      if (!form) return;
      showArabicEmptyPhoneValidation(form);
      scope.dataset.recoveredState = "empty-validation";
      context.onNotice(billsCallbackValidationCopy("ar") ?? "");
    };
    callback.addEventListener("click", onCallback);
    cleanupListeners.push(() =>
      callback.removeEventListener("click", onCallback)
    );
  }

  const languageControls = Array.from(
    scope.querySelectorAll<HTMLButtonElement>("[data-original-flow-language]")
  );
  for (const control of languageControls) {
    const onLanguage = () => {
      const requested = control.getAttribute("data-original-flow-language");
      if (requested !== "ar" && requested !== "en") return;
      context.navigate(BILLS_RECOVERED_LOCALE_ROUTES[requested]);
    };
    control.addEventListener("click", onLanguage);
    cleanupListeners.push(() =>
      control.removeEventListener("click", onLanguage)
    );
  }

  void context.route;
  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    cleanupListeners.forEach(listenerCleanup => listenerCleanup());
    recoveredInstalledRoots.delete(root);
  };

  recoveredInstalledRoots.set(root, cleanup);
  return cleanup;
}

function findBillsScope(root: HTMLElement): HTMLElement | null {
  if (root.matches('main[data-product-id="bills"]')) return root;
  return root.querySelector<HTMLElement>('main[data-product-id="bills"]');
}

function createPrivacyElement(
  form: HTMLElement,
  locale: BillsLocale
): HTMLElement {
  const document = form.ownerDocument;
  const copy = billsPrivacyCopy(locale);
  const privacy = document.createElement("div");
  privacy.className = "form-car__privacy";
  privacy.dataset.vDd5c3cb6 = "";
  privacy.dataset.localBillsPrivacy = "true";

  const paragraph = document.createElement("p");
  paragraph.append(document.createTextNode(`${copy.text} `));

  const link = document.createElement("a");
  link.href = BILLS_PRIVACY_URL;
  link.textContent = copy.linkText;
  if (copy.targetBlank) {
    link.rel = "noopener";
    link.target = "_blank";
    paragraph.append(link, document.createTextNode("\u00a0"));
  } else {
    paragraph.append(link);
  }

  privacy.append(paragraph);
  return privacy;
}

/**
 * Restore the source-backed Bill Protect privacy copy without touching the
 * existing callback/phone adapter. The public source contains one inline
 * callback gate, not a plan, quote, payment, OTP, or success flow.
 */
export function installBillsControls(
  root: HTMLElement,
  context: BillsControlsContext
): Cleanup {
  const previous = installedRoots.get(root);
  if (previous) previous();

  if (context.route && !isBillsProductRoute(context.route)) return () => {};

  const scope = findBillsScope(root);
  if (!scope) return () => {};

  const form = scope.querySelector<HTMLElement>(
    ".form-car.row-group.position_scroll.is_bill, .form-car.is_bill"
  );
  if (!form) return () => {};

  // Home/source-product-dialogs own callback validation and local boundary
  // notices. This adapter intentionally does not add a competing listener.
  void context.navigate;
  void context.onNotice;

  const existingPrivacy = form.querySelector<HTMLElement>(".form-car__privacy");
  let inserted: HTMLElement | null = null;
  if (!existingPrivacy) {
    inserted = createPrivacyElement(form, context.locale);
    form.append(inserted);
  }

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    inserted?.remove();
    installedRoots.delete(root);
  };

  installedRoots.set(root, cleanup);
  return cleanup;
}
