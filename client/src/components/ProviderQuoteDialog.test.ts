import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ProviderQuoteContent,
  providerCarInsuranceUrl,
} from "./ProviderQuoteDialog";

const render = (locale: "ar" | "en", active: boolean) =>
  renderToStaticMarkup(
    createElement(ProviderQuoteContent, { locale, active, onStart: () => {} })
  );

for (const locale of ["ar", "en"] as const) {
  describe(`direct provider form (${locale})`, () => {
    it("does not request the source frame before an explicit visitor action", () => {
      const html = render(locale, false);
      expect(html).not.toContain("<iframe");
      expect(html).toContain("data-provider-quote-start");
      expect(html).toContain("https://qic.online");
      expect(html).toContain(
        locale === "ar"
          ? "وقد تحتاج لإدخالها مجدداً"
          : "You may need to enter it again"
      );
    });

    it("uses only the original HTTPS provider page with no visitor query data", () => {
      const url = providerCarInsuranceUrl(locale);
      expect(url).toBe(`https://qic.online/${locale}/car-insurance`);
      const html = render(locale, true);
      expect(html).toContain("<iframe");
      expect(html).toContain(`src="${url}"`);
      expect(new URL(url).search).toBe("");
      expect(html).toMatch(/referrerpolicy="no-referrer"/i);
      expect(html).toContain("allow-top-navigation-by-user-activation");
      expect(html).not.toContain("allow-top-navigation ");
      expect(html).not.toMatch(/<input\b|<form\b|<script\b/i);
    });

    it("always provides a safe original-window fallback without claiming tested quotes", () => {
      const html = render(locale, true);
      expect(html).toContain(
        `href="https://qic.online/${locale}/car-insurance"`
      );
      expect(html).toContain('target="_blank"');
      expect(html).toContain('rel="noopener noreferrer"');
      expect(html).toContain(
        locale === "ar"
          ? "لم نتحقق من عملها داخل الإطار بعد"
          : "have not yet been verified inside this frame"
      );
    });
  });
}

it("cannot turn an untrusted locale into a different host or query", () => {
  expect(providerCarInsuranceUrl("https://evil.invalid" as "en")).toBe(
    "https://qic.online/en/car-insurance"
  );
});
