import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captureForPath } from "./original-flow-pages";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("Classic plans source template contract", () => {
  it.each(["ar", "en"] as const)(
    "keeps the %s source screen free of extra header controls and in-card price notices",
    locale => {
      const other = locale === "ar" ? "en" : "ar";
      const markup = read(
        `./original-flows/life-health/${locale}-classic-flow-plans.html`
      );
      const main = markup.match(/<main\b[^>]*>/)?.[0];
      expect(main).toContain('data-product-id="life-classic-flow-plans"');
      expect(markup).not.toMatch(
        /data-original-flow-language|data-local-classic-back|reference-price-note|flow-header__language-link|flow-header__arrow/
      );
      expect(captureForPath(`/${other}/life-classic/flow/plans`)?.locale).toBe(
        other
      );
      expect(markup).toContain('data-reference-price="438"');
      expect(markup).toContain('data-reference-price="345"');
      expect(markup.match(/data-local-review-slide=/g)).toHaveLength(10);
      expect(markup.match(/data-local-review-index=/g)).toHaveLength(10);
      expect(
        markup.match(/src="\/qic-life-flow-assets\/[^\"]+\.png"/g)
      ).toHaveLength(10);
      expect(markup).toMatch(
        /flow-shell__content-wrapper[\s\S]*flow-shell__main-content[\s\S]*select-plan general-layout[\s\S]*general-layout__main-card[\s\S]*reviews/
      );
      expect(markup).toContain('class="flow-shell__subtitle text-medium"');
      expect(markup).toContain('class="ds-carousel__inner"');
      expect(markup).toContain("ds-progress-bar-named__sub-progress--active");
      expect(markup).not.toMatch(
        /review-card__avatar--unavailable|review-card__date|<script\b|<input\b|<form\b|\bonclick=/i
      );
      if (locale === "en")
        expect(markup).not.toContain('aria-label="خطوات شراء التأمين"');
    }
  );
  it("keeps native Back/language navigation and visible price provenance outside the source capture", () => {
    const page = read("../pages/OriginalFlowPage.tsx");
    expect(page).toContain("data-local-reference-price-note");
    expect(page).toContain('className="qic-original-flow-stage-index"');
    expect(page).toContain('capture?.route === "life-classic/flow/plans"');
    expect(page).toContain('capture.route === "life-classic/flow/limits"');
    expect(page).toContain('${locale === "ar" ? "en" : "ar"}/${capture.route}');
    expect(page).toContain(
      "Screenshot prices are reference-only, not a live quote"
    );
    expect(page).toContain(
      'href={`/${locale}/${capture.previousRoute ?? "life-classic"}`}'
    );
    expect(page.indexOf("data-local-reference-price-note")).toBeGreaterThan(
      page.indexOf("dangerouslySetInnerHTML={markupPayload}")
    );
  });
});
