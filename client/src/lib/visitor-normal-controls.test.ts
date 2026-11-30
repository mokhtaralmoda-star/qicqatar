import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  __visitorNormalControlsTest,
  visitorNormalB2bNotice,
  visitorNormalLocalNotice,
} from "./visitor-normal-controls";

const source = readFileSync(
  new URL("./visitor-normal-controls.ts", import.meta.url),
  "utf8"
);

describe("Visitors normal local controls", () => {
  it("uses explicit local-only notices for buy and B2B guards", () => {
    expect(visitorNormalLocalNotice("ar")).toBe(
      "هذه معاينة محلية فقط؛ لم يتم إرسال طلب عرض سعر أو شراء التأمين."
    );
    expect(visitorNormalLocalNotice("en")).toBe(
      "Local preview only; no quote or insurance request was sent."
    );
    expect(visitorNormalB2bNotice("en")).toContain(
      "no unrelated product is opened"
    );
    expect(visitorNormalB2bNotice("ar")).toContain("لا نفتح منتجاً مختلفاً");
  });

  it("hands off the public landing selection only when navigation is provided", () => {
    expect(source).toContain("navigate?: (path: string) => void");
    expect(source).toContain("setVisitorFlowHandoff({");
    expect(source).toContain("startDateISO: isoDate(startDate)");
    expect(source).toContain("durationDays: duration.duration");
    expect(source).toContain("nationalityCountryCode: nationality.countryCode");
    expect(source).toContain("nationalityName: nationality.name");
    expect(source).toContain(
      "context.navigate(`/${locale}/visitors/holder-info`)"
    );
    expect(source).toContain('"visitor-holder-info"');
    expect(source).toContain('"preview-only"');
    expect(source).not.toContain("clearVisitorFlowHandoff");
    expect(source).not.toMatch(
      /localStorage|sessionStorage|fetch\s*\(|XMLHttpRequest|history\.|sendBeacon/
    );
  });

  it("reads the calendar's newly formatted date before stale ISO attributes", () => {
    const field = {
      value: "25 November 2026",
      dataset: { iso: "2026-11-21" },
    } as unknown as HTMLInputElement;
    const result = __visitorNormalControlsTest.sourceDateFromInput(field);
    expect(result?.getDate()).toBe(25);
    expect(result?.getMonth()).toBe(10);
  });

  it("keeps technical calendar bounds and source event hooks", () => {
    expect(
      __visitorNormalControlsTest.isValidVisitorDate(
        new Date(2026, 10, 21),
        new Date(2026, 10, 21)
      )
    ).toBe(true);
    expect(
      __visitorNormalControlsTest.isValidVisitorDate(
        new Date(2026, 10, 20),
        new Date(2026, 10, 21)
      )
    ).toBe(false);
    expect(source).toContain("installLifeClassicDatepicker(main, dateInput,");
    expect(source).toContain("max: TECHNICAL_MAX_DATE");
    expect(source).toContain(
      "scopeSelector: 'main[data-product-id=\"visitors\"]'"
    );
    expect(source).toContain(
      '"date-change", "datepicker-change", "update:modelValue"'
    );
    expect(source).toContain(
      'document.addEventListener("click", onDocumentClick, true)'
    );
    expect(source).toContain("qic:visitor-form-move");
  });

  it("stops source navigation and cleans the form without persistence or services", () => {
    expect(source).toContain('data-test="buy-policy-button"');
    expect(source).toContain('data-test="b2b-link"');
    expect(source).toContain("stopImmediatePropagation");
    expect(source).toContain("setOpen(null)");
    expect(source).toContain("installedForms.delete(form)");
    expect(source).not.toMatch(
      /fetch\s*\(|XMLHttpRequest|localStorage|sessionStorage|history\.|navigator\.sendBeacon/
    );
  });
});
