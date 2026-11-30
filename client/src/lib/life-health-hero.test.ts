import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sourceHeadings = {
  ar: "أمّن كل جوانب حياتك في مكان واحد",
  en: "Insure every aspect",
};
const sourceButtons = { ar: "استكشاف المنتجات", en: "Explore products" };

const pageFor = (locale: string) =>
  readFileSync(
    new URL(`./products/life-health/${locale}.html`, import.meta.url),
    "utf8"
  );

const heroFor = (html: string) => {
  const hero = html.match(
    /<section\b[^>]*class="unified-offer"[^>]*>[\s\S]*?<\/section>/
  )?.[0];
  if (!hero) throw new Error("Missing Life & Health hero");
  return hero;
};

describe("hydrated public Life & Health hero", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`${locale}: renders source content rather than a permanent skeleton`, () => {
      const hero = heroFor(pageFor(locale));
      expect(hero).not.toContain("unified-offer__wrapper--skeleton");
      expect(hero).not.toContain("ds-skeleton");
      expect(hero).toContain(sourceHeadings[locale]);
      expect(hero).toContain(sourceButtons[locale]);
      expect(hero).toContain('data-v-993169af=""');
      expect(hero).toContain('data-v-94fa2a1c=""');
      expect(hero).toContain('data-local-action="scroll"');
      expect(hero).toContain('data-local-target="medical-products"');
      expect(hero).not.toMatch(/<form|<script|<iframe|\son\w+=|data-manus/);
    });

    it(`${locale}: serves the original hero media locally and preserves all product links`, () => {
      const html = pageFor(locale);
      const hero = heroFor(html);
      const images = [
        ...hero.matchAll(/src="(\/qic-(?:product-)?assets\/[^" ]+)"/g),
      ];
      expect(images.length).toBeGreaterThan(0);
      for (const [, ref] of images)
        expect(existsSync(new URL(`../../public${ref}`, import.meta.url))).toBe(
          true
        );
      expect(hero).not.toMatch(/(?:src|poster)="https?:/);
      expect(html).toContain('id="medical-products"');
      for (const route of [
        "life-classic",
        "medical-insurance",
        "personal-accident-insurance",
        "critical-illness-insurance",
        "income-protection-insurance",
        "woman-insurance",
      ])
        expect(html).toContain(`/${locale}/${route}`);
    });
  }
});
