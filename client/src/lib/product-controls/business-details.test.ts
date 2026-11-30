import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import {
  BUSINESS_DETAILS_TEXT,
  businessDateBounds,
  businessPhoneDigits,
  formatBusinessDate,
  formatBusinessPhone,
  formatBusinessTurnover,
  validateBusinessDetails,
} from "./business/details";
import {
  BUSINESS_COVERAGE_ITEMS,
  BUSINESS_FALLBACK_COVERAGE,
  businessAddonsFor,
  businessCoverRoutes,
  businessCoverageFor,
} from "./business/coverage";
import {
  businessLeadMode,
  businessProperties,
  emptyBusinessProperty,
  emptyBusinessSafe,
  resetBusinessCover,
  saveBusinessCoverPage,
  businessCoverPage,
  setBusinessLeadMode,
  setBusinessProperties,
} from "./business/cover-store";
import {
  BUSINESS_REQUIRED_COVERAGE,
  businessAddonSelection,
  businessCoverageSelection,
  businessDetailsDraft,
  resetBusinessDetailsDraft,
  seedBusinessDetailsDraft,
  toggleBusinessAddon,
  toggleBusinessCoverage,
} from "./business/details-store";

const COVER_ROUTES = [
  "property-all-risks",
  "cybersecurity",
  "third-party-liability",
  "business-interruption",
  "money-insurance",
  "fidelity-guarantee",
  "group-personal-accident",
  "workmen-compensation",
  "other",
];
const read = (path: string) => readFileSync(resolve(__dirname, path), "utf8");
const captures: Array<Record<string, string>> = JSON.parse(
  read("../original-flow-pages.json")
).captures.filter((c: { productId: string }) => c.productId === "business");

describe("business «Company details» step", () => {
  it("validates like the source", () => {
    const empty = validateBusinessDetails({
      companyName: "",
      businessType: "",
      poBox: "",
      officeAddress: "",
      establishment: "",
      turnover: "",
      email: "",
      phone: "",
    });
    expect(empty.companyName).toBe(BUSINESS_DETAILS_TEXT.fill);
    expect(empty.businessType).toBe(BUSINESS_DETAILS_TEXT.choose);
    expect(empty.phone).toBe(BUSINESS_DETAILS_TEXT.invalid);
    const ok = validateBusinessDetails({
      companyName: "Co",
      businessType: "Shops",
      poBox: "1",
      officeAddress: "Street",
      establishment: "2010-11-15",
      turnover: "1000",
      email: "a@b.co",
      phone: "30000000",
    });
    expect(ok).toEqual({});
    expect(
      validateBusinessDetails({
        companyName: "Co",
        businessType: "Shops",
        poBox: "1",
        officeAddress: "Street",
        establishment: "2010-11-15",
        turnover: "1000",
        email: "bad",
        phone: "30000000",
      }).email
    ).toBe(BUSINESS_DETAILS_TEXT.invalid);
  });
  it("formats turnover, phone and dates", () => {
    expect(formatBusinessTurnover("1000000")).toBe("1,000,000");
    expect(formatBusinessTurnover("12ab3")).toBe("123");
    expect(formatBusinessPhone("30000000")).toBe("+974 3000 0000");
    expect(formatBusinessPhone("3000")).toBe("+974 3000");
    expect(businessPhoneDigits("+974 3000 0000")).toBe("30000000");
    expect(formatBusinessDate(new Date(2025, 11, 10))).toBe("10 Dec 2025");
    const { min, max } = businessDateBounds(new Date(2026, 10, 27));
    expect(min.getFullYear()).toBe(1926);
    expect(max.getDate()).toBe(27);
  });
});

describe("business RAM draft and coverage selection", () => {
  beforeEach(() => resetBusinessDetailsDraft());
  it("seeds the draft from the landing and resets the selection", () => {
    toggleBusinessCoverage("third-party");
    seedBusinessDetailsDraft({ companyName: "Co", phone: "30000000" });
    expect(businessDetailsDraft().companyName).toBe("Co");
    expect(businessCoverageSelection()).toEqual([
      BUSINESS_REQUIRED_COVERAGE,
      "cyber",
    ]);
  });
  it("keeps property all risk and toggles the rest", () => {
    toggleBusinessCoverage(BUSINESS_REQUIRED_COVERAGE);
    expect(businessCoverageSelection()).toContain(BUSINESS_REQUIRED_COVERAGE);
    toggleBusinessCoverage("cyber");
    toggleBusinessCoverage("money");
    expect(businessCoverageSelection()).toEqual([
      BUSINESS_REQUIRED_COVERAGE,
      "money",
    ]);
    toggleBusinessAddon("bikes");
    expect(businessAddonSelection()).toEqual(["bikes"]);
    toggleBusinessAddon("bikes");
    expect(businessAddonSelection()).toEqual([]);
  });
  it("keeps the source card order", () => {
    expect(BUSINESS_COVERAGE_ITEMS.map(item => item.name)).toEqual([
      "Property all risk",
      "Cyber insurance",
      "Third party liability",
      "Business Interruption",
      "Money in safe & transit",
      "Fidelity guarantee",
      "Group personal accident",
      "Workmen compensation",
      "Machinery breakdown",
      "Electronic equipment breakdown",
      "Professional indemnity",
      "Contractors plant & equipment",
    ]);
  });
  it("shows the cover and add-on cards captured per business type", () => {
    expect(businessCoverageFor("Shops")).toHaveLength(10);
    expect(businessCoverageFor("Offices")).toHaveLength(11);
    expect(businessCoverageFor("Contractors").at(-1)).toBe("contractors-plant");
    expect(businessCoverageFor("Garages")).toEqual(BUSINESS_FALLBACK_COVERAGE);
    expect(businessCoverageFor("Saloons")).toHaveLength(8);
    expect(businessCoverageFor("")).toEqual(BUSINESS_FALLBACK_COVERAGE);
    expect(businessAddonsFor("Shops").map(a => a.name)).toEqual([
      "Business bikes & scooter",
      "Stock spoilage",
    ]);
    expect(businessAddonsFor("Restaurants")).toHaveLength(5);
    expect(businessAddonsFor("Contractors")).toHaveLength(5);
    expect(businessAddonsFor("Clinics")).toEqual([]);
    expect(businessAddonsFor("")).toEqual([]);
  });
});

