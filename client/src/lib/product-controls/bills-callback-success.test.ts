import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const read = (path: string) =>
  readFileSync(resolve(__dirname, "..", path), "utf8");

describe("bills callback success (Source HeroForm form-result)", () => {
  it.each([
    [
      "ar",
      "rtl",
      "لقد استلمنا معلوماتك!",
      "سيتواصل معك مسؤول الخدمة قريباً",
      "حسناً",
    ],
    [
      "en",
      "ltr",
      "We got your info!",
      "Our manager will contact you back ",
      "Great",
    ],
  ])(
    "keeps the %s source structure and copy",
    (locale, dir, title, desc, btn) => {
      const html = read(`source-ui/bills-callback-success-${locale}.html`);
      expect(html).toContain(
        `<div class="form-result" data-local-template="bills-callback-success-${locale}" data-local-state="success" data-v-dd5c3cb6="" dir="${dir}">`
      );
      expect(html).toContain(
        '<div class="form-result__icon" data-v-dd5c3cb6=""><img alt="'
      );
      expect(html).toContain("fill='%234C7318'");
      expect(html).toContain(
        `<div class="form-result__title" data-v-dd5c3cb6="">${title}</div>`
      );
      expect(html).toContain(
        `<div class="form-result__description" data-v-dd5c3cb6="">${desc}</div>`
      );
      expect(html).toContain(
        'class="ds-base-button ds-base-button--large ds-base-button--secondary text-medium form-result__btn"'
      );
      expect(html).toContain(
        `<span class="ds-base-button__content-inner" data-v-94fa2a1c="">${btn}</span>`
      );
      expect(html).not.toMatch(
        /<script|\son[a-z]+=|https?:\/\/(?!www\.w3\.org\/2000\/svg)/i
      );
    }
  );

  it("wires bills to the success templates instead of the unavailable note", () => {
    const dialogs = read("source-product-dialogs.ts");
    expect(dialogs).toContain(
      'import billsSuccessAr from "./source-ui/bills-callback-success-ar.html?raw";'
    );
    expect(dialogs).toContain(
      'import billsSuccessEn from "./source-ui/bills-callback-success-en.html?raw";'
    );
    expect(dialogs).not.toContain("addNote(form, locale, true)");
    expect(dialogs).not.toMatch(
      /fetch\(|XMLHttpRequest|localStorage|sessionStorage|sendBillLead/
    );
  });
});
