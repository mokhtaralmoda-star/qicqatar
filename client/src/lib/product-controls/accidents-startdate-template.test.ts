import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-user-startdate.html`,
      import.meta.url
    ),
    "utf8"
  );

const sourcePath =
  "M12.7071 4.79289C12.3166 4.40237 11.6834 4.40237 11.2929 4.79289";

describe("native accidents start-date templates", () => {
  it.each(["ar", "en"] as const)(
    "keeps the source shell and blank local fields",
    locale => {
      const html = read(locale);
      expect(html).toContain(
        `data-product-id="accidents-flow-user-startdate" data-original-flow-product="accidents" data-original-flow-locale="${locale}"`
      );
      expect(html).toContain(
        `class="page-inbound${locale === "ar" ? " rtl" : ""} pab-user-startdate" locale="${locale}"`
      );
      expect(html).toContain(
        locale === "ar" ? "> فترة التأمين </h1>" : "> Insurance Period </h1>"
      );
      expect(html).toContain('class="switchQuote switchQuote__medium"');
      expect(html).toContain('name="countYears" id="one-year" value="1"');
      expect(html).toContain('name="countYears" id="two-year" value="2"');
      expect(html).toContain(
        "datepicker annual_calendar start_date dob_select big-dob-date"
      );
      expect(html).toContain('name="datepicker" id="datepicker"');
      expect(html).toContain(
        'name="datepicker" id="datepicker" readonly="readonly" class="mainInp calendarInp datepicker-desktop__input acceptInp" value=""'
      );
      expect(html).toContain('class="conctactUs"');
      expect(html).toContain(sourcePath);
      expect(html).not.toMatch(
        /<script|<noscript|<iframe|<object|\son\w+\s*=|data-manus|data-hj-|data-private/i
      );
      expect(html.match(/class="vc-weekday"/g)).toHaveLength(7);
      expect(html).toContain('data-v-74ad501d=""');
      expect(html).toContain('class="vc-highlights ');
      expect(html).not.toMatch(/\b(?:2026|2027|2028|2029|2030)\b/);
      for (const input of html.match(/<input\b[^>]*>/g) ?? [])
        if (!/type="radio"/.test(input)) expect(input).toContain('value=""');
    }
  );
});
