import { homeCoverageIcon, homeCoverageShared } from "./home-coverage";
import { HOME_PAYMENT_ICON_PATHS } from "./home-payment-icons";

type Locale = "ar" | "en";
export type HomePaymentMethod = "2" | "4" | "1" | "0";
export type HomeQuotePaymentState = {
  method: HomePaymentMethod;
  accepted: boolean;
  acceptanceError: boolean;
};
const PAYMENT = "data-v-6ee2b800";
const CHECKBOX = "data-v-ebad6025";
const { S, button, escapeHtml, parseFragment } = homeCoverageShared;
const WORDINGS = "/qic-product-assets/665be7a7b5502389e1cd.pdf";
const TEXT = {
  ar: {
    title: "ادفع باستخدام",
    debit: "بطاقة خصم قطرية",
    credit: "بطاقة ائتمان أو خصم",
    pay: "ادفع الآن",
    agree: "أوافق على",
    terms: "شروط وأحكام التأمين",
    continuing: "بمتابعتك فإنك توافق على",
    conditions: "أحكام وسياسة الدفع",
    ssl: "جميع المدفوعات على هذه الصفحة محمية بواسطة بروتوكول طبقة المنافذ الآمنة",
    preview:
      "معاينة محلية فقط: لم يُنفّذ أي دفع، ولم تُرسل بياناتك أو تُحفظ، ولم تُصدر وثيقة تأمين.",
  },
  en: {
    title: "Pay with",
    debit: "Qatari debit card",
    credit: "Credit or\u00a0debit\u00a0card",
    pay: "Buy now",
    agree: "I agree to the insurance",
    terms: "Terms & Conditions",
    continuing: "By continuing, you agree to our",
    conditions: "Payment Terms & Conditions",
    ssl: "All payments are protected by SSL",
    preview:
      "Local preview only: no payment was made, no details were sent or stored, and no insurance policy was issued.",
  },
};

/** Source PaymentBlock defaults, intentionally independent of wallet SDK availability. */
export function createHomeQuotePaymentState(): HomeQuotePaymentState {
  return { method: "2", accepted: true, acceptanceError: false };
}

export function homeQuotePaymentAttempt(state: HomeQuotePaymentState): boolean {
  state.acceptanceError = !state.accepted;
  return state.accepted;
}

function paymentIcon(
  name: string,
  color = "var(--colorIcnSrfTertiary)"
): string {
  const icon = HOME_PAYMENT_ICON_PATHS[name];
  const width = name === "lock" ? 16 : 40;
  const height = name === "lock" ? 16 : 24;
  return `<svg ${PAYMENT}="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" style="display: inline-block; min-width: ${width}px; min-height: ${height}px;" viewBox="${icon.viewBox}" fill="none">${icon.paths.split("{C}").join(color)}</svg>`;
}

function checkmark(checked: boolean): string {
  return checked
    ? homeCoverageIcon("check", 16, "#FDFDFF", { scope: CHECKBOX })
    : "<!---->";
}

function radio(
  locale: Locale,
  method: HomePaymentMethod,
  state: HomeQuotePaymentState
): string {
  const t = TEXT[locale];
  const option = {
    "2": { title: "Apple Pay", test: "ap", icons: ["apple-pay"] },
    "4": { title: "Google Pay", test: "gp", icons: ["google-pay"] },
    "1": { title: t.debit, test: "dc", icons: ["naps"] },
    "0": { title: t.credit, test: "cc", icons: ["visa", "master-card"] },
  }[method];
  const checked = state.method === method;
  return (
    `<div ${PAYMENT}="" class="payment-block__option-item">` +
    `<label ${PAYMENT}="" class="ds-base-radio-button${checked ? " ds-base-radio-button--checked" : ""} payment-block__option-radio" name="card" data-test="payment-method-radio-${option.test}"><!---->` +
    `<input class="ds-base-radio-button__input" type="radio" name="card" value="${method}" data-test="payment-method-radio-${option.test}" tabindex="-1"${checked ? ' checked=""' : ""}>` +
    `<span class="ds-base-radio-button__checkmark"></span><span class="ds-base-radio-button__content text-medium">` +
    `<div ${PAYMENT}="" class="payment-block__option-radio-inner"><span ${PAYMENT}="">${escapeHtml(option.title)}</span>` +
    `<div ${PAYMENT}="" class="payment-block__option-radio-inner-icon">${option.icons.map(name => paymentIcon(name)).join("")}</div></div></span></label></div>`
  );
}

