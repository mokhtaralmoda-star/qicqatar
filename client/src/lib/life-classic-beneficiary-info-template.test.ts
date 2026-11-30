import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "./original-flow-pages";
import {
  isLifeClassicBeneficiaryInfoRoute,
  lifeClassicBeneficiaryInfoPreviewPath,
} from "./life-classic-reference-flow";

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8");
const normalize = (s: string) => s.replace(/\s+/g, " ").trim();

describe("Life Classic local BeneficiaryInfo template", () => {
  it.each(["ar", "en"] as const)(
    "registers %s KYC → Beneficiary → adult Checkout with a local back edge",
    locale => {
      const path = lifeClassicBeneficiaryInfoPreviewPath(locale);
      expect(isLifeClassicBeneficiaryInfoRoute(path)).toBe(true);
      const beneficiary = captureForPath(path)!;
      expect(beneficiary.productId).toBe("life-health");
      expect(beneficiary.provenance).toBe("public-template");
      expect(beneficiary.styleHref).toContain("beneficiary-v20-r1");
      expect(
        nextCapturedPath(
          captureForPath(`/${locale}/life-classic/flow/kyc-info`)!
        )
      ).toBe(path);
      expect(previousCapturedPath(beneficiary, "life-classic")).toBe(
        `/${locale}/life-classic/flow/kyc-info`
      );
      expect(nextCapturedPath(beneficiary)).toBe(
        `/${locale}/life-classic/flow/check-out`
      );
      expect(beneficiary.nextRouteCondition).toBe("beneficiary-adult");
      expect(
        captureForPath(`/${locale}/life-classic/flow/guardian-info`)
      ).toBeNull();
    }
  );

  it.each(["ar", "en"] as const)(
    "preserves %s source title, field order, gender cards, and screenshot summary",
    locale => {
      const html = read(
        `./original-flows/life-health/${locale}-beneficiary-info.html`
      );
      const plain = normalize(html);
      expect(plain).toContain(
        locale === "ar" ? "من هو المستفيد؟" : "Who will be the beneficiary?"
      );
      expect(plain).toContain(
        locale === "ar"
          ? "هو الشخص الذي سيحصل على التعويض إذا حدث شيء ما لصاحب الوثيقة"
          : "The person who gets the payout if something happens to the policyholder"
      );
      expect(html.match(/data-local-beneficiary-gender=/g)).toHaveLength(2);
      expect(html).toContain('data-local-beneficiary-gender="1"');
      expect(html).toContain('data-local-beneficiary-gender="2"');
      expect(html.match(/data-local-beneficiary-continue=/g)).toHaveLength(2);
      const markers = [
        'data-local-beneficiary-gender="1"',
        'data-local-beneficiary-select="relation"',
        'data-local-beneficiary-field="fullName"',
        'data-local-beneficiary-field="dob"',
        'data-local-beneficiary-field="qid"',
        'data-local-beneficiary-select="countryOfResidence"',
        'data-local-beneficiary-select="nationality"',
        'data-local-beneficiary-field="phone"',
        'data-local-beneficiary-field="email"',
      ];
      expect(markers.map(x => html.indexOf(x))).toEqual(
        markers.map(x => html.indexOf(x)).sort((a, b) => a - b)
      );
      for (const marker of markers) expect(html).toContain(marker);
      expect(html).toContain('data-source-substep="1"');
      expect(html).toContain('data-source-substeps="2"');
      expect(html.match(/data-local-beneficiary-cover=/g)).toHaveLength(5);
      expect(plain).toContain("3,523.00");
      expect(html).toContain(
        'data-reference-status="independent-user-screenshot"'
      );
      expect(html).toContain('maxlength="200"');
      expect(html).toContain('maxlength="11"');
      expect(html).toContain('data-test="InputDateQC"');
      expect(html).not.toMatch(
        /<(?:script|iframe|form)\b|(?:src|href|action)="https?:\/\/|type="file"|data-local-kyc-answer|data-local-work-field/
      );
      expect(html).not.toMatch(/passport|guardian-input/i);
    }
  );

  it.each(["ar", "en"] as const)(
    "keeps %s anonymous source options, order, source filtering and duplicates",
    locale => {
      const html = read(
        `./original-flows/life-health/${locale}-beneficiary-info.html`
      );
      expect(
        html.match(/data-local-beneficiary-option="relation"/g)
      ).toHaveLength(11);
      expect(
        html.match(/data-local-beneficiary-option="countryOfResidence"/g)
      ).toHaveLength(213);
      expect(
        html.match(/data-local-beneficiary-option="nationality"/g)
      ).toHaveLength(194);
      const options = [
        ...html.matchAll(
          /<button\b[^>]*data-local-beneficiary-option="nationality"[^>]*>/g
        ),
      ].map(x => x[0]);
      expect(options.filter(x => /data-value=""/.test(x))).toHaveLength(0);
      expect(options.some(x => /data-value="null"/.test(x))).toBe(false);
      expect(
        new Set(options.map(x => x.match(/data-value="([^"]*)"/)?.[1])).size
      ).toBe(189);
      expect(html).toContain(
        locale === "ar" ? "ابنة الأخ او الأخت" : "Niece/Nephew"
      );
    }
  );

  it("owns a scoped source skin with calendar, contact grid, native cards, and unobstructed local notes", () => {
    const css = read("../../public/qic-pages/beneficiary-info.css");
    expect(css).toContain(
      'main[data-product-id="life-classic-flow-beneficiary-info"]'
    );
    expect(css).toContain(".ds-base-radio-button--card");
    expect(css).toContain(".ds-base-calendar-menu");
    expect(css).toContain(".beneficiary-info__contacts");
    expect(css).toMatch(/\.beneficiary-info__contacts[^{}]*\{[^}]*gap:\s*16px/);
    expect(css).not.toContain(
      'main[data-product-id="life-classic-flow-work-info"]'
    );
    expect(css).not.toContain(
      'main[data-product-id="life-classic-flow-personal-details"]'
    );
    expect(css).not.toContain(
      'main[data-product-id="life-classic-flow-kyc-info"]'
    );
    const manifest = JSON.parse(read("../../public/manus-routes.json"));
    for (const locale of ["ar", "en"])
      expect(
        manifest.routes.some(
          (r: { path: string }) =>
            r.path === `/${locale}/life-classic/flow/beneficiary-info`
        )
      ).toBe(true);
  });

  it("uses only the local controller and carries no KYC/private field state in Continue", () => {
    const kyc = read("./life-classic-kyc-info-controls.ts");
    expect(kyc).toContain(
      "context.navigate(lifeClassicBeneficiaryInfoPreviewPath(context.locale))"
    );
    const controller = read("./life-classic-beneficiary-info-controls.ts");
    expect(controller).not.toMatch(
      /\bfetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|FormData|saveLead|https?:\/\//
    );
    const adapter = read("./product-controls/life-health.ts");
    expect(adapter).toContain(
      "return installLifeClassicBeneficiaryInfoControls(root, context)"
    );
  });
});
