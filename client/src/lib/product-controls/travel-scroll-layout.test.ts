import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { travelScrollState } from "./travel-scroll-layout";

describe("travel native scroll layout", () => {
  it("uses the strict 200/600 source header transitions", () => {
    expect(travelScrollState(200, 1280)).toEqual({
      sidebar: false,
      compactHeader: false,
      leavingHeader: false,
    });
    expect(travelScrollState(201, 1280).leavingHeader).toBe(true);
    expect(travelScrollState(599, 1280).leavingHeader).toBe(true);
    expect(travelScrollState(600, 1280)).toEqual({
      sidebar: false,
      compactHeader: false,
      leavingHeader: false,
    });
    expect(travelScrollState(601, 1280)).toEqual({
      sidebar: true,
      compactHeader: true,
      leavingHeader: false,
    });
  });
  it("keeps the real hero form usable at the source tablet boundary", () => {
    expect(travelScrollState(950, 1169).sidebar).toBe(false);
    expect(travelScrollState(950, 1170).sidebar).toBe(true);
    expect(travelScrollState(950, 375).compactHeader).toBe(true);
    expect(travelScrollState(0, 1920).sidebar).toBe(false);
  });
  it("moves the single real form and restores its origin, styles, and nav", () => {
    const source = readFileSync(
      new URL("./travel-scroll-layout.ts", import.meta.url),
      "utf8"
    );
    expect(source).toContain("wrapper.appendChild(form)");
    expect(source).toContain(
      "anchor.parentNode?.insertBefore(form, anchor.nextSibling)"
    );
    expect(source).not.toContain("form.cloneNode");
    expect(source).toContain('range.style.flexDirection = "column"');
    expect(source).toContain("originalRangeStyle");
    expect(source).toMatch(/"خلال السنة"\s*:\s*"Within a year"/);
    expect(source).toContain('root.querySelector<HTMLElement>("nav.navbar")');
    expect(source).toContain("observer.disconnect()");
    expect(source).toContain('view.removeEventListener("scroll", schedule)');
    expect(source).toContain("navStates.forEach(saved => saved.restore())");
    expect(source).not.toMatch(
      /fetch\(|localStorage|sessionStorage|XMLHttpRequest/
    );
  });
});
