import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import flowPages from "../original-flow-pages.json";
import {
  schoolEmailError,
  schoolPersonalDetailsPath,
  schoolQuotePath,
  SCHOOL_DETAIL_FIELDS,
} from "./school";
import {
  clearSchoolFlowSession,
  getSchoolFlowDetails,
  saveSchoolFlowDetails,
  syncSchoolFlowRoute,
  type SchoolFlowDetails,
} from "./school-flow-session";
import {
  formatSchoolQuoteDate,
  schoolQuoteNotice,
  schoolQuoteTotal,
} from "./school-quote-page";

const details: SchoolFlowDetails = {
  parentName: "Parent Example",
  parentDob: "16/01/1991",
  qid: "29163400000",
  qidExpiry: "02/12/2027",
  childName: "Child Example",
  childDob: "05/09/2015",
  instituteName: "Example school",
  phone: "+974 7055 5443",
  email: "parent@example.com",
  agreement: false,
};

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("school v63 quote continuation", () => {
  it("keeps values in RAM only for the same-locale details/quote pair", () => {
    clearSchoolFlowSession();
    saveSchoolFlowDetails("en", details);
    syncSchoolFlowRoute("/en/school-fees/quote?sumInsured=45000");
    expect(getSchoolFlowDetails("en")).toEqual(details);
    expect(getSchoolFlowDetails("ar")).toBeNull();
    syncSchoolFlowRoute("/en/school-fees/personal-details");
    expect(getSchoolFlowDetails("en")?.email).toBe(details.email);
    syncSchoolFlowRoute("/ar/school-fees/quote");
    expect(getSchoolFlowDetails("en")).toBeNull();
    saveSchoolFlowDetails("en", details);
    syncSchoolFlowRoute("/en/school-fees/about");
    expect(getSchoolFlowDetails("en")).toBeNull();
  });

  it("validates the source email format and builds source paths", () => {
    expect(schoolEmailError("", "en")).toBe("Fill in the field");
    expect(schoolEmailError("", "ar")).toBe("املأ الحقل");
    expect(schoolEmailError("parent@", "en")).toBe("Invalid format");
    expect(schoolEmailError("parent@example.com", "en")).toBe("");
    expect(
      schoolQuotePath("en", "?sumInsured=45000&typeOfSchooling=02&phone=1")
    ).toBe("/en/school-fees/quote?typeOfSchooling=02&sumInsured=45000");
    expect(schoolPersonalDetailsPath("ar", "?sumInsured=45000")).toBe(
      "/ar/school-fees/personal-details?sumInsured=45000"
    );
    expect(SCHOOL_DETAIL_FIELDS.map(([key]) => key)).toEqual([
      "parentName",
      "parentDob",
      "qid",
      "qidExpiry",
      "childName",
      "childDob",
      "instituteName",
      "email",
    ]);
  });

  it("formats quote dates and totals like the source", () => {
    expect(formatSchoolQuoteDate("16/01/1991", "en")).toBe("16 Jan 1991");
    expect(formatSchoolQuoteDate("05/09/2015", "ar")).toBe(
      "\u200f5 سبتمبر 2015"
    );
    expect(formatSchoolQuoteDate("bad", "en")).toBe("");
    expect(
      schoolQuoteTotal(
        "?typeOfSchooling=02&sumInsured=45000&policyFromDate=2026-12-02"
      )
    ).toBe("QAR 450");
    expect(schoolQuoteNotice("en")).toMatch(/no payment/);
  });

  it("registers EN/AR quote templates with source order and hooks", () => {
    for (const locale of ["en", "ar"] as const) {
      const entry = flowPages.captures.find(
        capture =>
          capture.productId === "school" &&
          capture.locale === locale &&
          capture.route === "school-fees/quote"
      );
      expect(entry?.htmlKey).toBe(`school/${locale}-quote.html`);
      const html = read(`../original-flows/school/${locale}-quote.html`);
      expect(html).toContain('data-product-id="school-flow-quote"');
      const order = ["GP", "DC", "CC"].map(code =>
        html.indexOf(`data-test="payment-options-${code}-input"`)
      );
      expect(order.every(index => index > 0)).toBe(true);
      expect([...order].sort((a, b) => a - b)).toEqual(order);
      for (const hook of [
        "data-school-quote-edit",
        "data-school-quote-price",
        "data-school-quote-agreement",
        "data-school-quote-buy",
        "data-school-quote-gpay",
        "data-school-quote-payment-terms",
        "data-school-quote-mobile",
        "data-school-quote-modal",
      ])
        expect(html).toContain(hook);
      const values = [...html.matchAll(/data-school-quote-value="(\w+)"/g)].map(
        match => match[1]
      );
      expect(values).toEqual([
        "parentName",
        "parentDob",
        "qid",
        "qidExpiry",
        "childName",
        "childDob",
        "phone",
        "email",
      ]);
      expect(html).not.toMatch(/<script|pay\.google\.com|paydcc?\b/);
    }
  });
});
