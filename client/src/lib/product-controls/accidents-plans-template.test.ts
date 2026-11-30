import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCIDENTS_PLANS } from "./accidents-plans-data";

const read = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-payment-select-plan.html`,
      import.meta.url
    ),
    "utf8"
  );

const tags = (html: string, name: string): string[] =>
  html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];

const nextPath =
  "M12.7071 4.79289C12.3166 4.40237 11.6834 4.40237 11.2929 4.79289C10.9024 5.18342 10.9024 5.81658 11.2929 6.20711L16.5858 11.5H5C4.44772 11.5 4 11.9477 4 12.5C4 13.0523 4.44772 13.5 5 13.5H16.5858L11.2929 18.7929C10.9024 19.1834 10.9024 19.8166 11.2929 20.2071C11.6834 20.5976 12.3166 20.5976 12.7071 20.2071L19.7071 13.2071C20.0976 12.8166 20.0976 12.1834 19.7071 11.7929L12.7071 4.79289Z";

describe("native accidents payment-select-plan templates", () => {
  it.each(["ar", "en"] as const)(
    "renders the complete %s native shell and source-scoped plan DOM",
    locale => {
      const html = read(locale);
      const main = tags(html, "main")[0] ?? "";
      const page = tags(html, "section").find(tag =>
        tag.includes("pab-payment-select-plan")
      );
      expect(main).toContain(
        `data-product-id="accidents-flow-payment-select-plan" data-original-flow-product="accidents" data-original-flow-locale="${locale}"`
      );
      expect(main).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      expect(main).toContain(`lang="${locale}"`);
      expect(page).toContain(
        `class="page-inbound${locale === "ar" ? " rtl" : ""} pab-payment-select-plan" locale="${locale}"`
      );
      expect(html).toContain('class="boxForm"');
      expect(html).not.toContain('class="boxForm paymentForm"');
      expect(html).toContain('class="loader formLoader"');
      expect(html).toContain('style=""');
      expect(html).toMatch(/<div class="logo_add"><span>/);
      expect(html).toContain('class="boxForm_header"');
      expect(html).not.toMatch(/class="boxForm_header"[^>]*data-v-5d23af8b/);
      expect(html).toContain('class="boxForm_step5"');
      expect(html).not.toContain('class="progress"');
      expect(html).not.toContain("native-help-inert");
      expect(html).toMatch(/<\/section>\s*<section class="conctactUs">/);
      expect(html).toMatch(/<\/section><div><\/div>\s*<\/section>\s*<\/main>/);
      expect(html).not.toContain("نحن هنا لنساعدك");
      expect(html).not.toContain("We are here to help");
      expect(html).toContain(
        locale === "ar" ? "هل تحتاج مساعدة؟ اتصل بنا" : "Need Help? Contact Us"
      );
      expect(html).toContain("/qic-product-assets/53dc6041388d14d1218b.svg");
    }
  );

  it.each(["ar", "en"] as const)(
    "renders all eight groups and all 28 default-700 rows in %s",
    locale => {
      const html = read(locale);
      const plan = ACCIDENTS_PLANS.find(value => value.price === 700)!;
      expect(tags(html, "form")).toHaveLength(1);
      expect(
        tags(html, "input").filter(tag => tag.includes('name="policyPrice"'))
      ).toHaveLength(3);
      expect(html).toContain('id="0-scheme"');
      expect(html).toContain('value="local-reference-200"');
      expect(html).toContain('id="1-scheme"');
      expect(html).toContain('value="local-reference-400"');
      expect(html).toContain('id="2-scheme"');
      expect(html).toContain('value="local-reference-700"');
      expect(html).toMatch(/id="2-scheme"[^>]*checked="checked"/);
      expect(html.match(/class="accordion-item"/g) ?? []).toHaveLength(8);
      expect(html.match(/class="accordion-content"/g) ?? []).toHaveLength(8);
      expect(
        html.match(/class="quote__subcover-describe"/g) ?? []
      ).toHaveLength(28);
      expect(html.match(/class="quote__subcover-price"/g) ?? []).toHaveLength(
        27
      );
      expect(html).not.toContain("data-plan-unavailable");
      expect(html).not.toContain("selectPlan__unavailable");
      expect(html).not.toContain("details-unavailable");
      expect(html).not.toContain("unavailable-plan");
      expect(html).not.toContain("schemecode");
      expect(html).not.toContain("getpabquote");
      expect(html).not.toContain("fullPrice");
      expect(html).not.toMatch(/class="accordion-header"[^>]*data-v-5d23af8b/);
      expect(html).not.toMatch(/class="accordion-content"[^>]*data-v-5d23af8b/);
      expect(html).toContain('class="accordion-header" aria-expanded="false"');
      expect(html).toContain(
        'class="accordion-content" style="display: none;"'
      );
      expect(html).toContain(
        locale === "ar"
          ? "الحد الأقصى لعدد جلسات العلاج لكل حادث: 15"
          : "Maximum number of sessions per accident: 15"
      );
      for (const group of plan.groups) {
        expect(html).toContain(group.names[locale].replaceAll("&", "&amp;"));
        expect(html).toContain(group.minimumText[locale]);
        for (const benefit of group.benefits) {
          expect(html).toContain(benefit.names[locale]);
          if (benefit.limit !== null) {
            expect(html).toContain(
              locale === "ar"
                ? `ر.ق‎ ${benefit.limit.toLocaleString("en-US")}`
                : `QAR ${benefit.limit.toLocaleString("en-US")}`
            );
          }
        }
      }
    }
  );

  it.each(["ar", "en"] as const)(
    "keeps %s free of source actions, private fields, and non-native embeds",
    locale => {
      const html = read(locale);
      expect(html).not.toMatch(
        /<script|<noscript|<iframe|<object|\son\w+\s*=|\saction=|\sformaction=/i
      );
      expect(html).not.toMatch(
        /\b(?:email|telephone|callingCode|acceptCheck|qid|passport|dateOfBirth)\b/i
      );
      expect(html).not.toMatch(
        /\b(?:schemecode|getpabquote|fullPrice|discount)\b/i
      );
      expect(
        tags(html, "input").every(input => input.includes('type="radio"'))
      ).toBe(true);
      expect(html).toMatch(/<button[^>]*type="button"[^>]*class="btn mainBtn"/);
      expect(html).toContain('data-v-ed70c6f6=""');
      expect(html).toContain(`d="${nextPath}"`);
      expect(html.match(/class="icon"/g) ?? []).toHaveLength(8);
      expect(html).not.toMatch(/\b(?:100%|provider|contactValue)\b/i);
      expect(locale).toMatch(/^(ar|en)$/);
    }
  );
});
