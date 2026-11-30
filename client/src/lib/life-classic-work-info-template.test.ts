import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { captureForPath } from "./original-flow-pages";
import {
  isLifeClassicWorkInfoRoute,
  lifeClassicWorkInfoPreviewPath,
} from "./life-classic-reference-flow";
import { workInfoOptions } from "./life-classic-work-options";
import {
  WORK_INFO_REFERENCE_TOTAL,
  workInfoReferencePeriod,
  workInfoReferenceTotalLabel,
} from "./life-classic-work-reference";
import { PERSONAL_DETAILS_REFERENCE_TOTAL } from "./life-classic-personal-reference";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("WorkInfo source-backed local reference", () => {
  it.each(["ar", "en"] as const)(
    "renders the %s four-field source order and conditional field",
    locale => {
      const path = lifeClassicWorkInfoPreviewPath(locale);
      expect(isLifeClassicWorkInfoRoute(`${path}?unused#anchor`)).toBe(true);
      expect(
        isLifeClassicWorkInfoRoute(
          `/${locale}/life-classic/flow/work-info-wrong`
        )
      ).toBe(false);
      const capture = captureForPath(path)!;
      const html = read(`./original-flows/${capture.htmlKey}`);
      const markers = [
        'data-test="holder-profession-select"',
        'data-test="holder-employer"',
        'data-test="holder-work-address"',
        'data-test="holder-source-of-fund"',
        'data-test="holder-source-of-funds-description"',
      ];
      const positions = markers.map(marker => html.indexOf(marker));
      expect(positions.every(position => position > 0)).toBe(true);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      expect(html).toContain(`dir="${locale === "ar" ? "rtl" : "ltr"}"`);
      expect(html).toContain('data-source-substep="2"');
      expect(html).toContain('data-source-substeps="3"');
      expect(html).toContain("ds-progress-bar-named__segment--completed");
      expect(html.match(/data-local-work-continue=/g)).toHaveLength(2);
      expect(html.match(/data-local-work-cover=/g)).toHaveLength(5);
      expect(html).toContain('data-local-work-description=""');
      expect(html).toContain('maxlength="190"');
      expect(html.match(/maxlength="50"/g)).toHaveLength(2);
      expect(html).toContain(locale === "ar" ? "المستقدم" : "Employer");
      expect(html).toContain(
        locale === "ar" ? "أخبرنا عن عملك" : "Tell us about your work"
      );
      expect(html).not.toMatch(
        /<script|<iframe|<form\b|\bon[a-z]+\s*=|(?:src|href|action)="https?:\/\//i
      );
      expect(html).not.toMatch(
        /655\.00|type="file"|fullName|data-local-personal-field/
      );
    }
  );

  it("uses a separate screenshot total and fixed reference dates, not another stage's values", () => {
    expect(WORK_INFO_REFERENCE_TOTAL).toBe(3523);
    expect(PERSONAL_DETAILS_REFERENCE_TOTAL).toBe(655);
    expect(workInfoReferenceTotalLabel()).toBe("3,523.00");
    expect(workInfoReferencePeriod("en")).toBe("30 Nov 2026 – 29 Nov 2027");
    expect(workInfoReferencePeriod("ar")).toContain("30");
    expect(workInfoReferencePeriod("ar")).toContain("29");
    expect(workInfoReferencePeriod("ar")).toContain("نوفمبر");
    expect(read("./life-classic-work-reference.ts")).not.toMatch(
      /lifeClassicReferenceSelection|localStorage|sessionStorage|fetch/
    );
  });

  it.each(["ar", "en"] as const)(
    "preserves public %s catalog code/order and Other=06",
    locale => {
      const occupations = workInfoOptions("occupation", locale);
      const sources = workInfoOptions("sourceOfFund", locale);
      expect(occupations).toHaveLength(33);
      expect(occupations[0]).toMatchObject({
        value: "1",
        title: locale === "ar" ? "طالب" : "Student",
      });
      expect(occupations.at(-1)?.value).toBe("73");
      expect(sources.map(item => item.value)).toEqual([
        "01",
        "02",
        "03",
        "04",
        "05",
        "06",
      ]);
      expect(sources.at(-1)?.title).toBe(locale === "ar" ? "أخرى" : "Others");
      expect(sources.at(-1)?.searchText).toContain("Others");
      expect(read("./life-classic-work-options.ts")).not.toMatch(
        /\b(fetch|XMLHttpRequest|localStorage|sessionStorage)\b|medicalKey/
      );
    }
  );

  it("keeps every interactive work field DOM-only with teardown and no service or storage", () => {
    const controller = read("./life-classic-work-info-controls.ts");
    expect(controller).toContain("installLifeClassicWorkInfoControls");
    expect(controller).toContain("lifeClassicPersonalDetailsPreviewPath");
    expect(controller).not.toMatch(
      /\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|FileReader|FormData)\b|saveLead|createPolicy/
    );
    expect(controller).not.toMatch(
      /context\.navigate\([^)]*(\.value|field|search)/
    );
    expect(controller).toContain("textContent");
    expect(controller).toContain("removeEventListener");
    const adapter = read("./product-controls/life-health.ts");
    expect(adapter).toContain("if (isLifeClassicWorkInfoRoute(context.route))");
    expect(adapter).toContain(
      "return installLifeClassicWorkInfoControls(root, context)"
    );
  });

  it("retains source mobile summary actions and a single field focus indicator", () => {
    const css = read("../../public/qic-pages/work-info.css");
    expect(css).toContain(".work-info__mobile-summary");
    expect(css).toContain(".mobile-policy-summary__actions");
    expect(css).toContain(".work-info__desktop-action");
    expect(css).toMatch(
      /\.ds-base-input__wrapper\s+\.ds-base-input__field:focus-visible\s*\{\s*outline:\s*none/
    );
    expect(css).toContain(".policy-summary__coverage-item:not(:last-child)");
  });

  it("keeps mobile options above the fixed summary instead of hiding the last source choice", () => {
    const css = read("../../public/qic-pages/work-info.css");
    expect(css).toMatch(
      /\.work-info__select-menu\s*\{[^}]*position:\s*fixed;[^}]*z-index:\s*20;[^}]*bottom:\s*144px;/
    );
    expect(css).toContain("max-height: min(320px, calc(100dvh - 176px))");
  });
});
