import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captureForPath, capturedDisplayVariant } from "./original-flow-pages";

for (const locale of ["ar", "en"] as const) {
  describe(`${locale} source load-error display`, () => {
    it("retains the public summary and explicit error variant on the same source route", () => {
      const capture = captureForPath(`/${locale}/car-insurance/flow/quote`)!;
      expect(capture.htmlKey).toBe(`car/observed-${locale}-quote-comp.html`);
      const variant = capturedDisplayVariant(capture, "load-error");
      expect(variant.route).toBe(capture.route);
      expect(variant.provenance).toBe(
        locale === "ar" ? "observed" : "public-template"
      );
      const html = readFileSync(
        new URL(`./original-flows/${variant.htmlKey}`, import.meta.url),
        "utf8"
      );
      expect(html).toContain('data-local-quote-error="true"');
      expect(html).toContain("undefined - undefined");
      expect(html).not.toMatch(
        /<form\b|<script\b|<iframe\b|<input\b|<textarea\b|\son\w+=/i
      );
      expect(html).toContain(`/${locale}/car-insurance/flow/policy-date`);
      expect(html).toContain(
        locale === "ar" ? "عذرا، لقد وقع خطأ ما" : "Something went wrong"
      );
      expect(html).toContain(locale === "ar" ? "إعادة المحاولة" : "Try again");
      expect(html).not.toContain('href="null8000742"');
      expect(html).not.toMatch(/href="https:\/\/(?:wa\.me|api\.whatsapp)/);
      if (locale === "en") {
        expect(html).toContain('data-source-template-recovered="true"');
        expect(html).not.toMatch(/[\u0600-\u06ff]/);
        expect(html).not.toContain("/ar/car-insurance");
      }
    });
  });
}

it("error controls contain no network, browser storage, form submission or pricing calls", () => {
  const code = readFileSync(
    new URL("./car-quote-error-controls.ts", import.meta.url),
    "utf8"
  );
  expect(code).not.toMatch(
    /fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|\.submit\s*\(|getQuotes|postQuotes|\.value\b/
  );
  expect(code).toContain("event.stopImmediatePropagation()");
  expect(code).toContain(".whatsapp-link,.hotline-link");
});
