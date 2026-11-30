import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { captureForPath } from "./original-flow-pages";
import { productForPath } from "./local-pages";
import quoteCopy from "./visitor-quote-copy.json";

const locales = ["ar", "en"] as const;
type Locale = (typeof locales)[number];

type LocalizedQuoteCopy = {
  labels: Record<string, string>;
  quote: {
    mandatory_block: {
      header: string;
      annotation_1: string;
      cover_1: { name: string; limit: string };
      cover_2: { name: string; limit: string };
      cover_3: { name: string; limit: string };
      price_annotation: string;
      payout_limit: string;
      included: string;
    };
    inbound_block: {
      recommend_label: string;
      header: string;
      annotation: string;
      cover_1: { name: string; limit: string };
      cover_2: { name: string; limit: string };
      cover_3: { name: string; limit: string };
      cover_4: { name: string; limit: string };
      cover_5: { name: string; limit: string };
      price_annotation: string;
      payout_limit: string;
      button: { off: string; on: string };
    };
  };
  health_popup: unknown;
  trip_popup: unknown;
};

const copy = quoteCopy as Record<Locale, LocalizedQuoteCopy>;
const templatePath = (locale: Locale) =>
  new URL(`./original-flows/visitors/${locale}-quote.html`, import.meta.url);
const template = (locale: Locale) => readFileSync(templatePath(locale), "utf8");
const controllerSource = readFileSync(
  new URL("./visitor-quote-controls.ts", import.meta.url),
  "utf8"
);

function countMatches(source: string, pattern: RegExp): number {
  return [...source.matchAll(pattern)].length;
}

function extractTemplate(source: string, kind: "health" | "inbound"): string {
  const start = source.indexOf(`<template data-local-quote-modal="${kind}">`);
  if (start < 0) throw new Error(`Missing ${kind} quote modal template`);
  const end = source.indexOf("</template>", start);
  if (end < 0) throw new Error(`Unclosed ${kind} quote modal template`);
  return source.slice(start, end + "</template>".length);
}

function extractComponent(source: string, component: string): string {
  const start = source.indexOf(`data-source-component="${component}"`);
  if (start < 0) throw new Error(`Missing ${component} source component`);
  const tagStart = source.lastIndexOf("<", start);
  const end = source.indexOf("</article>", start);
  if (tagStart < 0 || end < 0)
    throw new Error(`Unclosed ${component} source component`);
  return source.slice(tagStart, end + "</article>".length);
}

function flattenStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(flattenStrings);
  if (value && typeof value === "object")
    return Object.values(value).flatMap(flattenStrings);
  return [];
}

