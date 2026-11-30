// @vitest-environment node

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  createHomeQuotePaymentState,
  homeQuotePaymentAttempt,
  homeQuotePaymentButtonHtml,
  homeQuotePaymentHtml,
  type HomePaymentMethod,
  type HomeQuotePaymentState,
} from "./home-quote-payment";

const MODULE_SOURCE = readFileSync(
  fileURLToPath(new URL("./home-quote-payment.ts", import.meta.url)),
  "utf8"
);

function state(
  overrides: Partial<HomeQuotePaymentState> = {}
): HomeQuotePaymentState {
  return {
    method: "2",
    accepted: true,
    acceptanceError: false,
    ...overrides,
  };
}

function attribute(markup: string, name: string): string | undefined {
  return markup.match(new RegExp(`${name}="([^"]*)"`))?.[1];
}

function hasClassTokens(html: string, expected: string): boolean {
  const wanted = expected.split(/\s+/);
  return [...html.matchAll(/\bclass="([^"]*)"/g)].some(match => {
    const actual = match[1].split(/\s+/);
    return wanted.every(token => actual.includes(token));
  });
}

describe("home quote payment state", () => {
  it("starts with Apple Pay selected and acceptance checked", () => {
    expect(createHomeQuotePaymentState()).toEqual({
      method: "2",
      accepted: true,
      acceptanceError: false,
    });

    const html = homeQuotePaymentHtml("en");
    const cards = html.match(/<input[^>]*name="card"[^>]*>/g) ?? [];
    const acceptance = html.match(
      /<input[^>]*data-test="acceptance-checkbox"[^>]*>/
    )?.[0];

    expect(cards).toHaveLength(4);
    expect(cards.filter(card => card.includes('checked=""'))).toHaveLength(1);
    expect(cards[0]).toContain('value="2"');
    expect(cards[0]).toContain('data-test="payment-method-radio-ap"');
    expect(acceptance).toContain('checked=""');
  });

  it("returns success for accepted payment and records an acceptance error otherwise", () => {
    const accepted = state();
    expect(homeQuotePaymentAttempt(accepted)).toBe(true);
    expect(accepted.acceptanceError).toBe(false);

    const rejected = state({ accepted: false });
    expect(homeQuotePaymentAttempt(rejected)).toBe(false);
    expect(rejected.acceptanceError).toBe(true);

    const errorHtml = homeQuotePaymentHtml("en", rejected);
    expect(errorHtml).toContain(
      'class="ds-base-checkbox payment-block__acceptance-error"'
    );
    expect(errorHtml).toContain("ds-base-checkbox__input--error");
    expect(errorHtml).toContain('data-test="home-payment-submit"');
    expect(errorHtml).toContain('disabled=""');
  });
});

