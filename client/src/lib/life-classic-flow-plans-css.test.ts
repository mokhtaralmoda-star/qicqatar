import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const stylesheet = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../../public/qic-pages/life-classic-flow-plans-${locale}.css`,
      import.meta.url
    ),
    "utf8"
  );

describe("Classic plans scoped stylesheet contract", () => {
  it.each(["ar", "en"] as const)(
    "keeps the %s source layout and typography declarations scoped",
    locale => {
      const css = stylesheet(locale);

      expect(css).toContain(
        '@import url("/qic-pages/life-classic-flow-coverage.css?v=1e2cbf8");'
      );
      expect(css).toContain(
        'main[data-product-id="life-classic-flow-plans"] *'
      );
      expect(css).toContain("margin: 0;");
      expect(css).toContain("padding: 0;");
      expect(css).toContain("--lh-heading-2: 50px;");
      expect(css).toContain("--lh-heading-2: 54px;");
      expect(css).toContain("line-height: var(--lh-heading-2);");
      expect(css).toContain("white-space: normal;");
      expect(css).toContain(
        'main[data-product-id="life-classic-flow-plans"] .flow-shell__title > h1'
      );
      expect(css).toContain("padding: var(--spacing-7) 100px;");
      expect(css).not.toContain("padding: var(--spacing-7) 100px 48px;");
      expect(css).toContain("@media (width<=1087px)");
      expect(css).toContain("font-size: 24px;");
      expect(css).toContain("line-height: 32px;");
      expect(css).toContain(
        'main[data-product-id="life-classic-flow-plans"] .flow-shell__title.heading-2'
      );
      const header = css.match(
        /main\[data-product-id="life-classic-flow-plans"\] \.flow-header \{([\s\S]*?)\n\}/
      )?.[1];
      expect(header).not.toContain("width: 100%;");
    }
  );
  it.each(["ar", "en"] as const)(
    "puts the actual %s general-layout in a column at the source mobile breakpoint",
    locale => {
      const css = stylesheet(locale);
      const media = css.slice(
        css.indexOf("@media (width<=1087px)"),
        css.indexOf("@media (width<=767px)")
      );
      expect(media).toMatch(
        /\.general-layout\s*\{\s*flex-direction:\s*column;/
      );
      expect(media).toMatch(
        /\.general-layout\s*>\s*\.general-layout__main-card\s*\{\s*max-width:\s*100%;/
      );
    }
  );
  it("scopes modal padding above the page reset and uses the measured source geometry", () => {
    const css = readFileSync(
      new URL(
        "../../public/qic-pages/life-classic-flow-coverage.css",
        import.meta.url
      ),
      "utf8"
    );
    const normalized = css
      .replace(/\s+/g, " ")
      .replace(/\(\s+/g, "(")
      .replace(/\s+\)/g, ")");
    expect(normalized).toContain(
      ':is(main[data-product-id="life-classic-flow-plans"], main[data-product-id="life-classic-flow-limits"]) .qic-life-classic-coverage__root'
    );
    expect(css).toContain("padding: var(--spacing-8);");
    expect(css).toContain("width: min(524px, 100%);");
    expect(css).toContain("padding-inline-end: 12px;");
    expect(normalized).toContain(
      ':is(main[data-product-id="life-classic-flow-plans"], main[data-product-id="life-classic-flow-limits"]) .qic-life-classic-coverage[hidden]'
    );
  });
});
