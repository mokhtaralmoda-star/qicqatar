import { describe, expect, it } from "vitest";
import {
  lifeClassicCoverageCopy,
  lifeClassicCoverageMarkup,
  type LifeClassicCoverageLocale,
} from "./life-classic-coverage-markup";

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, character =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
      character
    ] ?? character
  );

describe("Classic plans coverage modal markup", () => {
  it.each(["ar", "en"] as const)("keeps the %s modal source copy and structure exact", (locale: LifeClassicCoverageLocale) => {
    const copy = lifeClassicCoverageCopy[locale];
    const markup = lifeClassicCoverageMarkup(locale);

    expect(markup).toContain('data-local-coverage-dialog');
    expect(markup).toContain('data-local-coverage-mode="side"');
    expect(markup).toContain(`data-locale="${locale}"`);
    expect(markup).toContain(`dir="${copy.dir}"`);
    expect(markup).toContain('hidden aria-hidden="true" role="dialog" aria-modal="true"');
    expect(markup).toContain('class="ds-modal__root qic-life-classic-coverage__root"');
    expect(markup).toContain('data-local-coverage-close');
    expect(markup).toContain(`>${escapeHtml(copy.header)}</h2>`);
    expect(markup).toContain(`>${escapeHtml(copy.close)}</span>`);
    expect(markup).toContain(`data-test="ModalQC-close"`);

    expect(markup.match(/data-local-coverage-view="desktop"/g)).toHaveLength(1);
    expect(markup.match(/data-local-coverage-view="mobile"/g)).toHaveLength(1);
    expect(markup.match(/data-local-coverage-row="[1-6]"/g)).toHaveLength(36);
    expect(markup.match(/class="plans-table__cell plans-table__cell--title"/g)).toHaveLength(6);
    expect(markup.match(/class="table__cell" data-local-coverage-row="[1-6]"/g)).toHaveLength(6);
    expect(markup.match(/class="table__column/g)).toHaveLength(3);
    expect(markup.match(/data-local-coverage-plan="plus"/g)).toHaveLength(2);
    expect(markup.match(/data-local-coverage-plan="classic"/g)).toHaveLength(2);

    for (const row of copy.rows) {
      const titleOrDescription = row.title ?? row.description;
      expect(markup.match(new RegExp(escapeRegExp(escapeHtml(titleOrDescription)), "g"))).toHaveLength(2);
      expect(markup).toContain(escapeHtml(row.description));
    }
    for (const plan of Object.values(copy.plans)) {
      expect(markup.match(new RegExp(escapeRegExp(escapeHtml(plan.name)), "g"))).toHaveLength(2);
      expect(markup.match(new RegExp(escapeRegExp(escapeHtml(plan.price)), "g"))).toHaveLength(2);
    }
    expect(markup).toContain(copy.badge);

    expect(markup).not.toMatch(/<\/?(?:script|form|input|textarea|select)\b/i);
    expect(markup).not.toMatch(/https?:\/\//i);
    expect(markup).not.toMatch(/\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|analytics|lead|quote)\b/i);
    expect(markup).not.toMatch(/data-(?:client|private|personal|phone|email|qid|quote|lead)[-="']/i);
  });

  it("keeps the source six-row entitlement matrix and plan order", () => {
    const markup = lifeClassicCoverageMarkup("en");
    const matrix = lifeClassicCoverageCopy.en.rows;

    expect(matrix).toHaveLength(6);
    expect(matrix.map(row => [row.plus, row.classic])).toEqual([
      [true, true],
      [true, true],
      [true, false],
      [true, false],
      [true, false],
      ["18-70", "18-65"],
    ]);
    expect(markup.indexOf('data-local-coverage-plan="plus"')).toBeLessThan(
      markup.indexOf('data-local-coverage-plan="classic"')
    );
  });
});
