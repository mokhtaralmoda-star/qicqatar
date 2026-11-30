import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  captureForPath,
  nextCapturedPath,
  previousCapturedPath,
} from "./original-flow-pages";
import { productForPath } from "./local-pages";
import { lifeClassicPlansPreviewPath } from "./product-controls/life-health";

const adapter = readFileSync(
  new URL("./product-controls/life-health.ts", import.meta.url),
  "utf8"
);

describe("Classic landing to local reference plans navigation", () => {
  it.each(["ar", "en"] as const)(
    "opens only the registered %s plans path without personal query/state",
    locale => {
      const path = `/${locale}/life-classic/flow/plans`;
      expect(lifeClassicPlansPreviewPath(locale)).toBe(path);
      const capture = captureForPath(path);
      expect(capture?.productId).toBe("life-health");
      expect(capture?.locale).toBe(locale);
      expect(capture?.entry).toBe(false);
      expect(capture?.styleHref).toBe(
        `/qic-pages/life-classic-flow-plans-${locale}.css?v=1e2cbf8`
      );
      expect(productForPath(path)?.id).toBe("life-health");
      expect(previousCapturedPath(capture!, "life-health-protection")).toBe(
        `/${locale}/life-classic`
      );
      expect(nextCapturedPath(captureForPath(`/${locale}/life-classic`)!)).toBe(
        path
      );
      expect(path).not.toMatch(/[?#]/);
    }
  );
  it.each(["ar", "en"] as const)(
    "registers the %s limits step after plans with a local previous route",
    locale => {
      const path = `/${locale}/life-classic/flow/limits`;
      const capture = captureForPath(path);
      expect(capture?.productId).toBe("life-health");
      expect(capture?.locale).toBe(locale);
      expect(capture?.entry).toBe(false);
      expect(capture?.styleHref).toBe(
        `/qic-pages/life-classic-flow-limits-${locale}.css?v=limits-v13-r3`
      );
      expect(productForPath(path)?.id).toBe("life-health");
      expect(
        nextCapturedPath(captureForPath(`/${locale}/life-classic/flow/plans`)!)
      ).toBe(path);
      expect(previousCapturedPath(capture!, "life-health-protection")).toBe(
        `/${locale}/life-classic/flow/plans`
      );
      expect(nextCapturedPath(capture!)).toBe(
        `/${locale}/life-classic/flow/personal-details`
      );
      expect(path).not.toMatch(/[?#]/);
    }
  );
  it.each(["ar", "en"] as const)(
    "registers the source-backed %s personal-details step without a fabricated next screen",
    locale => {
      const path = `/${locale}/life-classic/flow/personal-details`;
      const capture = captureForPath(path);
      expect(capture?.productId).toBe("life-health");
      expect(capture?.locale).toBe(locale);
      expect(capture?.provenance).toBe("public-template");
      expect(capture?.styleHref).toBe(
        `/qic-pages/life-classic-flow-personal-details-${locale}.css?v=personal-v16-files-r1`
      );
      expect(productForPath(path)?.id).toBe("life-health");
      expect(previousCapturedPath(capture!, "life-health-protection")).toBe(
        `/${locale}/life-classic/flow/limits`
      );
      expect(nextCapturedPath(capture!)).toBe(
        `/${locale}/life-classic/flow/work-info`
      );
      expect(path).not.toMatch(/[?#]/);
    }
  );
  it.each(["ar", "en"] as const)(
    "registers the source-backed %s work-info step and no fabricated beneficiary",
    locale => {
      const path = `/${locale}/life-classic/flow/work-info`;
      const capture = captureForPath(path)!;
      expect(capture.productId).toBe("life-health");
      expect(capture.locale).toBe(locale);
      expect(capture.provenance).toBe("public-template");
      expect(capture.styleHref).toBe(
        `/qic-pages/life-classic-flow-work-info-${locale}.css?v=work-v18-covers-r1`
      );
      expect(productForPath(path)?.id).toBe("life-health");
      expect(previousCapturedPath(capture, "life-health-protection")).toBe(
        `/${locale}/life-classic/flow/personal-details`
      );
      expect(nextCapturedPath(capture)).toBe(
        `/${locale}/life-classic/flow/kyc-info`
      );
      expect(path).not.toMatch(/[?#]/);
    }
  );
  it("uses one successful validation transition for pointer, form submit and Enter", () => {
    expect(adapter).toContain("const advanceToPlans = () => {");
    expect(adapter).toContain("if (!showValidation()) return;");
    expect(adapter).toContain("context.navigate(next)");
    expect(adapter.match(/advanceToPlans\(\);/g)).toHaveLength(3);
    expect(adapter).toContain('event.key !== "Enter"');
    expect(adapter).toContain(
      "event.target !== dateInput && event.target !== phoneInput"
    );
    expect(adapter).toContain(
      'root.removeEventListener("keydown", handleFieldEnter)'
    );
  });
  it("keeps no original lead, pricing, saved field values or purchase transition", () => {
    expect(adapter).not.toMatch(
      /\b(fetch|XMLHttpRequest|localStorage|sessionStorage|sendBeacon)\b/
    );
    expect(adapter).toContain('if (dateInput) dateInput.value = ""');
    expect(adapter).toContain('if (phoneInput) phoneInput.value = ""');
    expect(adapter).toContain("event.preventDefault()");
    expect(adapter).toContain("event.stopImmediatePropagation()");
    expect(adapter).not.toMatch(
      /context\.navigate\([^)]*(dateInput|phoneInput|\.value)/
    );
  });
});
