import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lifeClassicLimitCoverRows } from "./life-classic-limit-cover-reference";
import { lifeClassicLimitInfoMarkup } from "./life-classic-limit-info-markup";

const observed = [
  ["652000", [150000, 2000, 100000, 100000, 300000]],
  ["1502500", [300000, 2500, 200000, 200000, 800000]],
  ["2503000", [400000, 3000, 300000, 300000, 1500000]],
  ["4553500", [750000, 3500, 400000, 400000, 3000000]],
] as const;

const names = {
  ar: [
    "الوفاة المفاجئة",
    "نفقات الإعادة إلى الوطن",
    "العجز الكلي الدائم",
    "الوفاة لأسباب طبيعية",
    "الوفاة في وسائل النقل العامة أو الطائرات",
  ],
  en: [
    "Accidental loss of life",
    "Repatriation expenses",
    "Permanent total disability",
    "Loss of life due to natural causes",
    "Loss of life on public transport or plane",
  ],
};

describe("Observed Plus More cover reference", () => {
  it.each(["ar", "en"] as const)(
    "retains the source order and all four observed %s breakdowns",
    locale => {
      for (const [maximum, amounts] of observed) {
        const covers = lifeClassicLimitCoverRows(locale, maximum, "plus");
        expect(covers?.map(cover => cover.name)).toEqual(names[locale]);
        expect(covers?.map(cover => cover.amount)).toEqual(amounts);
        expect(covers?.every(cover => cover.description.length > 0)).toBe(true);
        expect(covers?.reduce((total, cover) => total + cover.amount, 0)).toBe(
          Number(maximum)
        );
      }
    }
  );
  it.each(["ar", "en"] as const)(
    "renders five source %s rows without the missing-data paragraph",
    locale => {
      for (const [maximum, amounts] of observed) {
        const markup = lifeClassicLimitInfoMarkup(locale, maximum, "plus");
        expect(markup.match(/data-local-limit-info-cover>/g)).toHaveLength(5);
        expect(markup.match(/class="covers__item-price"/g)).toHaveLength(5);
        expect(markup).toContain(
          'data-reference-status="source-backed-reference"'
        );
        expect(markup).toContain('data-reference-plan="plus"');
        expect(markup).toContain(
          'aria-describedby="life-classic-limit-info-covers"'
        );
        expect(markup).not.toContain(
          'id="life-classic-limit-info-unavailable"'
        );
        for (const amount of amounts)
          expect(markup).toContain(
            new Intl.NumberFormat("en-US").format(amount)
          );
      }
    }
  );
  it("records English dictionary provenance without claiming its live modal was read", () => {
    expect(lifeClassicLimitInfoMarkup("ar", "4553500", "plus")).toContain(
      'data-reference-copy-source="observed-original-dialog"'
    );
    expect(lifeClassicLimitInfoMarkup("en", "4553500", "plus")).toContain(
      'data-reference-copy-source="public-qic-translation-pair"'
    );
  });
  it.each(["ar", "en"] as const)(
    "does not attribute Plus benefits to %s Classic or unknown limits",
    locale => {
      for (const [maximum] of observed) {
        expect(
          lifeClassicLimitCoverRows(locale, maximum, "classic")
        ).toBeNull();
        const markup = lifeClassicLimitInfoMarkup(locale, maximum, "classic");
        expect(markup).toContain(
          'data-reference-status="service-data-unavailable"'
        );
        expect(markup).not.toContain("covers__item-price");
        expect(markup).toContain('id="life-classic-limit-info-unavailable"');
      }
      for (const maximum of [
        "999999",
        "__proto__",
        "constructor",
        "0652000",
        "",
      ])
        expect(lifeClassicLimitCoverRows(locale, maximum, "plus")).toBeNull();
    }
  );
  it("returns isolated reference rows and never modifies an observed amount", () => {
    const covers = lifeClassicLimitCoverRows("ar", "652000", "plus")!;
    covers[0].amount = 1;
    expect(lifeClassicLimitCoverRows("ar", "652000", "plus")![0].amount).toBe(
      150000
    );
  });
  it("has no data service, storage, quote calculator or personal fields", () => {
    const source = readFileSync(
      new URL("./life-classic-limit-cover-reference.ts", import.meta.url),
      "utf8"
    );
    expect(source).not.toMatch(
      /\b(fetch|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|dateOfBirth|leadId|quoteId)\b/
    );
  });
});
