import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import {
  clearVisitorFlowHandoff,
  consumeVisitorFlowHandoff,
  getVisitorFlowHandoff,
  setVisitorFlowHandoff,
  retainVisitorFlowHandoffForPath,
  type VisitorFlowHandoff,
} from "./visitor-flow-context";

const source = readFileSync(
  new URL("./visitor-flow-context.ts", import.meta.url),
  "utf8"
);

const selection: VisitorFlowHandoff = {
  locale: "en",
  startDateISO: "2026-11-25",
  durationCode: "V60",
  durationDays: 60,
  nationalityCountryCode: "356",
  nationalityName: "India",
};

afterEach(() => {
  clearVisitorFlowHandoff();
});

describe("Visitors holder-info flow context", () => {
  it("stores and returns exactly the public landing selection", () => {
    setVisitorFlowHandoff(selection);

    const value = getVisitorFlowHandoff();
    expect(value).toEqual(selection);
    expect(Object.keys(value ?? {}).sort()).toEqual([
      "durationCode",
      "durationDays",
      "locale",
      "nationalityCountryCode",
      "nationalityName",
      "startDateISO",
    ]);
  });

  it("drops runtime fields outside the public landing selection", () => {
    setVisitorFlowHandoff({
      ...selection,
      passportNumber: "must not persist",
    } as VisitorFlowHandoff & { passportNumber: string });

    expect(Object.keys(getVisitorFlowHandoff() ?? {})).not.toContain(
      "passportNumber"
    );
  });

  it("protects the volatile module value from returned-object mutation", () => {
    setVisitorFlowHandoff(selection);

    const value = getVisitorFlowHandoff();
    if (!value) throw new Error("Expected visitor flow handoff");
    value.startDateISO = "changed";
    value.durationDays = 1;

    expect(getVisitorFlowHandoff()).toEqual(selection);
  });

  it("consumes once and clears the handoff", () => {
    setVisitorFlowHandoff(selection);

    expect(consumeVisitorFlowHandoff()).toEqual(selection);
    expect(getVisitorFlowHandoff()).toBeNull();
    expect(consumeVisitorFlowHandoff()).toBeNull();
  });

  it("retains only the immediate same-locale holder transition", () => {
    setVisitorFlowHandoff(selection);
    retainVisitorFlowHandoffForPath("/en/visitors/holder-info");
    expect(consumeVisitorFlowHandoff("en")).toEqual(selection);
  });

  it.each([
    "/ar/visitors/holder-info",
    "/en",
    "/en/car",
    "/en/visitors",
    "/en/visitors/quote",
  ])("clears a pending handoff on departure: %s", path => {
    setVisitorFlowHandoff(selection);
    retainVisitorFlowHandoffForPath(path);
    expect(getVisitorFlowHandoff()).toBeNull();
  });

  it("rejects a locale-mismatched consume and still clears it", () => {
    setVisitorFlowHandoff(selection);
    expect(consumeVisitorFlowHandoff("ar")).toBeNull();
    expect(getVisitorFlowHandoff()).toBeNull();
  });

  it("clears the current handoff without persistence", () => {
    setVisitorFlowHandoff(selection);
    clearVisitorFlowHandoff();

    expect(getVisitorFlowHandoff()).toBeNull();
  });

  it("uses module memory only and excludes private flow fields", () => {
    expect(source).not.toMatch(
      /localStorage|sessionStorage|document\.cookie|fetch\s*\(|XMLHttpRequest|navigator\.sendBeacon|passport|email|phone/i
    );
    expect(source).toContain("let visitorFlowHandoff");
  });
});