describe("home quote payment markup", () => {
  it("keeps the source payment method order and values", () => {
    const html = homeQuotePaymentHtml("ar");
    const radios = (html.match(/<input[^>]*name="card"[^>]*>/g) ?? []).map(
      markup => ({
        method: attribute(markup, "value"),
        test: attribute(markup, "data-test"),
      })
    );

    expect(radios).toEqual([
      { method: "2", test: "payment-method-radio-ap" },
      { method: "4", test: "payment-method-radio-gp" },
      { method: "1", test: "payment-method-radio-dc" },
      { method: "0", test: "payment-method-radio-cc" },
    ]);
    expect((html.match(/payment-block__option-item/g) ?? []).length).toBe(4);
  });

  it.each([
    [
      "ar",
      [
        "ادفع باستخدام",
        "Apple Pay",
        "Google Pay",
        "بطاقة خصم قطرية",
        "بطاقة ائتمان أو خصم",
        "أوافق على",
        "شروط وأحكام التأمين",
        "بمتابعتك فإنك توافق على",
        "أحكام وسياسة الدفع",
        "جميع المدفوعات على هذه الصفحة محمية بواسطة بروتوكول طبقة المنافذ الآمنة",
      ],
    ],
    [
      "en",
      [
        "Pay with",
        "Apple Pay",
        "Google Pay",
        "Qatari debit card",
        "Credit or\u00a0debit\u00a0card",
        "I agree to the insurance",
        "Terms &amp; Conditions",
        "By continuing, you agree to our",
        "Payment Terms &amp; Conditions",
        "All payments are protected by SSL",
      ],
    ],
  ] as const)("uses the exact %s copy", (locale, texts) => {
    const html = homeQuotePaymentHtml(locale, state({ method: "0" }));
    for (const text of texts) expect(html).toContain(text);
  });

  it("uses the local wordings PDF and source scopes/classes", () => {
    const html = homeQuotePaymentHtml("ar");

    expect(html).toContain(
      '<div data-v-6ee2b800="" class="payment-block" data-test="home-quote-payment">'
    );
    for (const sourceClass of [
      "payment-block__options",
      "payment-block__options-list",
      "payment-block__option-item",
      "payment-block__option-radio",
      "payment-block__option-radio-inner",
      "payment-block__option-radio-inner-icon",
      "payment-block__footer",
      "payment-block__terms",
      "payment-block__payment-conditions",
      "payment-block__ssl",
      "ds-base-radio-button",
      "ds-base-radio-button__input",
      "ds-base-checkbox",
      "ds-base-checkbox__input ds-base-checkbox__input--large",
      "ds-base-checkbox__checkmark",
      "ds-base-link ds-base-link--light ds-base-link--underline",
      "ds-base-link ds-base-link--light ds-base-link--underline ds-base-link--disabled ds-base-link--button",
    ]) {
      expect(hasClassTokens(html, sourceClass)).toBe(true);
    }
    expect(html).toContain('data-v-ebad6025=""');
    expect(html).toContain(
      'href="/qic-product-assets/665be7a7b5502389e1cd.pdf" target="_blank" rel="noopener noreferrer"'
    );
  });

  it("renders wallet buttons and switches to the source-shaped card CTA", () => {
    const apple = homeQuotePaymentButtonHtml("en", state());
    expect(apple).toContain('class="apple-pay"');
    expect(apple).toContain(
      'class="home-payment-wallet-button home-payment-apple-button"'
    );
    expect(apple).toContain('aria-label="Pay with Apple Pay"');
    expect(apple).toContain("background: #000");
    expect(apple).toContain('class="home-payment-wallet-logo"');
    expect(apple).toContain('data-test="home-payment-submit"');

    const google = homeQuotePaymentButtonHtml("en", state({ method: "4" }));
    expect(google).toContain('id="gp-btn" class="google-pay"');
    expect(google).toContain(
      'class="home-payment-wallet-button home-payment-google-button"'
    );
    expect(google).toContain('aria-label="Pay with Google Pay"');
    expect(google).not.toContain("apple-pay");

    for (const method of ["1", "0"] as HomePaymentMethod[]) {
      const card = homeQuotePaymentButtonHtml("en", state({ method }));
      expect(card).toContain(
        'class="ds-base-button ds-base-button--large ds-base-button--primary text-medium"'
      );
      expect(card).toContain('data-test="home-payment-submit"');
      expect(card).toContain("Buy now");
      expect(card).toContain('data-v-3b2692f3=""');
      expect(card).not.toContain("home-payment-wallet-button");
    }
  });
});

describe("home quote payment runtime boundaries", () => {
  it("inlines payment assets and has no transport, storage, or wallet SDK calls", () => {
    expect(MODULE_SOURCE).toContain("HOME_PAYMENT_ICON_PATHS");

    for (const forbiddenApi of [
      /\bfetch\s*\(/,
      /\bXMLHttpRequest\b/,
      /\bWebSocket\b/,
      /\bPaymentRequest\b/,
      /\bApplePaySession\b/,
      /\bgoogle\.payments\b/,
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /\bindexedDB\b/,
    ]) {
      expect(MODULE_SOURCE).not.toMatch(forbiddenApi);
    }
  });
});