function renderedText(source: string): string {
  return source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function quoteSourceCopy(locale: Locale): string[] {
  const localized = copy[locale];
  const mandatory = localized.quote.mandatory_block;
  const inbound = localized.quote.inbound_block;
  return [
    ...flattenStrings(mandatory),
    inbound.recommend_label,
    inbound.header,
    inbound.annotation,
    inbound.cover_1.name,
    inbound.cover_1.limit,
    inbound.cover_2.name,
    inbound.cover_2.limit,
    inbound.cover_3.name,
    inbound.cover_3.limit,
    inbound.cover_4.name,
    inbound.cover_4.limit,
    inbound.cover_5.name,
    inbound.cover_5.limit,
    inbound.price_annotation,
    inbound.payout_limit,
    inbound.button.off,
    ...flattenStrings(localized.health_popup),
    ...flattenStrings(localized.trip_popup),
  ];
}

function renderedQuoteLabelStrings(locale: Locale): string[] {
  const labels = copy[locale].labels;
  return [
    labels.policy_date,
    labels.qlm_quote_header,
    labels.qlm_phone,
    labels.qlm_nationality,
    labels.qlm_country,
    labels.qlm_passport,
    labels.qlm_passport_exp,
    labels.qlm_relationship,
    labels.qic_user_dob,
    labels.qic_user_gender,
    labels.qic_user_contacts_email,
    labels.qic_quote_learn_more,
    labels.qic_quote_payment_select,
    labels.qic_quote_payment_bank_card,
    labels.qic_quote_payment_naps,
    labels.qic_quote_checkout_total,
    labels.qic_qar,
    labels.qlm_add_visitor,
    labels.qlm_delete,
  ];
}

function localAssetPaths(source: string): string[] {
  return [...source.matchAll(/(?:src|href)="(\/qic-[^"?#]+)"/g)].map(
    match => match[1]
  );
}

function publicAssetPath(assetPath: string): string {
  return fileURLToPath(new URL(`../../public${assetPath}`, import.meta.url));
}

describe("Visitors quote source contract", () => {
  it("registers both local quote routes with the visitors product", () => {
    for (const locale of locales) {
      const path = `/${locale}/visitors/quote`;
      expect(captureForPath(path)).toMatchObject({
        productId: "visitors",
        locale,
        route: "visitors/quote",
        htmlKey: `visitors/${locale}-quote.html`,
        styleHref: "/qic-pages/visitors-quote.css?v=quote-v33-r1",
        provenance: "public-template",
      });
      expect(productForPath(path)?.id).toBe("visitors");
    }
  });

  it("keeps the native flow header in its container and uses a Quote heading-2", () => {
    for (const locale of locales) {
      const source = template(locale);
      expect(source).toMatch(
        new RegExp(
          `<main[^>]+data-local-visitor-quote[^>]+data-locale="${locale}"[^>]+data-product-id="visitors"`
        )
      );
      expect(source).toMatch(
        /<section class="flow[^\"]*flow--quote[^"]*"[^>]*>[\s\S]*?<div class="flow__container"[^>]*>[\s\S]*?<div class="flow__header"/
      );
      expect(source).toMatch(
        /<h1[^>]*class="[^"]*\bheading-2\b[^"]*"[^>]*data-source-i18n-key="qlm_quote_header"/
      );
      expect(source).toContain('data-source-component="QuoteSection"');
      expect(source).toContain('data-source-component="QuoteInsuredList"');
    }
  });

  it("keeps Health and Inbound as native source offers with exact copy, rows, and empty initial price placeholders", () => {
    for (const locale of locales) {
      const source = template(locale);
      const localized = copy[locale];
      const health = extractComponent(source, "HealthCoverage");
      const inbound = extractComponent(source, "InboundAddon");

      for (const value of [
        ...renderedQuoteLabelStrings(locale),
        ...quoteSourceCopy(locale),
      ]) {
        expect(
          source.replace(/&nbsp;|\u00a0/g, " "),
          `${locale} missing source copy: ${value}`
        ).toContain(value);
      }

      expect(health).toContain(localized.quote.mandatory_block.annotation_1);
      expect(
        countMatches(health, /class="ds-cell product-card-content__row"/g)
      ).toBe(3);
      for (const limit of ["35,000", "50,000", "10,000"])
        expect(health).toContain(limit);

      expect(
        countMatches(inbound, /class="ds-cell product-card-content__row"/g)
      ).toBe(5);
      expect(inbound).toContain(localized.quote.inbound_block.annotation);
      expect(localized.quote.inbound_block.button).toEqual({
        off: locale === "ar" ? "إضافة" : "Add",
        on: locale === "ar" ? "تمت الإضافة" : "Added",
      });

      const prices = [
        ...source.matchAll(
          /<[^>]*data-local-quote-price[^>]*>([\s\S]*?)<\/[a-z0-9-]+>/gi
        ),
      ].map(match => renderedText(match[1]));
      expect(prices.length).toBeGreaterThan(0);
      for (const price of prices) {
        expect(price).toMatch(/^—/u);
        expect(price).not.toMatch(/\d/);
        expect(price).not.toContain("0");
      }
    }
  });

  it("keeps Health More at five included and two excluded items, without CoversPopup limits, and Trip More at three sections", () => {
    for (const locale of locales) {
      const source = template(locale);
      const healthModal = extractTemplate(source, "health");
      const inboundModal = extractTemplate(source, "inbound");
      const healthSections = [
        ...healthModal.matchAll(
          /<section class="info-card-popup"[\s\S]*?<\/section>/g
        ),
      ].map(match => match[0]);
      const inboundSections = [
        ...inboundModal.matchAll(
          /<section class="info-card-popup"[\s\S]*?<\/section>/g
        ),
      ].map(match => match[0]);

      expect(healthSections).toHaveLength(2);
      expect(
        countMatches(
          healthSections[0],
          /class="ds-cell info-card-popup__item(?: ds-cell--border)?"/g
        )
      ).toBe(5);
      expect(
        countMatches(
          healthSections[1],
          /class="ds-cell info-card-popup__item(?: ds-cell--border)?"/g
        )
      ).toBe(2);
      expect(inboundSections).toHaveLength(3);
      expect(
        inboundSections.map(section =>
          countMatches(
            section,
            /class="ds-cell info-card-popup__item(?: ds-cell--border)?"/g
          )
        )
      ).toEqual([4, 3, 3]);

      expect(source).not.toMatch(
        /data-local-quote-public-limits|covers-modal__limits|Limits information|Maximum QAR 150,000|حدود التأمين/
      );
    }
  });

  it("preserves Add/Edit/Remove hooks, native SVG/assets, and no text-glyph fallbacks", () => {
    for (const locale of locales) {
      const source = template(locale);
      for (const [action, dataTest] of [
        ["add", "add-user-button"],
        ["edit", "edit-user-button"],
        ["remove", "remove-user-button"],
      ]) {
        expect(source).toContain(`data-local-quote-action="${action}"`);
        expect(source).toContain(`data-test="${dataTest}"`);
      }
      expect(source).toContain('data-local-quote-action="expand"');
      expect(source).toContain('data-local-quote-action="inbound-toggle"');
      expect(source).toContain('data-test="inbound-addon-add-button"');
      expect(source).toContain('data-local-quote-addon-label=""');
      expect(source).toContain('data-local-quote-addon-icon=""');
      expect(source).toContain('data-local-extra-visitor-only=""');
      expect(source).toMatch(
        /data-local-extra-visitor-only=""[^>]*data-local-quote-action="remove"[^>]*hidden/
      );

      expect(countMatches(source, /<svg\b/gi)).toBeGreaterThan(0);
      expect(renderedText(source)).not.toMatch(/[✓✎×+]/u);
      for (const assetPath of localAssetPaths(source))
        expect(
          existsSync(publicAssetPath(assetPath)),
          `${locale} missing local quote asset ${assetPath}`
        ).toBe(true);
    }
  });

  it("keeps quote controls free of external QIC submission and persistence machinery", () => {
    expect(controllerSource).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|document\.cookie|navigator\.sendBeacon|https?:\/\//i
    );
    expect(controllerSource).not.toContain("paymentBoundary");
    expect(controllerSource).toContain(
      "context.onNotice(PAYMENT_NOTICE[locale])"
    );
    expect(controllerSource).toContain("syncPayment()");
    expect(controllerSource).toContain(
      'quote.inbound_block.button.${addonSelected ? "on" : "off"}'
    );
  });

  it("discloses the local market estimator in both languages and updates every price slot without pretending an addon is free", () => {
    for (const locale of locales) {
      const source = template(locale);
      expect(source).toContain('data-local-market-notice=""');
      expect(source).toContain(
        locale === "ar" ? "ليس عرض سعر من QIC" : "not a QIC quote"
      );
      expect(source).toContain(
        locale === "ar"
          ? "25 ر.ق لكل شهر ولكل زائر"
          : "QAR 25 per month per visitor"
      );
      expect(source).toContain(
        locale === "ar"
          ? "افتراض محلي، وليس تعرفة سوقية موثقة"
          : "a local assumption, not a verified market tariff"
      );
    }
    expect(controllerSource).toContain("calculateVisitorMarketPrice(");
    expect(controllerSource).toContain("syncPrices();");
    expect(controllerSource).toContain(
      '"health-premium": price.healthPerPerson'
    );
    expect(controllerSource).toContain(
      '"quote-premium": price.healthPerPerson'
    );
    expect(controllerSource).toContain(
      '"inbound-premium": price.addonPerPerson'
    );
    expect(controllerSource).toContain('"addon-premium": price.addonTotal');
    expect(controllerSource).toContain('"total-premium": price.total');
    expect(controllerSource).toContain('"market-estimate"');
    expect(controllerSource).not.toContain("summary.before(formula)");
    for (const locale of locales)
      expect(template(locale)).not.toContain("data-local-market-formula");
  });

  it("keeps the five fixed belongings and trip payout limits separate from premiums in both languages", () => {
    for (const locale of locales) {
      const source = template(locale);
      const addon = source.slice(source.indexOf('class="inbound-addon'));
      for (const limit of ["10,000", "1,500", "1,000", "5,000", "15,000"])
        expect(renderedText(addon)).toContain(limit);
      expect(source).toContain(
        locale === "ar"
          ? "حدود تعويض ثابتة، وليست تكلفة الإضافة"
          : "fixed payout limits, not the add-on price"
      );
    }
  });

  it("retains native child scopes and CellQC padding rather than approximate overrides", () => {
    for (const locale of locales) {
      const source = template(locale);
      const tags = [...source.matchAll(/<[a-z][^>]*>/gi)].map(
        match => match[0]
      );
      for (const [className, scope, minimum] of [
        ["product-card-header__text", "f4559333", 2],
        ["product-card-header__description", "f4559333", 2],
        ["product-card-content__title", "42b257b0", 8],
        ["health-coverage__footer", "ff275edc", 1],
        ["health-coverage__learn-more", "ff275edc", 1],
        ["inbound-addon__footer", "9ad201e0", 1],
        ["inbound-addon__learn-more", "9ad201e0", 1],
        ["modal-content__title", "d46d1cc3", 2],
        ["modal-content__footer", "d46d1cc3", 2],
        ["info-card-popup__header-cell", "794c3923", 5],
        ["info-card-popup__item-wrapper", "794c3923", 17],
        ["ds-cell__inner", "af5179a0", 30],
        ["accordion-header", "a438a573", 1],
        ["list-insured__bottom", "9e33ec65", 1],
        ["list-insured__controls", "9e33ec65", 1],
        ["quote__checkout", "204ce1f2", 1],
        ["quote__checkout-list", "204ce1f2", 1],
      ] as const) {
        const owned = tags.filter(tag =>
          tag
            .match(/class="([^"]*)"/)?.[1]
            .split(/\s+/)
            .includes(className)
        );
        expect(owned.length, `${locale} ${className}`).toBeGreaterThanOrEqual(
          minimum
        );
        for (const tag of owned) expect(tag).toContain(`data-v-${scope}=""`);
      }
      expect(source).toContain("--v5d53dc44:var(--spacing-2)");
      expect(source).toContain("--v5d53dc44:var(--spacing-4)");
      expect(source).toContain("--v5d53dc44:var(--spacing-6)");
      expect(source).toContain('class="product-card__footer"');
      expect(source).toContain('style="grid-column:span 2"');
    }
    const css = readFileSync(
      new URL("../../public/qic-pages/visitors-quote.css", import.meta.url),
      "utf8"
    );
    expect(css).toContain(
      ":is(main[data-local-visitor-quote],body:has(main[data-local-visitor-quote])) .info-card-popup__item-wrapper[data-v-794c3923]"
    );
    expect(css).toContain("grid-template-columns:24px 1fr auto;display:grid");
    expect(css).toMatch(
      /@media\s+\(width<=568px\).*modal-content__title\[data-v-d46d1cc3\]\{font-size:20px;line-height:24px\}/
    );
    expect(css).toMatch(
      /@media\s+\(width<=768px\).*modal-content__footer\[data-v-d46d1cc3\]\{padding:var\(--spacing-5\) 0;flex-direction:column\}/
    );
    expect(css).not.toContain(".product-card-content__title .quote-icon{");
    expect(css).not.toContain(
      "body:has(main[data-local-visitor-quote]) .modal-content__title{"
    );
  });

  it("binds all five addon row symbols and the native selected-only summary to selection", () => {
    for (const locale of locales) {
      const source = template(locale);
      expect(countMatches(source, /data-local-quote-row-icon=""/g)).toBe(5);
      expect(countMatches(source, /data-local-addon-row-symbol="on"/g)).toBe(5);
      expect(countMatches(source, /data-local-addon-row-symbol="off"/g)).toBe(
        5
      );
      expect(source).toContain('data-local-quote-addon-summary=""');
      expect(source).toContain('data-local-quote-person-count=""');
      expect(source).toContain('data-local-quote-per-person=""');
      expect(source).toContain('data-source-i18n-key="per_person"');
      expect(source).toContain('class="quote__checkout-list-wrapper--inbound"');
      expect(source).toContain('class="quote__checkout-list-item total-price"');
    }
    expect(controllerSource).toContain("summary.hidden = !addonSelected");
    expect(controllerSource).toContain("symbol.dataset.localAddonRowSymbol");
    expect(controllerSource).toContain(
      "personCount.hidden = data.visitors.length <= 1"
    );
  });

  it("renders the observed payment card: title, summary, then PaymentBlockQC with four methods in source order", () => {
    const expected = {
      en: {
        title: "Select payment method",
        labels: [
          "Apple Pay",
          "Google Pay",
          "Credit or&nbsp;debit&nbsp;card",
          "Qatari debit card",
        ],
        terms: "Terms &amp; Conditions,",
        checkout: "Buy Now",
        below: "By continuing, you agree to our",
      },
      ar: {
        title: "إختر طريقة الدفع",
        labels: [
          "Apple Pay",
          "Google Pay",
          "بطاقة ائتمان أو خصم",
          "بطاقة خصم قطرية",
        ],
        terms: "الشروط والأحكام",
        checkout: "متابعة",
        below: "بمتابعتك فإنك توافق على",
      },
    } as const;
    for (const locale of locales) {
      const source = template(locale);
      const start = source.indexOf('data-source-component="QuotePayment"');
      expect(start).toBeGreaterThan(0);
      const payment = source.slice(start);
      const e = expected[locale];
      expect(payment).toMatch(
        /<h3[^>]*class="heading-6 payment-title"[^>]*>\s*/
      );
      expect(payment).toContain(e.title);
      expect(payment.indexOf("payment-title")).toBeLessThan(
        payment.indexOf('data-source-component="PriceSummary"')
      );
      expect(
        payment.indexOf('data-source-component="PriceSummary"')
      ).toBeLessThan(payment.indexOf('data-source-component="PaymentBlockQC"'));
      const inputs = [
        ...payment.matchAll(/<input\b[^>]*name="card"[^>]*>/g),
      ].map(match => match[0]);
      expect(inputs.map(input => input.match(/value="([^"]*)"/)?.[1])).toEqual([
        "2",
        "3",
        "0",
        "1",
      ]);
      for (const input of inputs) expect(input).not.toContain("disabled");
      expect(inputs.filter(input => input.includes("checked"))).toEqual([
        inputs[2],
      ]);
      let cursor = 0;
      for (const label of e.labels) {
        const at = payment.indexOf(label, cursor);
        expect(at, `${locale} ${label}`).toBeGreaterThan(cursor);
        cursor = at;
      }
      expect(payment).toMatch(/<input[^>]*id="acceptCheck"[^>]*checked=""/);
      expect(payment).toContain(
        'href="/pdf/visitors/terms-and-conditions.pdf"'
      );
      expect(payment).toContain(e.terms);
      expect(payment).toContain(e.checkout);
      expect(payment).toContain(e.below);
      expect(payment).toContain('data-local-quote-pay="checkout"');
      expect(payment).toContain('data-local-quote-pay="apple"');
      expect(payment).toContain('data-local-quote-pay="google"');
      expect(payment).toContain('data-local-quote-action="payment-terms"');
      expect(payment).not.toMatch(
        /quote-payment-boundary|data-local-market-formula|<form|card-number|cvv|https?:\/\/[^"]*(dibsy|checkout|pay\.)/i
      );
      const terms = readFileSync(
        new URL(
          `./original-flows/visitors/${locale}-payment-terms.html`,
          import.meta.url
        ),
        "utf8"
      );
      expect(terms).toContain("ds-modal--center");
      expect(terms).toContain(locale === "ar" ? "إغلاق" : "Close");
    }
    for (const asset of [
      "/pdf/visitors/terms-and-conditions.pdf",
      "/qic-quote-assets/dark_gpay.svg",
    ])
      expect(existsSync(publicAssetPath(asset)), asset).toBe(true);
    expect(controllerSource).toContain('paymentMethod = "0"');
    expect(controllerSource).toContain("ds-payment-block__terms--error");
  });
});
