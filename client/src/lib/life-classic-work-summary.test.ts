import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lifeClassicCoverageCopy } from "./life-classic-coverage-markup";
import { captureForPath } from "./original-flow-pages";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const referenceOrder = [
  ["sudden", 0],
  ["repatriation", 2],
  ["disability", 3],
  ["natural", 1],
  ["transport", 4],
] as const;

describe("WorkInfo distinct source-backed Plus descriptions", () => {
  it.each(["ar", "en"] as const)(
    "keeps five exact %s descriptions in screenshot order without repeated fallback",
    locale => {
      const html = read(
        `./original-flows/life-health/${locale}-work-info.html`
      );
      const descriptions = referenceOrder.map(([key, index]) => {
        const match = html.match(
          new RegExp(
            `data-local-work-cover-description="${key}"[^>]*>([\\s\\S]*?)<\\/p>`
          )
        );
        expect(match).not.toBeNull();
        const text = match![1].replace(/\s+/g, " ").trim();
        expect(text).toBe(
          lifeClassicCoverageCopy[locale].rows[index].description
        );
        return text;
      });
      expect(new Set(descriptions).size).toBe(5);
      expect(
        html.match(/data-reference-status="public-plus-description"/g)
      ).toHaveLength(5);
      expect(html).not.toMatch(
        /تفاصيل هذه التغطية لهذا الملخص لم تتوفر|Details for this independent summary are unavailable/
      );
      expect(descriptions.join(" ")).not.toMatch(/\d|QAR|ر\.ق/);
      expect(html.match(/data-local-work-cover=/g)).toHaveLength(5);
    }
  );

  it("uses existing localized copy only, not another plan's amounts or live service", () => {
    const controller = read("./life-classic-work-info-controls.ts");
    expect(controller).toContain(
      "lifeClassicCoverageCopy[context.locale].rows"
    );
    expect(controller).toContain("publicCoverCopyIndex[key]");
    expect(controller).not.toMatch(
      /coverAmount|PolicyService|fetch|XMLHttpRequest|localStorage|sessionStorage/
    );
  });

  it.each(["ar", "en"] as const)(
    "records %s public-copy provenance and invalidates the old CSS version",
    locale => {
      const capture = captureForPath(`/${locale}/life-classic/flow/work-info`)!;
      expect(capture.styleHref).toContain("work-v18-covers-r1");
      expect(capture.sourceUrls).toContain(
        `https://qic.online/${locale}/life-classic`
      );
      expect(capture.missingRuntime?.join(" ")).toContain(
        "3,523-QAR service payload"
      );
    }
  );

  it("keeps one copy note outside the source summary and measures only public note geometry", () => {
    const page = read("../pages/OriginalFlowPage.tsx");
    expect(page.match(/data-local-work-cover-copy-note/g)).toHaveLength(1);
    expect(page).toContain(
      "not personalized quote details or calculated limits"
    );
    expect(page).toContain("new ResizeObserver(updateHeight)");
    expect(page).toContain("observer.disconnect()");
    expect(page).toContain("--qic-work-badge-height");
  });

  it("puts desktop notices on the form side and stacks status above its measured badge", () => {
    const css = read("../../public/qic-pages/work-info.css");
    expect(css).toMatch(
      /\.qic-original-flow-badge--work-info\[dir="rtl"\]\s*\{\s*left:\s*auto;\s*right:\s*16px;/
    );
    expect(css).toMatch(
      /\.qic-original-flow-badge--work-info\[dir="ltr"\]\s*\{\s*left:\s*16px;\s*right:\s*auto;/
    );
    expect(css).toContain(
      "bottom: calc(var(--qic-work-badge-height, 120px) + 24px)"
    );
    expect(css).toMatch(
      /\.qic-original-flow-status--work-info\[dir\]\s*\{[^}]*bottom:\s*144px;/
    );
  });
});
