import { describe, expect, it } from "vitest";
import {
  lifeClassicLimitCoverRows,
  lifeClassicLimitOptions,
} from "./life-classic-limit-cover-reference";
import { lifeClassicLimitInfoMarkup } from "./life-classic-limit-info-markup";

describe("Classic limits reference", () => {
  it("keeps the original Classic limits rows and prices", () => {
    expect(lifeClassicLimitOptions.classic).toEqual({
      basic: { coverage: 150000, price: 345 },
      plus: { coverage: 300000, price: 655 },
      ideal: { coverage: 450000, price: 980 },
      full: { coverage: 600000, price: 1325 },
    });
    expect(lifeClassicLimitOptions.plus.basic).toEqual({
      coverage: 652000,
      price: 438,
    });
  });
  it("renders the observed Arabic Classic Basic More dialog", () => {
    const covers = lifeClassicLimitCoverRows("ar", "150000", "classic");
    expect(covers).toEqual([
      {
        name: "الوفاة المفاجئة",
        description: "دفعة لمرة واحدة في حالة الوفاة نتيجة حادث",
        amount: 100000,
      },
      {
        name: "الوفاة لأسباب طبيعية",
        description: "دفعة لمرة واحدة في حالة الوفاة بسبب حالة صحية حرجة",
        amount: 50000,
      },
    ]);
    const markup = lifeClassicLimitInfoMarkup("ar", "150000", "classic");
    expect(markup).toContain("الحد الأقصى: 150,000 ر.ق");
    expect(markup).toContain("100,000 ر.ق");
    expect(markup).toContain("50,000 ر.ق");
    expect(markup).toContain('data-reference-plan="classic"');
    expect(markup).not.toContain('id="life-classic-limit-info-unavailable"');
  });
  it.each(["ar", "en"] as const)(
    "gives every %s Classic limit two covers summing to its total",
    locale => {
      for (const option of Object.values(lifeClassicLimitOptions.classic)) {
        const covers = lifeClassicLimitCoverRows(
          locale,
          String(option.coverage),
          "classic"
        );
        expect(covers).toHaveLength(2);
        expect(covers?.reduce((sum, cover) => sum + cover.amount, 0)).toBe(
          option.coverage
        );
        const markup = lifeClassicLimitInfoMarkup(
          locale,
          String(option.coverage),
          "classic"
        );
        expect(markup.match(/data-local-limit-info-cover>/g)).toHaveLength(2);
      }
    }
  );
});
