import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captureForPath } from "./original-flow-pages";
import { recoveredCarPlansPath } from "./car-more-details-controls";

const stages = [
  "plans",
  "select-insurance-plan",
  "insured-info",
  "policy-date",
] as const;
const load = (locale: "ar" | "en", stage: (typeof stages)[number]) =>
  readFileSync(
    new URL(
      `./original-flows/car/recovered-${locale}-${stage}.html`,
      import.meta.url
    ),
    "utf8"
  );
const loadObservedPlans = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `./original-flows/car/observed-${locale}-plans.html`,
      import.meta.url
    ),
    "utf8"
  );

describe("source-backed car downstream templates", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`registers ${locale} source stages and prefers the now-observed plans screen`, () => {
      for (const stage of stages) {
        const capture = captureForPath(
          `/${locale}/car-insurance/flow/${stage}`
        );
        if (stage === "plans") {
          expect(capture?.provenance).toBe("observed");
          expect(capture?.htmlKey).toBe(`car/observed-${locale}-plans.html`);
          expect(capture?.styleHref).toBe(
            `/qic-pages/car-observed-plans-${locale}.css`
          );
          continue;
        }
        if (stage === "insured-info") {
          expect(capture?.provenance).toBe("observed");
          expect(capture?.variantKey).toBe("personal");
          expect(capture?.htmlKey).toBe(
            `car/observed-${locale}-insured-personal.html`
          );
          const company = capture?.variants?.find(
            variant => variant.key === "company"
          );
          expect(company?.provenance).toBe("observed");
          expect(company?.htmlKey).toBe(
            `car/observed-${locale}-insured-company.html`
          );
          continue;
        }
        if (stage === "policy-date") {
          expect(capture?.provenance).toBe("observed");
          expect(capture?.htmlKey).toBe(
            `car/observed-${locale}-policy-date.html`
          );
          expect(capture?.styleHref).toBe(
            `/qic-pages/car-observed-policy-date-${locale}.css`
          );
          expect(capture?.previousRoute).toBe(
            "car-insurance/flow/insured-info"
          );
          expect(capture?.nextRoute).toBe("car-insurance/flow/quote");
          continue;
        }
        expect(capture?.provenance).toBe("public-template");
        expect(capture?.htmlKey).toBe(`car/recovered-${locale}-${stage}.html`);
        expect(
          capture?.sourceUrls?.some(url => url.includes("static.qic.online"))
        ).toBe(true);
        const html = load(locale, stage);
        expect(html).toContain('data-source-template-recovered="true"');
        expect(html).toContain("data-original-flow-language=");
        expect(html).toContain(
          'data-missing-runtime="source-flow-progress-state"'
        );
        expect(html).not.toMatch(/<script\b|<form\b|<iframe\b|\son\w+=/i);
      }
      expect(recoveredCarPlansPath(locale)).toBe(
        `/${locale}/car-insurance/flow/plans`
      );
    });

    it(`retains ${locale} native modal scope and comparison columns without fake quote prices`, () => {
      const html = load(locale, "plans");
      expect(html).toContain("--plans-count: 3;");
      expect(html).toContain("data-v-e64da0a0");
      expect(html).toContain("ds-modal__inner");
      expect(html).toContain("ds-modal__backdrop");
      expect(html).toContain('data-local-modal="comprehensive-details"');
      expect(html).toContain('data-local-modal="tpl-details"');
      expect(html).toContain('data-local-modal="installments"');
      expect(html).not.toMatch(/class="plan-card__price"[^>]*>\s*[^<\s]/);
      expect(html).toMatch(
        /data-source-state="unavailable-quote-reference-branch"[^>]*hidden|hidden[^>]*data-source-state="unavailable-quote-reference-branch"/
      );
    });

    it(`keeps ${locale} identifiers disabled and recovers source gender codes in order`, () => {
      const html = load(locale, "insured-info");
      const identifiers = [
        ...html.matchAll(/<input\b[^>]*name="civilId"[^>]*>/g),
      ];
      expect(identifiers).toHaveLength(1);
      expect(identifiers[0][0]).toContain("disabled");
      expect(html).toMatch(
        /<option\b(?=[^>]*data-source-i18n-key="qic.gender.male")(?=[^>]*value="1")[^>]*>/
      );
      expect(html).toMatch(
        /<option\b(?=[^>]*data-source-i18n-key="qic.gender.female")(?=[^>]*value="2")[^>]*>/
      );
      expect(html.indexOf("qic.gender.male")).toBeLessThan(
        html.indexOf("qic.gender.female")
      );
      expect(html).toContain('data-source-conditional="phoneErrors"');
    });

    it(`retains ${locale} real source order instead of reversing insured-info and policy-date`, () => {
      const insured = captureForPath(
        `/${locale}/car-insurance/flow/insured-info`
      );
      const date = captureForPath(`/${locale}/car-insurance/flow/policy-date`);
      expect(insured?.nextRoute).toBe("car-insurance/flow/policy-date");
      expect(date?.previousRoute).toBe("car-insurance/flow/insured-info");
      expect(date?.nextRoute).toBe("car-insurance/flow/quote");
    });
  }
});

