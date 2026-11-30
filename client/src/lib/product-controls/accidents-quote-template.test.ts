import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ACCIDENTS_PLANS } from "./accidents-plans-data";

const read = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-quote.html`,
      import.meta.url
    ),
    "utf8"
  );
const compact = (html: string) => html.replace(/\s+/g, " ").trim();
const tags = (html: string, name: string): string[] =>
  html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];
const tagWith = (html: string, name: string, attribute: string): string =>
  tags(html, name).find(tag => tag.includes(attribute)) ?? "";

describe("native accidents quote templates", () => {
  it.each(["ar", "en"] as const)(
    "keeps the source shell, footer, PDF and complete help scope in %s",
    locale => {
      const html = compact(read(locale));
      const main = tagWith(
        html,
        "main",
        'data-product-id="accidents-flow-quote"'
      );
      expect(main).toContain('data-original-flow-product="accidents"');
      expect(main).toContain(`data-original-flow-locale="${locale}"`);
      expect(main).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      expect(main).toContain(`lang="${locale}"`);
      expect(html).toContain(
        `class="page-inbound${locale === "ar" ? " rtl" : ""} pab-quote"`
      );
      expect(html).toMatch(/class="stepQuote"[\s\S]*class="boxForm"/);
      expect(html).toMatch(/<\/section>\s*<section class="conctactUs">/);
      const help = tagWith(html, "div", 'data-local-modal="help"');
      expect(help).toContain('data-v-fe1b85e0=""');
      expect(help).not.toContain("data-v-f29e552a");
      expect(help).toMatch(/\bhidden(?:=|\s|>)/);
      expect(tagWith(html, "div", 'data-local-help-backdrop="true"')).toContain(
        'data-v-fe1b85e0=""'
      );
      expect(tagWith(html, "div", 'class="popup popupSmall"')).toMatch(
        /\bhidden(?:=|\s|>)/
      );
      expect(html).toContain('class="acceptModal"');
      expect(html).toContain(
        locale === "ar" ? "لقد تلقينا طلبك" : "We have received your request"
      );
      expect(html).toContain(
        locale === "ar"
          ? "سيتصل بك فريق خدمة العملاء لمزيد من المساعدة"
          : "Our manager will contact you today before 21:00"
      );
      expect(html).toContain('class="wa"');
      expect(html).toContain(
        'class="vue-phone-number-input maskInp flex maskInp_mini"'
      );
      expect(html).toContain('data-v-2a99813f=""');
      expect(tagWith(html, "input", 'id="InputTel"')).toContain(
        'data-local-phone-owner="accidents-quote"'
      );
      expect(
        tags(html, "button").filter(tag =>
          tag.includes("country-selector__list__item")
        )
      ).toHaveLength(243);
      expect(html).not.toContain("has-calling-code");
      for (const asset of [
        "53dc6041388d14d1218b.svg",
        "51254fe20f3553f6655d.svg#pab",
        "14ac500dd2ea19605c67.svg#classic",
        "14ac500dd2ea19605c67.svg#naps",
        "91a36d41911b7050e39b.svg",
      ])
        expect(html).toContain(`/qic-product-assets/${asset}`);
      expect(html).toContain('href="/pdf/Personal_Accident_Benefit.pdf"');
    }
  );

  it.each(["ar", "en"] as const)(
    "keeps all eight groups, 28 raw benefits and native price text in %s",
    locale => {
      const html = compact(read(locale));
      const plan = ACCIDENTS_PLANS.find(value => value.price === 700)!;
      expect(html.match(/class="quote__inclusive-ng"/g) ?? []).toHaveLength(8);
      expect(html.match(/class="quote__subcover-item"/g) ?? []).toHaveLength(
        28
      );
      expect(html.match(/class="accordion-item"/g) ?? []).toHaveLength(9);
      for (const hook of ["selected-premium", "total-premium"])
        expect(html).toMatch(
          new RegExp(
            `data-local="${hook}"[^>]*>\\s*(?:QAR|ر\\.ق‎) 700\\.00\\s*<\\/span>`
          )
        );
      expect(html).toContain('data-local="inclusive-premium"');
      expect(html).toContain('class="without-discount-top"');
      expect(tagWith(html, "input", 'value="local-credit-card"')).toMatch(
        /\bchecked(?:=|\s|>)/
      );
      expect(tagWith(html, "input", 'value="local-naps"')).not.toMatch(
        /\bchecked(?:=|\s|>)/
      );
      expect(tagWith(html, "input", 'id="acceptCheck"')).toMatch(
        /\bchecked(?:=|\s|>)/
      );
      expect(html).toContain('data-v-22c86534=""');
      expect(html).toContain(
        locale === "ar"
          ? "الحد الأقصى لعدد جلسات العلاج لكل حادث"
          : "Maximum number of sessions per accident"
      );
      expect(html).toContain(
        locale === "ar"
          ? "<span>حدود التأمين:</span> 15"
          : "<span>Insurance Limit:</span> 15"
      );
      for (const group of plan.groups) {
        expect(html).toContain(
          compact(group.names[locale].replaceAll("&", "&amp;"))
        );
        for (const benefit of group.benefits) {
          const name =
            group.index === 6 && benefit.index === 2
              ? locale === "ar"
                ? "الحد الأقصى لعدد جلسات العلاج لكل حادث"
                : "Maximum number of sessions per accident"
              : benefit.names[locale];
          expect(html).toContain(compact(name.replaceAll("&", "&amp;")));
          if (
            benefit.limit !== null &&
            !(group.index === 6 && benefit.index === 2)
          )
            expect(html).toContain(
              locale === "ar"
                ? `ر.ق‎ ${benefit.limit.toLocaleString("en-US")}`
                : `QAR ${benefit.limit.toLocaleString("en-US")}`
            );
        }
      }
    }
  );

  it.each(["ar", "en"] as const)(
    "keeps direct title/period text, five private placeholders without passport and local-only actions in %s",
    locale => {
      const html = compact(read(locale));
      const labels =
        locale === "ar"
          ? [
              "اسمك الكامل",
              "تاريخ الميلاد",
              "رقم البطاقة القطرية",
              "رقم الجوال",
              "البريد الإلكتروني",
            ]
          : [
              "Full Name",
              "Date of Birth",
              "QID Number",
              "Mobile Number",
              "Email Address",
            ];
      labels.forEach(label => expect(html).toContain(label));
      expect(
        html.match(/quote__policy-value">\s*—\s*<\/div>/g) ?? []
      ).toHaveLength(5);
      expect(html).not.toContain(
        locale === "ar" ? "رقم جواز السفر" : "Passport Number"
      );
      expect(html).toMatch(
        /data-local="person-title"[^>]*>[\s\S]*?<\/svg>\s*[^<]+<\/div>/
      );
      expect(html).toMatch(/data-local="policy-period"[^>]*>[^<]+<\/li>/);
      expect(html).not.toMatch(/data-local="policy-(?:start|end)"/);
      for (const action of [
        "local-payment-boundary",
        "local-payment-terms",
        "local-help-submit",
      ])
        expect(html).toContain(`data-local-action="${action}"`);
      expect(html).not.toMatch(
        /<script|<noscript|<iframe|<object|\son\w+\s*=|\saction=|\sformaction=/i
      );
      expect(html).not.toMatch(
        /\b(?:getpabprice|getformdata|pabinsured|getpaymentoptions|getpabquote|schemecode|fullPrice|providerAvailability|navigator\.clipboard|window\.location)\b/i
      );
      expect(tags(html, "main")).toHaveLength(1);
      expect(tags(html, "form")).toHaveLength(1);
    }
  );
});
