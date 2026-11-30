import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "./original-flow-pages";
import {
  isLifeClassicKycInfoRoute,
  lifeClassicKycInfoPreviewPath,
} from "./life-classic-reference-flow";

const read = (file: string) =>
  readFileSync(new URL(file, import.meta.url), "utf8");
const questions = {
  ar: [
    "هل تتمتع بصحة جيدة الآن؟",
    "هل هذه أول وثيقة تأمين على الحياة لك مع كيو إل إم؟",
    "هل أنت شخصية سياسية بارزة أو تربطك صلة بشخص كذلك؟",
    "هل تدفع حالياً الضرائب في دولة معيّنة؟",
  ],
  en: [
    "Are you in good health now?",
    "Is this your first life insurance policy with QLM?",
    "Are you a Politically Exposed Person (PEP) or connected to one?",
    "Are you currently paying taxes in any country?",
  ],
} as const;

const normalize = (s: string) => s.replace(/\s+/g, " ").trim();

describe("Life Classic local KYC reference screen", () => {
  it.each(["ar", "en"] as const)(
    "connects %s WorkInfo to KYC and back without a fabricated later stage",
    locale => {
      const path = lifeClassicKycInfoPreviewPath(locale);
      expect(isLifeClassicKycInfoRoute(path)).toBe(true);
      const kyc = captureForPath(path)!;
      expect(kyc).toBeDefined();
      expect(kyc.productId).toBe("life-health");
      expect(kyc.provenance).toBe("public-template");
      expect(kyc.styleHref).toContain("kyc-v19-r1");
      expect(
        nextCapturedPath(
          captureForPath(`/${locale}/life-classic/flow/work-info`)!
        )
      ).toBe(path);
      expect(previousCapturedPath(kyc, "life-classic")).toBe(
        `/${locale}/life-classic/flow/work-info`
      );
      expect(nextCapturedPath(kyc)).toBe(
        `/${locale}/life-classic/flow/beneficiary-info`
      );
    }
  );

  it.each(["ar", "en"] as const)(
    "has four exact public %s questions with distinct native groups and source branches",
    locale => {
      const html = read(`./original-flows/life-health/${locale}-kyc-info.html`);
      const plain = normalize(html);
      questions[locale].forEach(q => expect(plain).toContain(q));
      for (const id of [1, 2, 3, 4]) {
        expect(
          html.match(new RegExp(`data-local-kyc-answer="${id}"`, "g"))
        ).toHaveLength(2);
        expect(plain).toContain(`name="kyc-question-${id}"`);
        expect(html).toContain(`data-local-kyc-comment="${id}"`);
      }
      expect(html.match(/data-local-kyc-tax-trigger="true"/g)).toHaveLength(1);
      expect(html.match(/data-local-kyc-declaration=/g)).toHaveLength(2);
      expect(html.match(/data-local-kyc-error="declaration"/g)).toHaveLength(2);
      expect(html).toContain('aria-describedby="kyc-error-declaration-mobile"');
      expect(html).toContain('maxlength="230"');
      expect(html).toContain('maxlength="60"');
      expect(html).toContain('data-source-substep="3"');
      expect(html).toContain('data-source-substeps="3"');
      expect(html.match(/data-local-kyc-cover=/g)).toHaveLength(5);
      expect(plain).toContain("3,523.00");
      expect(html).not.toMatch(
        /<(?:script|iframe|form)\b|(?:src|href|action)="https?:\/\/|value="(?:787|876)"|type="file"/
      );
    }
  );

  it("owns KYC separately from WorkInfo and carries no form values during Continue", () => {
    const adapter = read("./product-controls/life-health.ts");
    expect(adapter).toContain(
      "return installLifeClassicKycInfoControls(root, context)"
    );
    const work = read("./life-classic-work-info-controls.ts");
    expect(work).toContain("if (!validate()) return;");
    expect(work).toContain(
      "context.navigate(lifeClassicKycInfoPreviewPath(context.locale))"
    );
    expect(work).not.toContain("next identity-verification screen");
  });

  it("scopes source question layout and declaration footer, not the other flows", () => {
    const css = read("../../public/qic-pages/kyc-info.css");
    expect(css).toContain('main[data-product-id="life-classic-flow-kyc-info"]');
    expect(css).toMatch(/\.kyc-info__questions[^{]*\{[^}]*gap:\s*32px/);
    expect(css).toMatch(/\.form-question[\s\S]*?gap:\s*12px/);
    expect(css).toContain("443px");
    expect(css).toContain("140px");
    expect(css).not.toContain(
      'main[data-product-id="life-classic-flow-work-info"]'
    );
  });
});
