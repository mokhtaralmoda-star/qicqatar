import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const read = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-user-contacts.html`,
      import.meta.url
    ),
    "utf8"
  );
const tags = (html: string, name: string) =>
  html.match(new RegExp(`<${name}\\b[^>]*>`, "g")) ?? [];
const personalInputs = (html: string) =>
  tags(html, "input").filter(input =>
    /name="(?:callingCode|telephone|email|acceptCheck)"/.test(input)
  );

describe("native accidents contacts templates", () => {
  it.each(["ar", "en"] as const)(
    "keeps %s native DOM, inert fields, full country catalog, and stored promo",
    locale => {
      const html = read(locale);
      const main = tags(html, "main")[0];
      for (const attribute of [
        'data-product-id="accidents-flow-user-contacts"',
        'data-original-flow-product="accidents"',
        `data-original-flow-locale="${locale}"`,
      ])
        expect(main).toContain(attribute);
      const page = tags(html, "section").find(tag =>
        tag.includes("pab-user-contacts")
      )!;
      expect(page).toContain(
        `class="page-inbound${locale === "ar" ? " rtl" : ""} pab-user-contacts"`
      );
      expect(page).toContain(`locale="${locale}"`);
      expect(html).toContain(
        locale === "ar" ? "أدخل معلومات الاتصال بك" : "Enter Your Contacts"
      );
      const form = tags(html, "form")[0];
      for (const attribute of [
        'class="boxForm_step8"',
        'data-local-demo-form=""',
        'data-original-flow-form=""',
      ])
        expect(form).toContain(attribute);
      const button = tags(html, "button").find(tag =>
        tag.includes('class="btn mainBtn"')
      )!;
      expect(button).toContain('type="button"');
      expect(button).toContain(
        'data-local-action="accidents-contacts-continue"'
      );
      for (const field of ["phone", "country", "email", "accept"])
        expect(html).toContain(`data-accidents-contacts-${field}=""`);
      const country = tags(html, "input").find(tag =>
        tag.includes('name="callingCode"')
      )!;
      expect(country).toContain('placeholder="+974"');
      expect(country).toContain('readonly="readonly"');
      const checkbox = tags(html, "input").find(tag =>
        tag.includes('name="acceptCheck"')
      )!;
      for (const attribute of [
        'type="checkbox"',
        'checked="checked"',
        'disabled=""',
      ])
        expect(checkbox).toContain(attribute);
      expect(
        tags(html, "template").some(tag =>
          tag.includes('data-accidents-contacts-promo=""')
        )
      ).toBe(true);
      expect(html).toContain('class="promocodeApplyInput__input"');
      const promo = tags(html, "input").find(tag =>
        tag.includes('name="promocode"')
      )!;
      for (const attribute of [
        'autocomplete="off"',
        'data-hj-suppress=""',
        'data-private="true"',
        'disabled=""',
      ])
        expect(promo).toContain(attribute);
      expect(html).toContain('class="reminder"');
      expect(html).toContain(
        locale === "ar"
          ? "جميع البيانات التي نجمعها محمية"
          : "All the data we collect is protected"
      );
      expect(html).toContain('data-local-action="blocked-submit"');
      expect(html).toContain("/qic-product-assets/53dc6041388d14d1218b.svg");
      expect(html).not.toMatch(
        /<script|<iframe|<object|\son\w+\s*=|\saction=|\sformaction=/i
      );
      expect(tags(html, "form")).toHaveLength(1);
      expect(personalInputs(html)).toHaveLength(4);
      for (const input of personalInputs(html)) {
        for (const attribute of [
          'data-hj-suppress=""',
          'data-private="true"',
          'disabled=""',
          'autocomplete="off"',
        ])
          expect(input).toContain(attribute);
        if (!/type="checkbox"/.test(input)) expect(input).toContain('value=""');
      }
      expect(html.match(/class="country-selector__list"/g) ?? []).toHaveLength(
        1
      );
      expect(
        html.match(/country-selector__list__item(?:"|\s)/g) ?? []
      ).toHaveLength(243);
      expect(
        html.match(/iti-flag-small iti-flag [a-z]{2}/g) ?? []
      ).toHaveLength(243);
      const list = tags(html, "div").find(tag =>
        tag.includes('class="country-selector__list"')
      )!;
      expect(list).toContain('style="display: none;"');
      expect(html).toContain(
        'style="transform: translateY(242px) translateX(0px);"'
      );
      expect(html).toContain('data-native-observer-space=""');
      expect(html).toContain('class="conctactUs"');
      expect(html).not.toContain('class="popup"');
    }
  );
});