describe("business flow capture chain", () => {
  it("chains details → selection → add-ons in both locales", () => {
    for (const locale of ["ar", "en"]) {
      const get = (route: string) =>
        captures.find(c => c.locale === locale && c.route === route);
      expect(get("bs-inquiry/details")?.nextRoute).toBe(
        "bs-inquiry/coverage/selection"
      );
      expect(get("bs-inquiry/coverage/selection")?.nextRoute).toBe(
        "bs-inquiry/coverage/addons"
      );
      expect(get("bs-inquiry/coverage/addons")?.previousRoute).toBe(
        "bs-inquiry/coverage/selection"
      );
    }
    const manifest = JSON.parse(read("../../../public/manus-routes.json"));
    const paths = manifest.routes.map((r: { path: string }) => r.path);
    for (const locale of ["ar", "en"])
      for (const route of [
        "bs-inquiry/details",
        "bs-inquiry/coverage/selection",
        "bs-inquiry/coverage/addons",
      ])
        expect(paths).toContain(`/${locale}/${route}`);
  });
  it("embeds no personal sample values in the templates", () => {
    for (const name of [
      "details",
      "coverage-selection",
      "coverage-addons",
      "result",
      ...COVER_ROUTES.map(route => `cover-${route}`),
    ])
      for (const locale of ["ar", "en"]) {
        const html = read(`../original-flows/business/${locale}-${name}.html`);
        expect(html).not.toContain("@example.com");
        expect(html).not.toContain("Test Co");
      }
  });
});

describe("business cover-details chain and result", () => {
  it("chains add-ons → every cover page → result in order", () => {
    for (const locale of ["ar", "en"]) {
      const get = (route: string) =>
        captures.find(c => c.locale === locale && c.route === route);
      const order = [
        "bs-inquiry/coverage/addons",
        ...COVER_ROUTES.map(route => `bs-inquiry/coverage/${route}`),
        "bs-inquiry/coverage/result",
      ];
      order.forEach((route, at) => {
        const capture = get(route);
        expect(capture, route).toBeTruthy();
        if (at > 0) expect(capture?.previousRoute).toBe(order[at - 1]);
        if (at < order.length - 1)
          expect(capture?.nextRoute).toBe(order[at + 1]);
      });
      expect(get("bs-inquiry/coverage/result")?.htmlKey).toBe(
        `business/${locale}-result.html`
      );
    }
    const manifest = JSON.parse(read("../../../public/manus-routes.json"));
    const paths = manifest.routes.map((r: { path: string }) => r.path);
    for (const locale of ["ar", "en"])
      for (const route of [...COVER_ROUTES, "result"])
        expect(paths).toContain(`/${locale}/bs-inquiry/coverage/${route}`);
  });
  it("marks every cover and result template for the controller", () => {
    for (const locale of ["ar", "en"]) {
      for (const route of COVER_ROUTES) {
        const html = read(
          `../original-flows/business/${locale}-cover-${route}.html`
        );
        expect(html).toContain('data-business-step="cover"');
        expect(html).toContain(`data-business-cover="${route}"`);
        expect(html).toContain("data-local-cover-list");
      }
      const result = read(`../original-flows/business/${locale}-result.html`);
      expect(result).toContain('data-business-step="result"');
      expect(result).toContain("We got your info!");
      expect(result).toContain("Call 8 000 742");
    }
    const property = read(
      "../original-flows/business/en-cover-property-all-risks.html"
    );
    for (const name of ["form", "row", "header", "removebar", "stock", "other"])
      expect(property).toContain(`data-local-tpl="${name}"`);
    expect(property).toContain("property-other-item-description-input-0");
  });
  it("lists the unique cover pages of the selected covers in master order", () => {
    seedBusinessDetailsDraft({ businessType: "Contractors" });
    resetBusinessDetailsDraft();
    seedBusinessDetailsDraft({ businessType: "Contractors" });
    const routes = businessCoverRoutes();
    expect(routes[0]).toBe("property-all-risks");
    expect(new Set(routes).size).toBe(routes.length);
    toggleBusinessCoverage("machinery");
    toggleBusinessCoverage("electronic");
    const withOther = businessCoverRoutes();
    expect(withOther.filter(route => route === "other")).toHaveLength(
      businessCoverRoutes().includes("other") ? 1 : 0
    );
  });
  it("keeps cover drafts in RAM and resets with the coverage selection", () => {
    saveBusinessCoverPage("cybersecurity", {
      fields: {},
      radios: { a: "no" },
      checks: {},
    });
    expect(businessCoverPage("cybersecurity")?.radios.a).toBe("no");
    setBusinessProperties([emptyBusinessProperty("Offices")]);
    expect(businessProperties()).toHaveLength(1);
    expect(emptyBusinessProperty("Offices").fire).toHaveLength(8);
    expect(emptyBusinessSafe().different).toBe(false);
    setBusinessLeadMode(true);
    expect(businessLeadMode()).toBe(true);
    resetBusinessCover();
    expect(businessCoverPage("cybersecurity")).toBeNull();
    expect(businessProperties()).toHaveLength(0);
    expect(businessLeadMode()).toBe(false);
  });
});
