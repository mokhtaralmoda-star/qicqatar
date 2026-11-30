import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import pages from "../original-flow-pages.json";
import {
  HOME_ACCIDENTAL_CODE,
  HOME_COVERAGE_ROUTE,
  createHomeCoverageState,
  formatHomeAmount,
  homeBasePremium,
  homeBelongingsLimit,
  homeBelongingsListHtml,
  homeCoveragePricing,
  homeDomesticAmountHtml,
  homeDomesticFormHtml,
  homeDomesticListHtml,
  homeInjuryPopupHtml,
  homeItemFormErrors,
  homeItemFormHtml,
  homeWorkerFormErrors,
  installHomeCoverageControls,
  parseHomeTypedDate,
  sanitizeHomeWorkerName,
} from "./home-coverage";

const ROOT = resolve(__dirname, "../../../..");
const REF = resolve(ROOT, "reference/v66-home-coverage");
const COST = 434343;

type Capture = { app: string; extra: string[]; bodyClass: string };
const loadCaps = (name: string): Record<string, Capture> =>
  JSON.parse(readFileSync(resolve(REF, `caps-${name}.json`), "utf8"));

/** Normalise markup so that only meaningful structure is compared. */
function normalize(html: string): string {
  return html
    .replace(/<svg[\s\S]*?<\/svg>/g, "<svg/>")
    .replace(/&nbsp;/g, "\u00a0")
    .replace(/<([a-zA-Z][\w-]*)((?:\s+[^\s=>]+(?:="[^"]*")?)*)\s*(\/?)>/g, (_m, tag, attrs, self) => {
      const list = (attrs.match(/[^\s=>]+(?:="[^"]*")?/g) || []).sort();
      return `<${tag}${list.length ? " " + list.join(" ") : ""}${self}>`;
    });
}

describe("home coverage pricing (source cE)", () => {
  it("matches the verified source totals for 434,343", () => {
    const s = createHomeCoverageState();
    expect(homeBasePremium(COST, "premium_plus")).toBe(2500);
    expect(homeBasePremium(COST, "premium")).toBe(2100);
    expect(homeBasePremium(COST, "basic")).toBe(2000);
    const base = homeCoveragePricing(COST, s);
    expect(base.total).toBe(2500);
    expect(base.politicalViolence.fromPrice).toBe(977);
    expect(base.accidentalDamage.fromPrice).toBe(869);
    expect(base.itemsYouCarry.visible).toBe(false);
    s.withPoliticalViolence = true;
    expect(homeCoveragePricing(COST, s).total).toBe(3477);
    s.withSpouse = true;
    s.spouseLimit = 50000;
    const spouse = homeCoveragePricing(COST, s);
    expect(spouse.total).toBe(3577);
    expect(spouse.addonsTotal).toBe(1077);
    s.withChildren = true;
    s.childrenLimit = 50000;
    s.countChildren = 1;
    expect(homeCoveragePricing(COST, s)).toMatchObject({ total: 3677, addonsTotal: 1177 });
    s.withPabSelf = true;
    s.pabSelfLimit = 50000;
    expect(homeCoveragePricing(COST, s).total).toBe(3777);
    expect(formatHomeAmount(Math.round(COST * 0.2))).toBe("86,869");
  });

  it("shows the items card only up to 428,000", () => {
    const s = createHomeCoverageState();
    expect(homeCoveragePricing(428000, s).itemsYouCarry.visible).toBe(true);
    expect(homeCoveragePricing(428001, s).itemsYouCarry.visible).toBe(false);
  });
});

describe("home coverage helpers", () => {
  it("sanitises worker names and parses typed dates", () => {
    expect(sanitizeHomeWorkerName("Ann1 O'Neil-2")).toBe("Ann O'Neil-");
    const parsed = parseHomeTypedDate("15/01/1991");
    expect(parsed?.getFullYear()).toBe(1991);
    expect(parsed?.getMonth()).toBe(0);
    expect(parsed?.getDate()).toBe(15);
    expect(parseHomeTypedDate("31/02/2020")).toBeNull();
  });

  it("only installs on the coverage route", () => {
    expect(HOME_COVERAGE_ROUTE).toBe("home-insurance/coverage");
    const ctx = { route: "home-insurance/about-property", locale: "ar" } as never;
    expect(installHomeCoverageControls({} as never, ctx)).toBeNull();
  });
});

describe.skipIf(!existsSync(resolve(REF, "caps-ar1.json")))("home coverage builders vs source captures", () => {
  const caps = { ar1: loadCaps("ar1"), ar2: loadCaps("ar2"), en1: loadCaps("en1") };
  const limit = homeBelongingsLimit(COST, HOME_ACCIDENTAL_CODE);
  const emptyWorker = { first: "", family: "", dob: null, qid: "", expiry: null };
  const emptyItem = { type: "", description: "", value: "" };
  const cases = (loc: "ar" | "en") => {
    const one = loc === "ar" ? caps.ar1 : caps.en1;
    const two = loc === "ar" ? caps.ar2 : caps.en1;
    const list: Array<[string, Capture | undefined, string]> = [
      ["modal_spouse", one.modal_spouse, homeInjuryPopupHtml(loc, "spouse", { limit: 5e4, removable: false })],
      ["modal_child", one.modal_child, homeInjuryPopupHtml(loc, "child", { limit: 5e4, count: 1, removable: false })],
      ["modal_policyholder", one.modal_policyholder, homeInjuryPopupHtml(loc, "policyholder", { limit: 25e3, removable: false })],
      ["modal_domestic", one.modal_domestic, homeDomesticListHtml(loc, { limit: 5e4, workers: [] })],
      ["domestic_amount", two.domestic_amount, homeDomesticAmountHtml(loc, 5e4)],
      [
        loc === "ar" ? "modal_domestic_add_error" : "domestic_add_error",
        loc === "ar" ? one.modal_domestic_add_error : one.domestic_add_error,
        homeDomesticFormHtml(loc, { edit: false, form: emptyWorker, errors: homeWorkerFormErrors(loc, emptyWorker) }),
      ],
      ["modal_accidental", one.modal_accidental, homeBelongingsListHtml(loc, { code: HOME_ACCIDENTAL_CODE, limit, items: [], enabled: false })],
      ["acc_form", two.acc_form, homeItemFormHtml(loc, { edit: false, form: emptyItem, limit })],
      [
        "acc_form_err",
        two.acc_form_err,
        homeItemFormHtml(loc, { edit: false, form: emptyItem, limit, errors: homeItemFormErrors(loc, emptyItem) }),
      ],
    ];
    return list;
  };
  for (const loc of ["ar", "en"] as const) {
    for (const [name, capture, generated] of cases(loc)) {
      it(`${loc}: ${name}`, () => {
        expect(capture, `${loc}:${name} capture`).toBeTruthy();
        expect(normalize(generated)).toBe(normalize(capture!.extra[0]));
      });
    }
  }
});

describe("home coverage templates and registry", () => {
  const order = [
    "reted-home.svg",
    "vase.svg",
    "policyholder-injury.svg",
    "temporary-stay.svg",
    "guest-belongings.svg",
    "spouse.svg",
    "children.svg",
    "domestic-workers.svg",
    "worldwide-protection.svg",
    "political-violence.svg",
    "cyber.svg",
  ];
  for (const loc of ["ar", "en"] as const) {
    it(`${loc} template keeps the source card order`, () => {
      const html = readFileSync(resolve(__dirname, `../original-flows/home/${loc}-coverage.html`), "utf8");
      const positions = order.map(name => html.indexOf(`/home/images/${name}`));
      positions.forEach(position => expect(position).toBeGreaterThan(-1));
      expect([...positions].sort((a, b) => a - b)).toEqual(positions);
      expect(html).toContain(loc === "ar" ? "تغطيتك" : "Your coverage");
    });
    it(`${loc} registry entry follows about-property`, () => {
      const list = (pages as unknown as { captures: Array<Record<string, unknown>> }).captures;
      const entry = list.find(page => page.locale === loc && page.route === HOME_COVERAGE_ROUTE);
      expect(entry).toBeTruthy();
      expect(entry?.previousRoute).toBe("home-insurance/about-property");
      expect(entry?.styleHref).toBe(`/qic-pages/home-flow-property-${loc}.css`);
    });
  }
});
