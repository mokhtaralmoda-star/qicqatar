import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "./original-flow-pages";
import {
  addonPrices,
  formatAddonMoney,
  formatQuoteMoney,
  insurancePeriod,
  monthlySplit,
  parseIsoDay,
  vehicleTypeInfo,
} from "./car-quote-model";

const html = (locale: string, plan: string) =>
  readFileSync(
    new URL(
      `./original-flows/car/observed-${locale}-quote-${plan}.html`,
      import.meta.url
    ),
    "utf8"
  );

describe("observed car quote page", () => {
  for (const locale of ["ar", "en"] as const) {
    it(`registers ${locale} quote after policy-date with comp/tpl/tplplus variants`, () => {
      const path = `/${locale}/car-insurance/flow/quote`;
      const capture = captureForPath(path)!;
      expect(capture.provenance).toBe("observed");
      expect(capture.htmlKey).toBe(`car/observed-${locale}-quote-comp.html`);
      expect(capture.variants?.map(variant => variant.key)).toEqual(
        expect.arrayContaining(["tpl", "tplplus", "load-error"])
      );
      expect(previousCapturedPath(capture, "car-insurance")).toBe(
        `/${locale}/car-insurance/flow/policy-date`
      );
      expect(nextCapturedPath(capture)).toBeNull();
      const date = captureForPath(`/${locale}/car-insurance/flow/policy-date`)!;
      expect(nextCapturedPath(date)).toBe(path);
    });

    for (const plan of ["comp", "tpl", "tplplus"]) {
      it(`${locale} ${plan} template keeps markers, local assets and no private values`, () => {
        const source = html(locale, plan);
        expect(source).toContain('data-product-id="car-flow-quote"');
        expect(source).toContain(`data-quote-plan="${plan}"`);
        for (const key of ["car-title", "period", "inclusive-price", "total"])
          expect(source).toContain(`data-q="${key}"`);
        expect(source).toContain("data-q-checkout-list");
        // Dynamic values are blank until the controller fills them.
        expect(source).not.toMatch(/Toyota|Camry|testuser@|john smith/i);
        expect(source).not.toContain("28501234567");
        expect(source).not.toMatch(/<form\b|<script\b|<iframe\b|\son\w+=/i);
        expect(source).not.toContain("static.qic.online");
        expect(source).toContain("/qic-quote-assets/coin.png");
        expect(source.includes("payment-type-switcher-0")).toBe(
          plan === "comp"
        );
        expect(source.match(/data-q-addon="/g)).toHaveLength(
          plan === "comp" ? 9 : 2
        );
        expect(source.includes("data-q-upsell-cover")).toBe(plan === "tpl");
        const terms = source.match(/data-q-href="([^"]+)"/)?.[1] ?? "";
        expect(terms).toBe(
          plan === "comp"
            ? "/pdf/Motor_Terms_And_Conditions.pdf"
            : "/pdf/Third_Party_Liability.pdf"
        );
        expect(
          existsSync(new URL(`../../public${terms}`, import.meta.url))
        ).toBe(true);
      });
    }
  }

  it("ships the installment and upsell documents", () => {
    for (const file of [
      "Motor_Terms_And_Conditions_Installment.pdf",
      "car_Your_Car_Damage_Up_To.pdf",
    ])
      expect(
        existsSync(new URL(`../../public/pdf/${file}`, import.meta.url))
      ).toBe(true);
  });

  it("matches the measured source formulas", () => {
    expect(monthlySplit(4220)).toEqual({ monthly: 351.67, first: 351.63 });
    expect(monthlySplit(2287).first).toBe(190.62);
    const camry = addonPrices(138300);
    expect(camry.natural).toBe(1383);
    expect(camry.ppf).toBe(550);
    expect(camry.personal).toBe(300);
    expect(addonPrices(50000, { bigSuv: true }).personal).toBe(400);
    expect(addonPrices(50000).natural).toBe(1000);
    expect(formatQuoteMoney("en", 2287, 2)).toBe("QAR 2,287.00");
    expect(formatQuoteMoney("ar", 2287, 2)).toBe("ر.ق\u200e 2,287.00");
    expect(formatAddonMoney("en", 550)).toBe("+QAR 550");
    expect(formatAddonMoney("ar", 550)).toBe("+ ر.ق\u200e 550");
    const start = parseIsoDay("2026-11-27")!;
    expect(insurancePeriod("en", start)).toBe("27 Nov 2026 - 26 Nov 2027");
    expect(insurancePeriod("ar", start)).toBe(
      "27 نوفمبر 2026 - 26 نوفمبر 2027"
    );
    expect(vehicleTypeInfo(2)).toMatchObject({ type: "SUV", shape: "Jeep" });
  });

  it("controller never fetches, stores or imports source/session modules", () => {
    const source = readFileSync(
      new URL("./car-quote-controls.ts", import.meta.url),
      "utf8"
    );
    expect(source).not.toMatch(
      /fetch\(|XMLHttpRequest|localStorage|sessionStorage|sendBeacon|indexedDB|document\.cookie/
    );
    expect(source).not.toMatch(/import[^;]*(source|session|message)/);
  });
});
