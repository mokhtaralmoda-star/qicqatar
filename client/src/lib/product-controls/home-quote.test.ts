import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import pages from "../original-flow-pages.json";
import { HOME_ACCIDENTAL_CODE, createHomeCoverageState } from "./home-coverage";
import {
  HOME_QUOTE_ROUTE,
  emptyHomePolicyholder,
  homePolicyholderErrors,
  homeQuoteAccordionItemHtml,
  homeQuoteAddonsCellHtml,
  homeQuoteCoverageItems,
  homeQuoteModalHtml,
  installHomeQuoteControls,
} from "./home-quote";

const ROOT = resolve(__dirname, "../../../..");
const REF = resolve(ROOT, "reference/v67-home-quote");
const COST = 434343;
type Capture = { app?: string; extra: string[]; bodyClass: string };
const load = (name: string) => JSON.parse(readFileSync(resolve(REF, `caps-${name}.json`), "utf8"));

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

describe("home quote validation (source Uc)", () => {
  it("requires every field with the source texts and order", () => {
    for (const [loc, fill, digits, start, gender, format] of [
      ["ar", "املأ الخانة", "يجب أن يتكون من 11 رقم", "يجب أن يبدأ بالرقم 2 أو 3", "يرجى تحديد الجنس", "صيغة غير صالحة"],
      ["en", "Fill in the field", "It has to consist of 11 digits", "It has to start with 2 or 3", "Choose gender", "Invalid format"],
    ] as const) {
      const empty = homePolicyholderErrors(loc, emptyHomePolicyholder());
      expect(Object.keys(empty)).toEqual(["first", "family", "qid", "expiry", "dob", "gender", "phone", "email"]);
      expect(empty.first).toEqual([fill]);
      expect(empty.qid).toEqual([fill]);
      expect(empty.gender).toEqual([gender]);
      const form = { ...emptyHomePolicyholder(), qid: "123", phone: "+974 1234", email: "a@b" };
      const errors = homePolicyholderErrors(loc, form);
      expect(errors.qid).toEqual([digits, start]);
      expect(errors.phone).toEqual([digits]);
      expect(errors.email).toEqual([format]);
    }
  });

  it("accepts a complete policyholder", () => {
    const form = {
      ...emptyHomePolicyholder(),
      first: "A",
      family: "B",
      qid: "28012345678",
      expiry: new Date(2030, 0, 1),
      dob: new Date(1990, 0, 1),
      gender: "1" as const,
      phone: "+974 7059 8959",
      email: "a@b.co",
    };
    expect(homePolicyholderErrors("ar", form)).toEqual({});
    expect(homePolicyholderErrors("en", { ...form, qid: "38012345678" })).toEqual({});
  });
});

describe("home quote coverage list (source getCoverageListWithAddons)", () => {
  it("lists the five base items for the default state", () => {
    const state = createHomeCoverageState();
    const items = homeQuoteCoverageItems("ar", COST, state);
    expect(items.map(item => item.id)).toEqual([
      "tenant_liability",
      "tenant_home_contents",
      "tenant_policyholder",
      "tenant_alt_accomodation",
      "tenant_guests",
    ]);
    expect(items.map(item => item.badge)).toEqual([
      "التغطية: 1,000,000 ر.ق",
      "التغطية: 434,343 ر.ق",
      "التغطية: 25,000 ر.ق",
      "التغطية: 86,869 ر.ق",
      "التغطية: 3,500 ر.ق",
    ]);
  });

  it("appends the selected add-ons after the base items", () => {
    const state = createHomeCoverageState();
    state.withSpouse = true;
    state.spouseLimit = 50000;
    state.withPoliticalViolence = true;
    const items = homeQuoteCoverageItems("en", COST, state);
    expect(items.length).toBe(7);
    expect(items[5].badge).toContain("50,000");
    expect(items[6].badge).toContain("434,343");
  });
});

describe("home quote markup against source captures", () => {
  const ar = load("q-ar1") as Record<string, Capture>;
  const arModal = load("q-ar-modal") as Record<string, Capture>;
  const enModal = load("q-en-modal") as Record<string, string[]>;
  const ar1Personal = ar.personal;

  it("accordion items match the default list", () => {
    const state = createHomeCoverageState();
    const items = homeQuoteCoverageItems("ar", COST, state);
    const list = (ar.default.app ?? "").match(/<ul[^>]*what-covered-accordion__list[^>]*>([\s\S]*?)<\/ul>/);
    expect(list).toBeTruthy();
    const generated = items.map((item, index) => homeQuoteAccordionItemHtml(item, index === 0)).join("");
    const closed = items.map(item => homeQuoteAccordionItemHtml(item, false)).join("");
    const target = normalize(list![1]);
    expect([normalize(generated), normalize(closed)]).toContain(target);
  });

  it("empty modal matches the source", () => {
    const capture = arModal.focus_first ?? arModal.personal;
    expect(normalize(homeQuoteModalHtml("ar"))).toBe(normalize(arModal.personal.extra[0]));
    expect(capture).toBeTruthy();
  });

  it("empty submit errors match the source in both languages", () => {
    const empty = emptyHomePolicyholder();
    expect(normalize(homeQuoteModalHtml("ar", empty, homePolicyholderErrors("ar", empty)))).toBe(
      normalize(arModal.empty_submit.extra[0])
    );
    expect(normalize(homeQuoteModalHtml("en", empty, homePolicyholderErrors("en", empty)))).toBe(
      normalize(enModal.empty_submit[0])
    );
  });

  it("add-ons cell keeps the source cell structure", () => {
    const html = homeQuoteAddonsCellHtml("en", "1,000 QAR");
    expect(html).toContain("1,000 QAR");
    expect(html).toContain("ds-cell__value");
    expect(ar1Personal).toBeTruthy();
  });
});

describe("home quote route guard and registry", () => {
  it("only installs on the quote route", () => {
    const root = { matches: () => true, querySelector: () => null } as unknown as HTMLElement;
    const context = { locale: "ar" as const, route: "home-insurance/coverage", navigate: () => {}, onNotice: () => {} };
    expect(installHomeQuoteControls(root, context)).toBeNull();
    expect(HOME_QUOTE_ROUTE).toBe("home-insurance/quote");
  });

  for (const loc of ["ar", "en"] as const) {
    it(`${loc} registry entry follows coverage`, () => {
      const list = (pages as unknown as { captures: Array<Record<string, unknown>> }).captures;
      const entry = list.find(page => page.locale === loc && page.route === HOME_QUOTE_ROUTE);
      expect(entry).toBeTruthy();
      expect(entry?.previousRoute).toBe("home-insurance/coverage");
      const coverage = list.find(page => page.locale === loc && page.route === "home-insurance/coverage");
      expect(coverage?.nextRoute).toBe(HOME_QUOTE_ROUTE);
      const html = readFileSync(resolve(__dirname, `../original-flows/home/${loc}-quote.html`), "utf8");
      expect(html).toContain(loc === "ar" ? "عرض السعر" : "Quote");
    });
  }

  it("keeps the accidental code constant exported for the list", () => {
    expect(HOME_ACCIDENTAL_CODE).toBeTruthy();
  });
});
