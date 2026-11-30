import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lifeClassicLimitInfoMarkup } from "./life-classic-limit-info-markup";

const html = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `./original-flows/life-health/${locale}-classic-flow-limits.html`,
      import.meta.url
    ),
    "utf8"
  );
const style = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../../public/qic-pages/life-classic-flow-limits-${locale}.css`,
      import.meta.url
    ),
    "utf8"
  );

describe("Source-backed local limits page", () => {
  it.each(["ar", "en"] as const)(
    "retains the source %s shell, four RadioQC rows and reference amounts",
    locale => {
      const markup = html(locale);
      expect(markup).toContain('data-product-id="life-classic-flow-limits"');
      expect(markup).toContain('class="policy-limit general-layout"');
      expect(markup.match(/data-local-limit-row=/g)).toHaveLength(4);
      expect(markup.match(/type="radio"/g)).toHaveLength(4);
      expect(markup.match(/data-local-limit-more=/g)).toHaveLength(4);
      for (const amount of ["652000", "1502500", "2503000", "4553500"])
        expect(markup).toContain(`data-reference-coverage="${amount}"`);
      for (const price of ["438", "763", "1120", "1844"])
        expect(markup).toContain(`data-reference-price="${price}"`);
      expect(markup).toContain("ds-base-radio-button--checked");
      expect(markup).toContain("ds-base-badge--success");
      expect(markup).toContain('data-source-state="user-reference-static"');
      expect(markup).toContain("data-local-limits-back");
      expect(markup).toContain("data-local-limits-continue");
      expect(markup.match(/data-local-review-slide=/g)).toHaveLength(10);
      expect(markup.match(/data-local-review-index=/g)).toHaveLength(10);
      expect(markup).toContain("data-local-coverage-open");
      expect(markup).not.toMatch(
        /<script|<form|type="(?:tel|email|date)"|(?:src|href|action)="https?:\/\/|\.pdf|schemeCode|coverAmount/
      );
    }
  );
  it.each(["ar", "en"] as const)(
    "uses distinct, versioned %s styles and preserves source RadioQC state selectors",
    locale => {
      const css = style(locale);
      expect(css).toContain(
        '@import url("/qic-pages/life-classic-flow-coverage.css?v=limits-v12-r2");'
      );
      expect(css).toContain(
        '@import url("/qic-pages/life-classic-flow-limit-info.css?v=limits-v13-r3");'
      );
      expect(css).toContain('main[data-product-id="life-classic-flow-limits"]');
      expect(css).not.toContain(
        'main[data-product-id="life-classic-flow-plans"]'
      );
      expect(css).toContain(".ds-base-radio-button--checked");
      expect(css).toContain("max-width: 800px;");
      expect(css).toContain("max-width: 420px;");
    }
  );
  it.each(["ar", "en"] as const)(
    "keeps the %s source side modal without inventing a Classic cover table",
    locale => {
      const markup = lifeClassicLimitInfoMarkup(locale, "1502500", "classic");
      expect(markup).toContain("ds-modal--side");
      expect(markup).toContain('role="dialog"');
      expect(markup).toContain("1,502,500");
      expect(markup).toContain(
        locale === "ar" ? "حدود التأمين" : "Limits information"
      );
      expect(markup).toContain(
        'data-reference-status="service-data-unavailable"'
      );
      expect(markup).toContain("data-local-limit-info-close");
      expect(markup).not.toContain("covers__item-price");
      expect(markup).not.toMatch(
        /<input|<form|<script|(?:src|href|action)="https?:\/\/|450|370|763/
      );
    }
  );
  it("does not interpolate untrusted amounts into markup", () => {
    const markup = lifeClassicLimitInfoMarkup(
      "ar",
      "<img src=x onerror=alert(1)>"
    );
    expect(markup).not.toContain("onerror");
    expect(markup).not.toContain("<img");
  });
  it("contains no storage, service caller or personal hand-off in the limits adapter", () => {
    const source = readFileSync(
      new URL("./life-classic-flow-limits-controls.ts", import.meta.url),
      "utf8"
    );
    expect(source).not.toMatch(
      /\b(fetch|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|dateOfBirth|leadId|quoteId)\b/
    );
    expect(source).toContain(
      "installLifeClassicFlowPlansControls(root, context)"
    );
    expect(source).toContain('input[type="radio"][data-local-limit-choice]');
    expect(source).toContain('root.removeEventListener("click", click, true)');
  });
});
