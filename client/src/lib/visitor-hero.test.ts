import { readFileSync, existsSync } from "node:fs";
import { describe, it, expect } from "vitest";

const readHero = (locale: string) =>
  readFileSync(
    new URL(`./products/visitors/${locale}.html`, import.meta.url),
    "utf8"
  );

describe("source normal OCR visitor landing", () => {
  it("positions only dropdown panels, never the form state marker", () => {
    const css = readFileSync(
      new URL("../../public/qic-pages/visitors-normal.css", import.meta.url),
      "utf8"
    );
    expect(css).toContain(".ds-base-dropdown[data-local-dropdown]");
    expect(css).not.toMatch(/visitors"\]\s+\[data-local-dropdown\]\s*\{/);
  });
  it("uses the registry as the sole native coverage owner", () => {
    const home = readFileSync(
      new URL("../pages/Home.tsx", import.meta.url),
      "utf8"
    );
    const controller = readFileSync(
      new URL("./product-controls/visitors.ts", import.meta.url),
      "utf8"
    );
    expect(home).not.toContain("installVisitorCoverageControls");
    expect(controller).toContain(
      "const coverageCleanup = installNativeVisitorCoverageControls("
    );
    expect(controller).not.toContain(
      "const coverageCleanup = installVisitorCoverageControls(root, context)"
    );
  });
  for (const locale of ["ar", "en"]) {
    it(`${locale}: uses normal source scopes and form targets, not the prefill variant`, () => {
      const html = readHero(locale);
      expect(html).toContain('data-v-0fe42313=""');
      expect(html).toContain('data-v-f4af1941=""');
      expect(html).toContain('data-source-state="normal-ocr"');
      expect(html).toContain("data-local-visitor-hero-target");
      expect(html).toContain("data-local-visitor-sticky-target");
      expect(html).not.toMatch(
        /offer-visitors-prefill|main--prefill|main__hero--pending|main__wrapper--single/
      );
      expect(html).not.toMatch(/data-manus|<form|<script|<iframe/);
      expect(html).not.toMatch(/<input[^>]+value=/);
    });

    it(`${locale}: retains the normal hero with the reference inbound coverage cards`, () => {
      const html = readHero(locale);
      const sections = [
        "ooredoo-banner",
        "slider-visitors",
        "landing-includes--visitors",
        "benefit",
        "feedback",
        "landing-download",
        'class="faq ',
      ];
      const positions = sections.map(section => html.indexOf(section));
      expect(positions.every(position => position >= 0)).toBe(true);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(html).not.toContain('class="landing-includes__item"');
      expect(html).toContain("landing-includes__wrapper--visitors-inbound");
      expect(
        html.match(/class="visitors-covers-card visitors-covers-block__card"/g)
      ).toHaveLength(2);
      expect(
        html.match(/class="visitors-covers-card__item-title"/g)
      ).toHaveLength(8);
      expect(html).toContain("visitors-mvhi-block");
      const mvhiTags = html.match(
        /<(?:div|p|img)\b[^>]*class="visitors-mvhi-block(?:__[^" ]*)?(?: [^"]*)?"[^>]*>/g
      );
      expect(mvhiTags).toHaveLength(5);
      for (const tag of mvhiTags ?? []) {
        expect(tag).toContain('data-v-2b053ccb=""');
      }
      expect(html).toContain(
        locale === "ar" ? "تفاصيل التغطية" : "What’s covered"
      );
      expect(html).toContain("64290c0940a45eef993c.png");
      expect(html).toContain("a42abe589f809a3a4cbf.png");
      expect(html).toContain(`aria-controls="visitors-${locale}-health-modal"`);
      expect(html).toContain(
        `aria-controls="visitors-${locale}-belongings-modal"`
      );
      expect(html).not.toContain("data-local-modal-trigger");
      expect(html.match(/data-local-visitor-slide=/g)).toHaveLength(3);
    });

    it(`${locale}: serves all hero/section artwork locally`, () => {
      const html = readHero(locale);
      expect(html).toContain("offer-visitors__image");
      expect(html).toMatch(/viewbox="0 0 104 32"/i);
      const imageRefs = [
        ...html.matchAll(
          /(?:src|srcset)="(\/qic-(?:product-)?assets\/[^" ]+)"/g
        ),
      ];
      expect(imageRefs.length).toBeGreaterThan(3);
      expect(html).not.toMatch(/(?:src|srcset)="https?:/);
      for (const [, ref] of imageRefs) {
        expect(existsSync(new URL(`../../public${ref}`, import.meta.url))).toBe(
          true
        );
      }
    });
  }
});