describe("observed car plans templates", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`keeps the observed ${locale} shell, source order, progress, and local modal boundaries`, () => {
      const html = loadObservedPlans(locale);
      expect(html.match(/<main\b/g) ?? []).toHaveLength(1);
      expect(html).not.toMatch(/<body\b|<head\b|<script\b|<form\b|<iframe\b/i);
      expect(html).toContain('data-source-provenance="observed"');
      expect(html).toContain('data-original-flow-step="plans"');
      expect(html).not.toContain('data-source-template-recovered="true"');
      expect(html).toContain(`lang="${locale}"`);
      expect(html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      expect(html).toContain(
        'class="light" data-v-ad2c23af="" style="width: 54%;"'
      );
      expect(html).toContain(
        'class="green" data-v-ad2c23af="" style="width: 45%;"'
      );

      const basic = html.indexOf("plan-card--basic");
      const floating = html.indexOf("plan-card--floating");
      const featured = html.indexOf("plan-card--featured");
      expect(basic).toBeGreaterThan(-1);
      expect(basic).toBeLessThan(floating);
      expect(floating).toBeLessThan(featured);
      expect(html).toContain('class="core-plans__cards core-plans__cards--3"');
      expect(html).toContain('style="--plans-count: 3;"');

      for (const modal of ["tpl-not-covered", "installments", "car-value"]) {
        expect(html).toContain(`data-local-modal="${modal}"`);
        expect(html).toContain(`data-local-modal-close="${modal}"`);
      }
      expect(html).toMatch(
        /<button\b(?=[^>]*data-test="plans-tpl-not-covered")(?=[^>]*data-local-modal-open="tpl-not-covered")[^>]*>/
      );
      expect(html).toMatch(
        /<button\b(?=[^>]*data-test="plans-installments-details")(?=[^>]*data-local-modal-open="installments")[^>]*>/
      );
      expect(html).toMatch(
        /<button\b(?=[^>]*data-test="plans-car-value")(?=[^>]*data-local-modal-open="car-value")[^>]*>/
      );
      expect(html).toContain('data-test="plans-installments-toggle-input"');
      expect(html).toContain('data-local-toggle-input="installments"');
      expect(html).toContain('data-local-runtime-value="omitted"');
      expect(html).toMatch(
        /<button\b(?=[^>]*data-test="car-value-save")(?=[^>]*data-local-action="runtime-car-value-save")[^>]*>/
      );
      expect(html).toMatch(
        /<button\b(?=[^>]*data-test="tpl-not-covered-select-od")(?=[^>]*data-local-action="runtime-plan-selection")[^>]*>/
      );
      expect(html).toMatch(
        /<span\b(?=[^>]*data-test="installment-details-(?:today|monthly|total)")(?=[^>]*data-local-runtime-value="omitted")[^>]*>/
      );
      expect(html).toContain(locale === "ar" ? "11 دفعة" : "11 payments");
      expect(html).not.toContain(locale === "ar" ? "— دفعة" : "— payments");
    });
  }
});
