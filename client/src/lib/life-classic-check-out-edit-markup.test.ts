import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildLifeClassicCheckOutEditMarkup,
  checkoutEditOptions,
  CHECKOUT_EDIT_COPY,
} from "./life-classic-check-out-edit-markup";

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8");

function partyHtml(html: string, party: "policyholder" | "beneficiary") {
  const content = html.split(
    `data-local-checkout-edit-form="${party}" hidden>`
  )[1]!;
  return party === "policyholder"
    ? content.split('data-local-checkout-edit-form="beneficiary"')[0]!
    : content.split("data-local-checkout-edit-footer")[0]!;
}

function expectOrdered(html: string, fields: readonly string[]) {
  const positions = fields.map(field => {
    const match = html.match(
      new RegExp(`data-local-checkout-edit-(?:field|select)="${field}"`)
    );
    return match?.index ?? -1;
  });
  expect(positions.every(position => position >= 0)).toBe(true);
  expect(positions).toEqual([...positions].sort((a, b) => a - b));
}

describe("Source-backed native checkout edit markup", () => {
  it.each(["ar", "en"] as const)(
    "preserves %s policyholder fields and excluded identity fields",
    locale => {
      const html = partyHtml(
        buildLifeClassicCheckOutEditMarkup(locale),
        "policyholder"
      );
      expectOrdered(html, [
        "gender",
        "fullName",
        "dob",
        "maritalStatus",
        "policyStartDate",
        "nationality",
        "occupation",
        "employer",
        "workAddress",
        "sourceOfFund",
        "sourceDescription",
        "phone",
        "email",
      ]);
      expect(html).not.toMatch(
        /data-local-checkout-edit-(?:field|select)="(?:qid|countryOfResidence|relation)"/
      );
      expect(html).toContain(
        "data-local-checkout-edit-source-description hidden"
      );
      expect(html).toContain('maxlength="200"');
      expect(html).toContain('maxlength="190"');
      expect(html.match(/maxlength="50"/g)).toHaveLength(2);
      for (const copy of [
        CHECKOUT_EDIT_COPY[locale].personal,
        CHECKOUT_EDIT_COPY[locale].work,
        CHECKOUT_EDIT_COPY[locale].contact,
      ])
        expect(html).toContain(copy);
    }
  );

  it.each(["ar", "en"] as const)(
    "preserves %s beneficiary field order and source relationship label",
    locale => {
      const html = partyHtml(
        buildLifeClassicCheckOutEditMarkup(locale),
        "beneficiary"
      );
      expectOrdered(html, [
        "gender",
        "fullName",
        "qid",
        "dob",
        "relation",
        "countryOfResidence",
        "nationality",
        "phone",
        "email",
      ]);
      expect(html).toContain(CHECKOUT_EDIT_COPY[locale].relation);
      expect(html).not.toMatch(
        /data-local-checkout-edit-(?:field|select)="(?:maritalStatus|occupation|policyStartDate)"/
      );
      expect(html).toContain('maxlength="11"');
      expect(html).toContain('data-source-country-lock="QA"');
    }
  );

  it.each(["ar", "en"] as const)(
    "keeps both %s birthdays disabled and date-price tooltip present",
    locale => {
      const html = buildLifeClassicCheckOutEditMarkup(locale);
      const birthdays = html.match(
        /<input[^>]*data-local-checkout-edit-field="dob"[^>]*>/g
      )!;
      expect(birthdays).toHaveLength(2);
      birthdays.forEach(input => expect(input).toContain("disabled readonly"));
      expect(html).toContain(CHECKOUT_EDIT_COPY[locale].birthdayTitle);
      expect(html).toContain(CHECKOUT_EDIT_COPY[locale].birthdayDescription);
      const policyDate = html.match(
        /<input[^>]*data-local-checkout-edit-field="policyStartDate"[^>]*>/
      )![0];
      expect(policyDate).not.toMatch(/disabled|readonly/);
      expect(policyDate).toContain('placeholder="DD/MM/YYYY"');
      expect(policyDate).toContain('inputmode="numeric"');
      for (const hook of [
        "holder-gender-selector",
        "holder-full-name-container",
        "holder-date-of-birth",
        "holder-policy-start-date",
        "holder-marital-status",
        "holder-profession-code",
        "holder-source-of-funds-code",
        "holder-phone",
        "beneficiary-qid-number",
        "beneficiary-relationship",
        "beneficiary-country-of-residence",
        "beneficiary-phone",
      ])
        expect(html).toContain(`data-test="${hook}"`);
    }
  );

  it.each(["ar", "en"] as const)(
    "renders source %s Save and Leave confirmation without service or prefilled PII",
    locale => {
      const html = buildLifeClassicCheckOutEditMarkup(locale);
      expect(html).toContain("data-local-checkout-edit-dialog hidden");
      expect(html).toContain("data-local-checkout-edit-leave hidden");
      expect(html).toContain(CHECKOUT_EDIT_COPY[locale].save);
      expect(html).toContain(CHECKOUT_EDIT_COPY[locale].leaveTitle);
      expect(html).toContain(CHECKOUT_EDIT_COPY[locale].leaveSubtitle);
      expect(html).toContain(CHECKOUT_EDIT_COPY[locale].keep);
      expect(html).toContain(CHECKOUT_EDIT_COPY[locale].localNote);
      expect(html).not.toMatch(
        /<(?:script|iframe|form)\b|(?:src|href|action)="https?:\/\/|type="file"|autocomplete="cc-|name="(?:pan|cvv|expiry)"/i
      );
      expect(html).not.toMatch(
        /<input[^>]*\bchecked\b|<input[^>]*type="(?:text|tel)"[^>]*\bvalue=/
      );
      const inputs = html.match(/<input[^>]*>/g)!;
      inputs.forEach(input => {
        expect(input).toContain('autocomplete="off"');
        expect(input).toContain('data-private="true"');
        expect(input).toContain('data-hj-suppress=""');
      });
      expect(html.match(/data-local-checkout-edit-search=/g)).toHaveLength(7);
    }
  );

  it("uses verified static option counts and exact relation codes in both languages", () => {
    for (const locale of ["ar", "en"] as const) {
      expect(checkoutEditOptions("maritalStatus", locale)).toHaveLength(4);
      expect(checkoutEditOptions("nationality", locale)).toHaveLength(194);
      expect(checkoutEditOptions("occupation", locale)).toHaveLength(33);
      expect(checkoutEditOptions("sourceOfFund", locale)).toHaveLength(6);
      expect(checkoutEditOptions("countryOfResidence", locale)).toHaveLength(
        213
      );
      expect(
        checkoutEditOptions("relation", locale).map(row => row.value)
      ).toEqual([
        "001",
        "002",
        "003",
        "004",
        "005",
        "006",
        "007",
        "008",
        "009",
        "010",
        "011",
      ]);
      for (const kind of ["nationality", "countryOfResidence"] as const)
        expect(
          checkoutEditOptions(kind, locale).every(
            row => row.value && row.value !== "null" && row.title
          )
        ).toBe(true);
    }
    expect(checkoutEditOptions("relation", "ar")[5]?.title).toBe("بنت");
    expect(
      checkoutEditOptions("countryOfResidence", "en").some(
        row => row.value === "144" && row.title === "Qatar"
      )
    ).toBe(true);
  });

  it("loads the isolated edit stylesheet through both locale wrappers", () => {
    for (const locale of ["ar", "en"])
      expect(
        read(`../../public/qic-pages/life-classic-flow-check-out-${locale}.css`)
      ).toContain("/qic-pages/check-out-edit.css?v=checkout-edit-v22-r1");
    const css = read("../../public/qic-pages/check-out-edit.css");
    expect(css).toContain(
      'main[data-product-id="life-classic-flow-check-out"]'
    );
    expect(css).toContain(".checkout-edit__leave");
    expect(css).toContain(".checkout-edit__menu");
    expect(css).not.toContain("https://");
  });
});
