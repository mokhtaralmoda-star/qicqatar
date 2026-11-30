import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  accidentsNationalityIdPath,
  accidentsQidMask,
  accidentsQidValid,
} from "./accidents-user-id";
import { accidentsRouteKind } from "./accidents";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "../original-flow-pages";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

describe("native public PAB QID page contract", () => {
  it("masks exactly eleven ASCII numeric positions without inventing QID values", () => {
    expect(accidentsQidMask("abc 2-12.345_67890 999")).toBe("21234567890");
    expect(accidentsQidMask("٣٤abc")).toBe("");
    expect(accidentsQidMask("")).toBe("");
    expect(accidentsQidMask("9")).toBe("9");
  });
  it("validates source required/length/start2or3, not identity ownership", () => {
    expect(accidentsQidValid("21234567890")).toBe(true);
    expect(accidentsQidValid("31234567890")).toBe(true);
    for (const value of [
      "",
      "2",
      "2123456789",
      "212345678901",
      "11234567890",
      "41234567890",
      "2a234567890",
      "21234 67890",
      "٢١٢٣٤٥٦٧٨٩٠",
    ])
      expect(accidentsQidValid(value)).toBe(false);
  });
  it("advances only by locale, registers QID back to nationality and members next", () => {
    for (const locale of ["ar", "en"] as const) {
      const path = accidentsNationalityIdPath(locale);
      expect(path).toBe(`/${locale}/personal-accident-insurance/user-id`);
      expect(accidentsRouteKind(`${path}?qid=private#expiry`)).toBe("user-id");
      const capture = captureForPath(path)!;
      const prior = captureForPath(
        `/${locale}/personal-accident-insurance/user-nationality`
      )!;
      expect(nextCapturedPath(prior)).toBe(path);
      expect(previousCapturedPath(capture, "personal-accident-insurance")).toBe(
        `/${locale}/personal-accident-insurance/user-nationality`
      );
      expect(nextCapturedPath(capture)).toBe(
        `/${locale}/personal-accident-insurance/members`
      );
      expect(capture.provenance).toBe("observed");
      expect(
        captureForPath(`/${locale}/personal-accident-insurance/user-startdate`)
      ).toMatchObject({ provenance: "observed", productId: "accidents" });
    }
  });
  it("keeps source order, exact copy, progress, number and expiry help diagrams", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(`../original-flows/accidents/${locale}-user-id.html`);
      expect(html).toContain('data-product-id="accidents-flow-user-id"');
      expect(html).toContain(
        locale === "ar"
          ? "أدخل بيانات البطاقة القطرية الخاصة بك"
          : "Enter your QID details"
      );
      expect(html).toContain("width: 87%;");
      expect(html).toContain("width: 75%;");
      expect(html).toContain('class="boxForm_step4"');
      expect(html.indexOf("data-accidents-qid")).toBeLessThan(
        html.indexOf("data-accidents-id-expiry")
      );
      expect(html).toContain('class="datepicker-desktop__help-icon"');
      expect(html).toContain("data-accidents-id-help");
      expect(html).toContain("accidents-id-help-close");
      expect(html).toContain("/qic-product-assets/pab-qid-guide.png");
      expect(html).toContain("/qic-product-assets/pab-qid-expiry-guide.png");
      expect(html).toContain('class="reminder"');
      expect(html).toContain('class="info-vt info-vt-qid"');
      expect(html).toContain('class="conctactUs"');
      expect(html).toContain('data-local-action="accidents-id-continue"');
      expect(html).not.toContain("datepicker-mobile");
      expect(html).not.toContain("data-accidents-id-mobile");
    }
  });
  it("leaves all inputs blank/disabled/private and all forms/actions inert", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = read(`../original-flows/accidents/${locale}-user-id.html`);
      expect(html).not.toMatch(
        /<script|<iframe|<object|\son\w+\s*=|data-manus|\saction=|\sformaction=/i
      );
      for (const input of html.match(/<input\b[^>]*>/g) ?? []) {
        expect(input).toContain('value=""');
        expect(input).toContain("disabled");
        expect(input).toContain('data-private="true"');
        expect(input).toContain('data-hj-suppress=""');
        expect(input).toContain('autocomplete="off"');
      }
      for (const image of html.match(/<img\b[^>]*>/g) ?? [])
        expect(image).not.toContain("https://");
      expect(html).toContain('data-local-action="blocked-submit"');
    }
  });
  it("reuses exact source-derived native CSS scoped to QID only", () => {
    expect(read("../../../public/qic-pages/accidents-flow-user-id.css")).toBe(
      read("../../../public/qic-pages/accidents-flow-user-dob.css").replaceAll(
        "accidents-flow-user-dob",
        "accidents-flow-user-id"
      )
    );
  });
  it("gates native LTR/thin document styling to QID and members mains only", () => {
    const source = read("./accidents-user-id-document.css");
    expect(source).toContain('[data-product-id="accidents-flow-user-id"]');
    expect(source).toContain('[data-product-id="accidents-flow-members"]');
    expect(source).not.toMatch(
      /accidents-flow-user-(?:name|dob|gender|nationality)/
    );
    expect(source).toContain("direction: ltr;");
    expect(source).toContain("scrollbar-width: thin;");
    expect(source).toContain("scrollbar-color: #b3c0c8 hsla(0, 0%, 92%, 0.2);");
    expect(source).toContain("all: revert;");
    expect(source).not.toMatch(/(?:^|\n)\s*(?:html|body)\s*\{/);
  });
  it("includes QID in the existing captured-page locale control", () => {
    const source = read("../../pages/OriginalFlowPage.tsx");
    expect(source).toContain(
      'capture.route === "personal-accident-insurance/user-id" ||'
    );
    expect(source).toContain(
      'capture.route === "personal-accident-insurance/members" ||'
    );
    expect(source).toContain(
      'capture.route === "personal-accident-insurance/user-contacts" ||'
    );
    expect(source).toMatch(
      /capture\.route\s*===\s*"personal-accident-insurance\/payment-select-plan"\s*\)\s*&&/
    );
    expect(source).toContain(
      'navigate(`/${locale === "ar" ? "en" : "ar"}/${capture.route}`)'
    );
  });
  it("number/help adapter contains no service or storage transport", () => {
    const source = read("./accidents-user-id.ts");
    expect(source).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|new WebSocket/
    );
    expect(source).toContain('_".repeat(11)');
    expect(source).toContain('getPropertyPriority("overflow")');
    expect(source).toContain("bodyLock.priority");
    expect(source).toContain("form.innerHTML = initialMarkup");
  });
});
