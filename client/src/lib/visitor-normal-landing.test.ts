import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { useVisitorStickyTarget } from "./visitor-normal-landing";

const source = readFileSync(
  new URL("./visitor-normal-landing.ts", import.meta.url),
  "utf8"
);
describe("source visitor normal form placement", () => {
  it.each([
    [0, 1534, false],
    [0.09, 1534, false],
    [0.1, 1534, true],
    [600, 1087, false],
    [600, 1088, true],
    [600, 375, false],
  ])("scroll %s at width %s uses sticky=%s", (scroll, width, expected) => {
    expect(useVisitorStickyTarget(scroll as number, width as number)).toBe(
      expected
    );
  });
  it("mounts one source form and keeps that same node on scroll", () => {
    expect(source).toContain("buildVisitorNormalForm(context.locale)");
    expect(source).toContain("target.append(form)");
    expect(source).toContain('setAttribute("data-v-94fa2a1c", "")');
    expect(source).toContain('new Event("qic:visitor-form-move")');
    expect(source).toContain("controlsCleanup()");
    expect(source).toContain("clearInterval(interval)");
    expect(source).toContain("7000");
    expect(source).not.toMatch(
      /fetch\s*\(|localStorage|sessionStorage|sendBeacon/
    );
  });
});
