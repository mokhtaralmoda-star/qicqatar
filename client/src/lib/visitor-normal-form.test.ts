import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  buildVisitorNormalForm,
  filterVisitorNormalNationalities,
  formatVisitorNormalDate,
  getVisitorNormalDurations,
  getVisitorNormalNationalities,
  getVisitorNormalPeriod,
  parseVisitorNormalDate,
  sortVisitorNormalNationalities,
  VISITOR_NORMAL_COPY,
  type VisitorNormalNationality,
} from "./visitor-normal-form";

const source = readFileSync(
  new URL("./visitor-normal-form.ts", import.meta.url),
  "utf8"
);

const fixture = (
  countryCode: string,
  name: string,
  searchString: string,
  popularNationality = 0
): VisitorNormalNationality => ({
  countryCode,
  name,
  iso: countryCode,
  searchString,
  popularNationality,
  flag: `/flag-${countryCode}.svg`,
});

describe("Visitors normal source-backed form", () => {
  it("keeps all fourteen cached copy keys and exact source whitespace", () => {
    expect(Object.keys(VISITOR_NORMAL_COPY.ar)).toHaveLength(14);
    expect(Object.keys(VISITOR_NORMAL_COPY.en)).toHaveLength(14);
    expect(getVisitorNormalDurations("ar")[1].title).toBe("شهران ");
    expect(
      VISITOR_NORMAL_COPY.en[
        "landing.visitors.main_form.policy_start_date.title"
      ]
    ).toBe("from ");
    expect(VISITOR_NORMAL_COPY.ar["qic.error.fill_field"]).toBe("املأ الحقل");
    expect(VISITOR_NORMAL_COPY.en["qic.error.fill_field"]).toBe(
      "Fill in the field"
    );
  });

  it("renders the OCR normal branch with source hooks and no submit form", () => {
    const html = buildVisitorNormalForm("ar", new Date(2026, 10, 21));
    expect(html).toContain('class="form-wrapper grid-group-small"');
    expect(html).toContain('data-v-506c09f4=""');
    expect(html).toContain('data-local-visitor-normal-form="true"');
    expect(html).toContain("أدخل بياناتك للبدء");
    expect(html).toContain('data-test="InputDateQC"');
    expect(html).toContain('data-test="start-date-input"');
    expect(html).toContain('data-test="duration-input"');
    expect(html).toContain('data-test="nationality-select"');
    expect(html).toContain('data-local-select-preview="duration"');
    expect(html).toContain('data-local-select-preview="nationality"');
    expect(html).toContain("ds-base-dropdown");
    expect(html).toContain("ds-dropdown-option");
    expect(html).toContain('name="nationality"');
    expect(html).toContain('data-test="buy-policy-button"');
    expect(html).toContain('data-test="b2b-link"');
    expect(html).not.toMatch(/<form\b/i);
    expect(source).not.toMatch(
      /localStorage|sessionStorage|fetch\s*\(|history\./
    );
  });

  it("matches source nationality ordering and two-pass search without a limit", () => {
    const ranked = sortVisitorNormalNationalities(
      [
        fixture("a", "Zulu", "zulu", 30),
        fixture("b", "Alpha", "alpha", 10),
        fixture("c", "Beta", "beta", 20),
        fixture("d", "Unranked", "unranked"),
      ],
      "en"
    );
    expect(ranked.map(item => item.countryCode)).toEqual(["b", "c", "a", "d"]);

    const values = [
      fixture("a", "Display name", "source-token"),
      fixture("b", "Source token", "other-token"),
      fixture("c", "India", "India", 10),
    ];
    expect(
      filterVisitorNormalNationalities(values, "source-token", "en").map(
        item => item.countryCode
      )
    ).toEqual(["a"]);
    expect(
      filterVisitorNormalNationalities(values, "display", "en").map(
        item => item.countryCode
      )
    ).toEqual(["a"]);
    expect(
      filterVisitorNormalNationalities(values, "does-not-exist", "en")
    ).toEqual([]);
    expect(getVisitorNormalNationalities("ar")).toHaveLength(237);
  });

  it("uses the source date formula and long localized display", () => {
    const start = new Date(2026, 10, 21);
    const period = getVisitorNormalPeriod(start, 60, "en");
    expect(period.endDate).toEqual(new Date(2027, 0, 19));
    expect(period.startText).toBe(formatVisitorNormalDate(start, "en"));
    expect(period.startText).toContain("21 November 2026");
    expect(formatVisitorNormalDate(start, "ar").startsWith("\u200f ")).toBe(
      true
    );
    expect(parseVisitorNormalDate("2026-11-21")).toEqual(start);
    expect(
      parseVisitorNormalDate(formatVisitorNormalDate(start, "en"))
    ).toEqual(start);
  });
});
