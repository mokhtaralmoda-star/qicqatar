import { describe, expect, it } from "vitest";
import {
  RETIREMENT_EMPTY_VALIDATION_COPY,
  RETIREMENT_NOT_SENT_NOTICE,
  RETIREMENT_RECOVERED_SCREENS,
  RETIREMENT_SOURCE_FIELD_ORDER,
  RETIREMENT_SUCCESS_COPY,
  retirementSuccessMarkup,
  validateRetirementOffer,
} from "./retirement";

describe("retirement public inline offer validation", () => {
  it("keeps the recovered source field order and only published rules", () => {
    expect(RETIREMENT_SOURCE_FIELD_ORDER.map(field => field.id)).toEqual([
      "full-name",
      "phone",
      "email",
      "privacy-consent",
    ]);
    expect(RETIREMENT_SOURCE_FIELD_ORDER[1]).toMatchObject({
      required: true,
      inputMode: "numeric",
      sourceRule: "presence-only",
    });
    expect(RETIREMENT_SOURCE_FIELD_ORDER[2]).toMatchObject({
      required: false,
      inputMode: "email",
      sourceRule: "none",
    });
    expect(RETIREMENT_RECOVERED_SCREENS).toEqual({
      ar: ["inline-offer", "inline-offer-validation"],
      en: ["inline-offer"],
    });
  });

  it("reproduces the observed Arabic empty-click errors in source order", () => {
    expect(
      validateRetirementOffer(
        { fullName: "", phone: "", email: "", privacyAgreed: false },
        "ar"
      )
    ).toEqual({
      fullName: "املأ الحقل",
      phone: "أدخل رقم جوالك",
      privacy: "يرجى الموافقة على الشروط للمتابعة",
      firstInvalid: "full-name",
      valid: false,
    });
  });

  it("does not invent an email error or a stricter phone regex", () => {
    expect(
      validateRetirementOffer(
        {
          fullName: "Local preview",
          phone: "123",
          email: "not-an-email",
          privacyAgreed: true,
        },
        "ar"
      )
    ).toEqual({
      fullName: null,
      phone: null,
      privacy: null,
      firstInvalid: null,
      valid: true,
    });
  });

  it("keeps the English error surface unknown rather than fabricating translated copy", () => {
    expect(RETIREMENT_EMPTY_VALIDATION_COPY.en).toEqual({
      "full-name": null,
      phone: null,
      privacy: null,
    });
    expect(
      validateRetirementOffer(
        { fullName: "", phone: "", privacyAgreed: false },
        "en"
      )
    ).toMatchObject({
      firstInvalid: "full-name",
      valid: false,
      fullName: null,
      phone: null,
      privacy: null,
    });
  });

  it("requires only the three observed required fields", () => {
    expect(
      validateRetirementOffer(
        { fullName: "  ", phone: "+974 0000 0000", privacyAgreed: true },
        "ar"
      )
    ).toMatchObject({
      fullName: "املأ الحقل",
      phone: null,
      privacy: null,
      firstInvalid: "full-name",
      valid: false,
    });
    expect(
      validateRetirementOffer(
        { fullName: "Local preview", phone: "0000", privacyAgreed: false },
        "ar"
      )
    ).toMatchObject({
      fullName: null,
      phone: null,
      privacy: "يرجى الموافقة على الشروط للمتابعة",
      firstInvalid: "privacy",
      valid: false,
    });
  });

  it("exposes a local no-submit notice instead of a quote or success claim", () => {
    expect(RETIREMENT_NOT_SENT_NOTICE.ar).toContain("لم يتم إرسال");
    expect(RETIREMENT_NOT_SENT_NOTICE.en).toContain(
      "no quote request was sent"
    );
  });
  it("renders the source success state in source order with source copy", () => {
    expect(RETIREMENT_SUCCESS_COPY.ar).toEqual({
      heading: "تم إرسال طلب معاودة الاتصال",
      subheading: "سنعاود الاتصال بك خلال يوم عمل واحد",
      close: "إغلاق",
    });
    expect(RETIREMENT_SUCCESS_COPY.en.heading).toBe("Callback request sent");
    expect(RETIREMENT_SUCCESS_COPY.en.close).toBe("Close");
    for (const locale of ["ar", "en"] as const) {
      const html = retirementSuccessMarkup(locale);
      const order = [
        "retirement-form grid-group-small",
        "retirement-form__state-icon retirement-form__state-icon--success",
        "--colorIcnSrfSuccessGreen",
        "retirement-form__header heading-3",
        "retirement-form__subheader text-regular",
        "ds-base-button--medium ds-base-button--outline",
        RETIREMENT_SUCCESS_COPY[locale].close,
      ].map(token => html.indexOf(token));
      expect(order.every(index => index >= 0)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
      expect(html).not.toMatch(/<form|\saction=|fetch|href=/);
    }
  });
});