/** Emulates the wallet button visually; deliberately never loads a wallet/payment SDK. */
function walletLogo(name: "apple-pay" | "google-pay"): string {
  const paths =
    HOME_PAYMENT_ICON_PATHS[name].paths.match(/<path\b[\s\S]*?<\/path>/g) ?? [];
  // The public icon's outer card outline is not part of the wallet button logo.
  const logo = paths.filter(
    path =>
      !path.includes("M36 1H4") &&
      !path.includes("M4 0") &&
      !path.includes("M36 0")
  );
  return `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" class="home-payment-wallet-logo" style="height: 24px; width: auto; display: block;" viewBox="${name === "apple-pay" ? "6 6 30 13" : "4 4 32 16"}" fill="none">${logo.join("").split("{C}").join("currentColor")}</svg>`;
}

export function homeQuotePaymentButtonHtml(
  locale: Locale,
  state: HomeQuotePaymentState
): string {
  const disabled = state.acceptanceError ? ' disabled=""' : "";
  if (state.method === "2")
    return `<div ${PAYMENT}="" class="apple-pay"><button type="button" class="home-payment-wallet-button home-payment-apple-button" style="width: 100%; height: 64px; border: 0; border-radius: 12px; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; padding: 15px 0; box-sizing: border-box; font: 500 22px/1 -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif; direction: ltr;" data-test="home-payment-submit" aria-label="Pay with Apple Pay"${disabled}><span>Pay with</span>${walletLogo("apple-pay")}</button></div>`;
  if (state.method === "4")
    return `<div ${PAYMENT}="" id="gp-btn" class="google-pay" style="height: 64px;"><button type="button" class="home-payment-wallet-button home-payment-google-button" style="width: 100%; height: 64px; border: 0; border-radius: 12px; background: #000; color: #fff; display: flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; padding: 15px 0; box-sizing: border-box; font: 500 22px/1 -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif; direction: ltr;" data-test="home-payment-submit" aria-label="Pay with Google Pay"${disabled}>${walletLogo("google-pay")}</button></div>`;
  const direction = locale === "ar" ? "left" : "right";
  const arrow = `<svg ${S.button}="" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="24" height="24" style="display: inline-block; min-width: 24px; min-height: 24px;${direction === "right" ? " transform: rotate(180deg);" : ""}" viewBox="0 0 24 24" fill="none"><path fill-rule="evenodd" clip-rule="evenodd" d="M10.7071 5.29289C11.0976 5.68342 11.0976 6.31658 10.7071 6.70711L6.41421 11H20C20.5523 11 21 11.4477 21 12C21 12.5523 20.5523 13 20 13H6.41421L10.7071 17.2929C11.0976 17.6834 11.0976 18.3166 10.7071 18.7071C10.3166 19.0976 9.68342 19.0976 9.29289 18.7071L3.29289 12.7071C2.90237 12.3166 2.90237 11.6834 3.29289 11.2929L9.29289 5.29289C9.68342 4.90237 10.3166 4.90237 10.7071 5.29289Z" fill="#FFFFFF"></path></svg>`;
  return button({
    parent: PAYMENT,
    text: TEXT[locale].pay,
    type: "button",
    size: "large",
    wide: true,
    disabled: state.acceptanceError,
    dataTest: "home-payment-submit",
  }).replace("</span><!----></div></button>", `</span>${arrow}</div></button>`);
}

