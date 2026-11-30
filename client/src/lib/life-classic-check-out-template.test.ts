import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "./original-flow-pages";
import {
  isLifeClassicCheckOutRoute,
  lifeClassicCheckOutPreviewPath,
} from "./life-classic-reference-flow";

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8");
const normal = (text: string) => text.replace(/\s+/g, " ").trim();

describe("Source-backed local Life Classic Checkout", () => {
  it.each(["ar", "en"] as const)(
    "registers %s adult checkout and the back edge",
    locale => {
      const path = lifeClassicCheckOutPreviewPath(locale);
      expect(isLifeClassicCheckOutRoute(path)).toBe(true);
      const page = captureForPath(path)!;
      expect(page.productId).toBe("life-health");
      expect(page.provenance).toBe("public-template");
      expect(page.styleHref).toContain("checkout-v23-r1");
      expect(previousCapturedPath(page, "life-classic")).toBe(
        `/${locale}/life-classic/flow/beneficiary-info`
      );
      expect(nextCapturedPath(page)).toBeNull();
      const beneficiary = captureForPath(
        `/${locale}/life-classic/flow/beneficiary-info`
      )!;
      expect(nextCapturedPath(beneficiary)).toBe(path);
      expect(beneficiary.nextRouteCondition).toBe("beneficiary-adult");
      expect(
        captureForPath(`/${locale}/life-classic/flow/guardian-info`)
      ).toBeNull();
      expect(page.missingRuntime?.join(" ")).toContain(
        "No payment result screen is fabricated"
      );
    }
  );

  it.each(["ar", "en"] as const)(
    "preserves %s title, source party rows, summary, and native payment markup",
    locale => {
      const html = read(
        `./original-flows/life-health/${locale}-check-out.html`
      );
      const plain = normal(html);
      expect(plain).toContain(
        locale === "ar" ? "تأكيد وإتمام الدفع" : "Confirm and pay"
      );
      expect(html).not.toContain("flow-shell__subtitle");
      expect(html.match(/data-local-checkout-name=/g)).toHaveLength(2);
      expect(html.match(/data-local-checkout-value=/g)).toHaveLength(20);
      const ordered = [
        "policyholder.gender",
        "policyholder.dob",
        "policyholder.maritalStatus",
        "policyholder.policyStartDate",
        "policyholder.nationality",
        "policyholder.countryOfResidence",
        "policyholder.profession",
        "policyholder.employer",
        "policyholder.workAddress",
        "policyholder.sourceOfFund",
        "policyholder.phone",
        "policyholder.email",
        "beneficiary.gender",
        "beneficiary.qid",
        "beneficiary.dob",
        "beneficiary.relation",
        "beneficiary.nationality",
        "beneficiary.countryOfResidence",
        "beneficiary.phone",
        "beneficiary.email",
      ];
      const positions = ordered.map(row =>
        html.indexOf(`data-local-checkout-value="${row}"`)
      );
      expect(positions.every(position => position >= 0)).toBe(true);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(plain).toContain(locale === "ar" ? "العلاقة" : "Relationship");
      expect(html).not.toContain(
        locale === "ar" ? "علاقته بك" : "Relationship to you"
      );
      expect(html.match(/data-local-checkout-cover=/g)).toHaveLength(5);
      expect(plain).toContain("3,523.00");
      expect(html).toContain(
        'data-reference-status="independent-user-screenshot"'
      );
      expect(html.match(/data-local-checkout-payment=/g)).toHaveLength(2);
      expect(html).toContain('value="DC"');
      expect(html).toContain('value="CC"');
      for (const icon of [
        "naps",
        "visa",
        "master-card",
        "lock",
        "edit",
        "chevron-down",
      ])
        expect(html).toContain(`/qic-checkout-assets/${icon}.svg`);
      expect(html).toContain('id="buttonPaymentListContainer"');
      expect(html).toContain('data-local-checkout-credit-ready=""');
      expect(html).toContain('data-local-checkout-debit-ready=""');
      expect(html).toContain('data-local-checkout-mobile-pay=""');
      expect(html).toContain('data-local-checkout-error="terms"');
      expect(html).not.toMatch(/<input[^>]*\bchecked\b/);
      expect(html).not.toMatch(
        /<(?:script|iframe|form)\b|(?:src|href|action)="https?:\/\/|data-local-beneficiary-field|type="file"|type="(?:tel|email)"|autocomplete="cc-|name="(?:pan|cvv|expiry)"/i
      );
    }
  );

  it.each(["ar", "en"] as const)(
    "includes the complete public %s payment-terms text in a local dialog",
    locale => {
      const html = normal(
        read(`./original-flows/life-health/${locale}-check-out.html`)
      );
      expect(html).toContain('role="dialog"');
      expect(html).toContain('aria-modal="true"');
      expect(html).toContain('data-local-checkout-open-terms="payment"');
      expect(html).toContain('data-local-checkout-open-terms="insurance"');
      expect(html).toContain('data-local-checkout-close-terms=""');
      expect(html).toContain(
        locale === "ar"
          ? "بناءً على طلبك، سيتم توجيهك إلى موقع طرف ثالث"
          : "At your request, you are being re-directed to a third party site"
      );
      expect(html).toContain(
        locale === "ar"
          ? "أو استخدام هذه المواد."
          : "or use of the site or these materials."
      );
      expect(html).toContain(
        locale === "ar"
          ? "أحكام وسياسة الدفع الخاصة بنا"
          : "Payment Terms &amp; Conditions"
      );
      expect(html).toContain(
        locale === "ar" ? "أوافق على" : "I agree to the insurance"
      );
    }
  );

  it("isolates the source skin, local actions, preview memory and route declaration", () => {
    const css = read("../../public/qic-pages/check-out.css");
    expect(css).toContain(
      'main[data-product-id="life-classic-flow-check-out"]'
    );
    expect(css).toContain(".personal-info-widget");
    expect(css).toContain(".payment-block__options");
    expect(css).toContain(".user-details-section__item-label");
    expect(css).toMatch(/min-width:\s*140px/);
    expect(css).toMatch(/\.check-out__summary\s*\{\s*display:\s*flex/);
    expect(css).toContain(".qic-original-flow-badge--check-out[dir]");
    expect(css).not.toContain(
      'main[data-product-id="life-classic-flow-beneficiary-info"]'
    );
    expect(css).not.toContain("https://");
    const manifest = JSON.parse(read("../../public/manus-routes.json"));
    for (const locale of ["ar", "en"])
      expect(
        manifest.routes.some(
          (r: { path: string }) =>
            r.path === `/${locale}/life-classic/flow/check-out`
        )
      ).toBe(true);
    const adapter = read("./product-controls/life-health.ts");
    expect(adapter).toContain(
      "return installLifeClassicCheckOutControls(root, context)"
    );
    const controller = read("./life-classic-check-out-controls.ts");
    const memory = read("./life-classic-check-out-preview.ts");
    expect(controller).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|FormData|sendBeacon|window\.location|createElement\("script"/
    );
    expect(memory).not.toMatch(
      /localStorage|sessionStorage|FormData|\bfetch\s*\(|window\.location/
    );
    expect(controller).toContain('setText(element, "")');
    expect(controller).toContain("button[data-local-checkout-close-terms]");
  });
});
