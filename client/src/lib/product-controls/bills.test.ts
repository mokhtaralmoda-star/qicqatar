import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  BILLS_CALLBACK_PHONE_RULE,
  BILLS_RECOVERED_LOCALE_ROUTES,
  BILLS_PRIVACY_URL,
  billsCallbackValidationCopy,
  billsPrivacyCopy,
  isBillsProductRoute,
} from "./bills";

describe("bills public source rules", () => {
  it("keeps the observed Arabic and English privacy copy distinct", () => {
    expect(billsPrivacyCopy("ar")).toEqual({
      text: "المتابعة تعني موافقتك على",
      linkText: "سياسة الخصوصية",
      targetBlank: false,
    });
    expect(billsPrivacyCopy("en")).toEqual({
      text: "By continuing, you agree to our",
      linkText: "Privacy Policy",
      targetBlank: true,
    });
    expect(BILLS_PRIVACY_URL).toBe(
      "https://qic.online/pdf/QIC_Data_Privacy_Notice.pdf"
    );
  });

  it.each([
    "product/bill-protect",
    "/ar/product/bill-protect?preview=1",
    "en/product/bill-protect#hero-form",
    "bills",
  ])("accepts the local bills route %s", route => {
    expect(isBillsProductRoute(route)).toBe(true);
  });

  it.each(["product/gadget-insurance", "travel-insurance", ""])(
    "does not claim a different product route is bills: %s",
    route => {
      expect(isBillsProductRoute(route)).toBe(false);
    }
  );

  it("keeps the exact privacy block in both localized product pages", () => {
    const ar = readFileSync(
      resolve(__dirname, "../products/bills/ar.html"),
      "utf8"
    );
    const en = readFileSync(
      resolve(__dirname, "../products/bills/en.html"),
      "utf8"
    );
    expect(ar).toContain(
      '<div class="form-car__privacy" data-v-dd5c3cb6=""><p>المتابعة تعني موافقتك على <a href="https://qic.online/pdf/QIC_Data_Privacy_Notice.pdf">سياسة الخصوصية</a></p></div>'
    );
    expect(en).toContain(
      '<div class="form-car__privacy" data-v-dd5c3cb6=""><p>By continuing, you agree to our <a href="https://qic.online/pdf/QIC_Data_Privacy_Notice.pdf" rel="noopener" target="_blank">Privacy Policy</a> </p></div>'
    );
  });

  it("keeps the public callback phone parameters exact and non-guessing", () => {
    expect(BILLS_CALLBACK_PHONE_RULE).toEqual({
      countryCode: "+974",
      inputType: "text",
      inputMode: "numeric",
      visualMask: "+974 0000 0000",
      requiredDigits: 11,
      pattern: null,
      maxLength: null,
    });
  });

  it("does not invent an English validation translation or a protected route", () => {
    expect(billsCallbackValidationCopy("ar")).toBe("يجب أن يتكون من 11 رقم");
    expect(billsCallbackValidationCopy("en")).toBeNull();
    expect(BILLS_RECOVERED_LOCALE_ROUTES).toEqual({
      ar: "/ar/product/bill-protect",
      en: "/en/product/bill-protect",
    });
  });
});