/** Source PaymentBlock hierarchy and text. Prices/dates remain owned by InsuranceDetails. */
export function homeQuotePaymentHtml(
  locale: Locale,
  state = createHomeQuotePaymentState()
): string {
  const t = TEXT[locale];
  return (
    `<div ${PAYMENT}="" class="payment-block" data-test="home-quote-payment">` +
    `<div ${PAYMENT}="" class="payment-block__options"><p ${PAYMENT}="">${t.title}</p>` +
    `<div ${PAYMENT}="" class="payment-block__options-list">${(["2", "4", "1", "0"] as const).map(method => radio(locale, method, state)).join("")}</div></div>` +
    `<div ${PAYMENT}="" class="payment-block__footer"><div ${PAYMENT}="" class="payment-block__terms text-small-medium">` +
    `<div ${CHECKBOX}="" ${PAYMENT}="" class="ds-base-checkbox${state.acceptanceError ? " payment-block__acceptance-error" : ""}">` +
    `<input ${CHECKBOX}="" id="acceptCheck" name="acceptCheck" type="checkbox" class="ds-base-checkbox__input ds-base-checkbox__input--large${state.acceptanceError ? " ds-base-checkbox__input--error" : ""}" data-test="acceptance-checkbox"${state.accepted ? ' checked=""' : ""}>` +
    `<label ${CHECKBOX}="" for="acceptCheck"><span ${CHECKBOX}="" class="ds-base-checkbox__checkmark">${checkmark(state.accepted)}</span>` +
    `<span ${PAYMENT}="">${t.agree} <a ${PAYMENT}="" class="ds-base-link ds-base-link--light ds-base-link--underline" href="${WORDINGS}" target="_blank" rel="noopener noreferrer"><span class="ds-base-link__content">${escapeHtml(t.terms)}</span><!----></a></span></label></div></div>` +
    homeQuotePaymentButtonHtml(locale, state) +
    `<div ${PAYMENT}="" class="payment-block__terms"><div ${PAYMENT}="" class="payment-block__payment-conditions text-small-medium">${t.continuing} ` +
    `<button ${PAYMENT}="" type="button" class="ds-base-link ds-base-link--light ds-base-link--underline ds-base-link--disabled ds-base-link--button" disabled=""><span class="ds-base-link__content">${escapeHtml(t.conditions)}</span><!----></button></div></div>` +
    `<div ${PAYMENT}="" class="payment-block__ssl">${paymentIcon("lock")} ${t.ssl}</div></div></div>`
  );
}

/** RAM-only interaction layer; receives no personal details and has no payment transport. */
export function installHomeQuotePayment(
  details: HTMLElement,
  locale: Locale,
  onNotice: (text: string) => void
) {
  const doc = details.ownerDocument;
  const state = createHomeQuotePaymentState();
  const footer = details.querySelector<HTMLElement>(
    ":scope > .insurance-details__footer"
  );
  const footerSlot = doc.createComment("");
  let block: HTMLElement | null = null;

  const sync = () => {
    if (!block) return;
    block
      .querySelectorAll<HTMLInputElement>('input[name="card"]')
      .forEach(input => {
        const checked = input.value === state.method;
        input.checked = checked;
        input.toggleAttribute("checked", checked);
        input
          .closest("label")
          ?.classList.toggle("ds-base-radio-button--checked", checked);
      });
    const checkbox = block.querySelector<HTMLInputElement>("#acceptCheck");
    if (checkbox) {
      checkbox.checked = state.accepted;
      checkbox.toggleAttribute("checked", state.accepted);
      checkbox.classList.toggle(
        "ds-base-checkbox__input--error",
        state.acceptanceError
      );
      checkbox.setAttribute("aria-invalid", String(state.acceptanceError));
      const container = checkbox.closest(".ds-base-checkbox");
      container?.classList.toggle(
        "payment-block__acceptance-error",
        state.acceptanceError
      );
      const mark = container?.querySelector(".ds-base-checkbox__checkmark");
      if (mark) mark.innerHTML = checkmark(state.accepted);
    }
    const current = block.querySelector<HTMLElement>(
      '[data-test="home-payment-submit"]'
    );
    const slot = current?.closest(".apple-pay, .google-pay") ?? current;
    slot?.replaceWith(
      parseFragment(doc, homeQuotePaymentButtonHtml(locale, state))
    );
  };
  const change = (event: Event) => {
    const input = event.target as HTMLInputElement | null;
    if (!input || input.tagName !== "INPUT") return;
    if (input.name === "card" && ["2", "4", "1", "0"].includes(input.value)) {
      state.method = input.value as HomePaymentMethod;
      sync();
    } else if (input.id === "acceptCheck") {
      state.accepted = input.checked;
      if (state.accepted) state.acceptanceError = false;
      sync();
    }
  };
  const click = (event: Event) => {
    const target = event.target as Element | null;
    if (!target?.closest('[data-test="home-payment-submit"]')) return;
    event.preventDefault();
    if (homeQuotePaymentAttempt(state)) onNotice(TEXT[locale].preview);
    else {
      sync();
      block?.querySelector<HTMLInputElement>("#acceptCheck")?.focus();
    }
  };
  return {
    show() {
      if (block) return;
      block = parseFragment(doc, homeQuotePaymentHtml(locale, state));
      const coins = details.querySelector(":scope > .insurance-details__coins");
      if (coins) coins.after(block);
      else details.append(block);
      footer?.replaceWith(footerSlot);
      block.addEventListener("change", change);
      block.addEventListener("click", click);
    },
    cleanup() {
      block?.removeEventListener("change", change);
      block?.removeEventListener("click", click);
      block?.remove();
      block = null;
      if (footer && footerSlot.parentNode) footerSlot.replaceWith(footer);
    },
  };
}
