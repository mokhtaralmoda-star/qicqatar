import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AccidentsControlContext } from "./accidents";
import {
  clearAccidentsQuoteContext,
  getAccidentsQuoteContext,
  saveAccidentsQuotePlan,
} from "./accidents-quote-context";
import {
  accidentsPlansBackPath,
  accidentsPlansPath,
  installAccidentsPlansControls,
} from "./accidents-plans";
import {
  ACCIDENTS_PLAN_700_GROUPS,
  ACCIDENTS_PLAN_OPTIONS,
  ACCIDENTS_PLANS,
  formatAccidentsPlanPrice,
} from "./accidents-plans-data";

const read = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-payment-select-plan.html`,
      import.meta.url
    ),
    "utf8"
  );

function click(element: Element): void {
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true })
  );
}

function key(element: Element, keyName: string): void {
  element.dispatchEvent(
    new KeyboardEvent("keydown", {
      bubbles: true,
      cancelable: true,
      key: keyName,
    })
  );
}

function fixture(locale: "ar" | "en" = "en"): HTMLElement {
  const root = document.createElement("main");
  root.innerHTML = read(locale);
  return root;
}

function context(
  locale: "ar" | "en",
  navigate = vi.fn(),
  onNotice = vi.fn()
): AccidentsControlContext {
  return {
    locale,
    route: `/${locale}/personal-accident-insurance/payment-select-plan`,
    navigate,
    onNotice,
  };
}

const expectedGroupNames = [
  "الوفاة جراء حادث",
  "الشلل",
  "العجز الكلي الدائم",
  "فقدان أعضاء الجسم / أجزاء من الجسم",
  "الحروق من الدرجة الثالثة",
  "الكسور وخلع الأطراف",
  "العلاج الطبيعي",
  "العلاج داخل المستشفى",
] as const;

const expectedMinimums = {
  200: [150000, 75000, 45000, 3750, 11250, 1250, 150, 200],
  400: [300000, 150000, 90000, 7500, 18000, 2500, 300, 300],
  700: [500000, 250000, 150000, 12500, 30000, 5000, 600, 500],
} as const;

describe("accident plan v45 source data", () => {
  it("keeps the exact rendered option order, ids, labels, and local references", () => {
    expect(ACCIDENTS_PLAN_OPTIONS.map(option => option.price)).toEqual([
      200, 400, 700,
    ]);
    expect(ACCIDENTS_PLAN_OPTIONS.map(option => option.id)).toEqual([
      "0-scheme",
      "1-scheme",
      "2-scheme",
    ]);
    expect(ACCIDENTS_PLAN_OPTIONS.map(option => option.label)).toEqual([
      "‎200",
      "‎400",
      "‎700",
    ]);
    expect(ACCIDENTS_PLAN_OPTIONS.map(option => option.localReference)).toEqual(
      ["local-reference-200", "local-reference-400", "local-reference-700"]
    );
    expect(JSON.stringify(ACCIDENTS_PLAN_OPTIONS)).not.toMatch(
      /schemecode|getpabquote|qid|passport|dateOfBirth|email|telephone/i
    );
  });

  it("contains all three independent plans, eight ordered groups, and 84 benefits", () => {
    expect(ACCIDENTS_PLANS.map(plan => plan.price)).toEqual([200, 400, 700]);
    expect(ACCIDENTS_PLANS.flatMap(plan => plan.groups)).toHaveLength(24);
    expect(
      ACCIDENTS_PLANS.flatMap(plan =>
        plan.groups.flatMap(group => group.benefits)
      )
    ).toHaveLength(84);
    ACCIDENTS_PLANS.forEach(plan => {
      expect(plan.groups).toHaveLength(8);
      expect(plan.groups.map(group => group.index)).toEqual([
        0, 1, 2, 3, 4, 5, 6, 7,
      ]);
      expect(plan.groups.map(group => group.names.ar)).toEqual(
        expectedGroupNames
      );
      expect(plan.groups.map(group => group.minimum)).toEqual(
        expectedMinimums[plan.price]
      );
      expect(plan.groups.flatMap(group => group.benefits)).toHaveLength(28);
    });
    expect(ACCIDENTS_PLAN_700_GROUPS).toHaveLength(8);
  });

  it("preserves captured benefit order, exact AR names, and null-limit session rows", () => {
    const physiotherapy = ACCIDENTS_PLANS.map(plan => plan.groups[6]);
    expect(physiotherapy.map(group => group.benefits.length)).toEqual([
      3, 3, 3,
    ]);
    expect(physiotherapy.map(group => group.benefits[2]?.limit)).toEqual([
      null,
      null,
      null,
    ]);
    expect(physiotherapy.map(group => group.benefits[2]?.limitText)).toEqual([
      null,
      null,
      null,
    ]);
    expect(physiotherapy.map(group => group.benefits[2]?.names.ar)).toEqual([
      "الحد الأقصى لعدد جلسات العلاج لكل حادث: 5",
      "الحد الأقصى لعدد جلسات العلاج لكل حادث: 10",
      "الحد الأقصى لعدد جلسات العلاج لكل حادث: 15",
    ]);
    expect(ACCIDENTS_PLANS[2].groups[6]?.benefits[0]?.names.ar).toBe(
      "العلاج الطبيعي الذي يعتبره الطبيب ضروريا من الناحية الطبية بعد مطالبة صحيحة بموجب البنود 12 أو 13 في غضون 10 أسابيع من حدوث الكسر أو الخلع"
    );
    expect(
      ACCIDENTS_PLANS.every(plan =>
        plan.groups.every(
          group =>
            group.sourceStatus === "source-render-verified-reference" &&
            group.translationStatus === "source-render-verified-reference"
        )
      )
    ).toBe(true);
  });

  it("uses source-style whole-number formatting and local paths only", () => {
    expect(formatAccidentsPlanPrice(500000)).toBe("500,000");
    expect(formatAccidentsPlanPrice(12500)).toBe("12,500");
    expect(accidentsPlansPath("ar")).toBe(
      "/ar/personal-accident-insurance/payment-select-plan"
    );
    expect(accidentsPlansBackPath("en")).toBe(
      "/en/personal-accident-insurance/user-contacts"
    );
    expect(accidentsPlansPath("en")).not.toMatch(/[?#]/);
  });
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

domDescribe("accident plan native DOM controller", () => {
  beforeEach(() => clearAccidentsQuoteContext());

  it("starts at 700 with all eight accordions collapsed and supports independent toggles", () => {
    const root = fixture();
    document.body.appendChild(root);
    const dispose = installAccidentsPlansControls(root, context("en"));
    const headers = Array.from(
      root.querySelectorAll<HTMLElement>(".accordion-header")
    );
    const first = headers[0]!;
    const second = headers[1]!;
    const content = first.nextElementSibling as HTMLElement;
    expect(headers).toHaveLength(8);
    expect(root.querySelectorAll(".quote__subcover-describe")).toHaveLength(28);
    expect(
      headers.every(node => node.getAttribute("aria-expanded") === "false")
    ).toBe(true);
    expect(content.style.display).toBe("none");

    click(first);
    click(second);
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(second.getAttribute("aria-expanded")).toBe("true");
    expect(content.style.display).toBe("");
    key(first, " ");
    expect(first.getAttribute("aria-expanded")).toBe("false");
    expect(second.getAttribute("aria-expanded")).toBe("true");
    expect(content.style.display).toBe("");
    dispose();
    root.remove();
  });

  it("updates each plan in place while preserving accordion state and omitting null-limit price rows", () => {
    const root = fixture("ar");
    document.body.appendChild(root);
    const dispose = installAccidentsPlansControls(root, context("ar"));
    const first = root.querySelector<HTMLElement>(".accordion-header")!;
    click(first);
    const radio400 = root.querySelector<HTMLInputElement>("#1-scheme")!;
    radio400.checked = true;
    radio400.dispatchEvent(new Event("change", { bubbles: true }));

    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(first.nextElementSibling?.getAttribute("style")).not.toContain(
      "display: none"
    );
    expect(
      root.querySelector<HTMLElement>(".selectPlan-accordion__price")
        ?.textContent
    ).toBe("من ‎300,000 ر.ق");
    expect(root.querySelectorAll(".quote__subcover-describe")).toHaveLength(28);
    expect(root.querySelectorAll(".quote__subcover-price")).toHaveLength(27);
    expect(root.textContent).toContain(
      "الحد الأقصى لعدد جلسات العلاج لكل حادث: 10"
    );
    expect(root.textContent).toContain("العلاج داخل المستشفى");

    const radio700 = root.querySelector<HTMLInputElement>("#2-scheme")!;
    radio700.checked = true;
    radio700.dispatchEvent(new Event("change", { bubbles: true }));
    expect(first.getAttribute("aria-expanded")).toBe("true");
    expect(root.textContent).toContain(
      "الحد الأقصى لعدد جلسات العلاج لكل حادث: 15"
    );
    expect(
      root.querySelector<HTMLElement>(".selectPlan-accordion__price")
        ?.textContent
    ).toBe("من ‎500,000 ر.ق");
    dispose();
    root.remove();
  });

  it("carries the selected 400 price into quote and restores it on a same-language return", () => {
    saveAccidentsQuotePlan("ar", 400);
    const root = fixture("ar");
    document.body.appendChild(root);
    const navigate = vi.fn();
    const dispose = installAccidentsPlansControls(
      root,
      context("ar", navigate)
    );
    expect(root.querySelector<HTMLInputElement>("#1-scheme")?.checked).toBe(
      true
    );
    click(root.querySelector<HTMLButtonElement>("button.mainBtn")!);
    expect(navigate).toHaveBeenCalledWith(
      "/ar/personal-accident-insurance/quote"
    );
    expect(getAccidentsQuoteContext("ar").planPrice).toBe(400);
    dispose();
    root.remove();
    clearAccidentsQuoteContext();
  });

  it("opens the local quote, guards help, navigates back, and restores default 700 markup", () => {
    const root = fixture("ar");
    document.body.appendChild(root);
    const form = root.querySelector<HTMLFormElement>("form.boxForm_step5")!;
    const initial = form.innerHTML;
    const navigate = vi.fn();
    const onNotice = vi.fn();
    const dispose = installAccidentsPlansControls(
      root,
      context("ar", navigate, onNotice)
    );

    click(root.querySelector<HTMLButtonElement>("button.mainBtn")!);
    expect(navigate).toHaveBeenCalledWith(
      "/ar/personal-accident-insurance/quote"
    );
    expect(onNotice).not.toHaveBeenCalled();
    const helpClick = new MouseEvent("click", {
      bubbles: true,
      cancelable: true,
    });
    root.querySelector(".conctactUs a")!.dispatchEvent(helpClick);
    expect(helpClick.defaultPrevented).toBe(true);
    expect(onNotice).toHaveBeenCalledWith(expect.stringContaining("المساعدة"));
    click(root.querySelector<HTMLElement>(".return_rr")!);
    expect(navigate).toHaveBeenCalledWith(
      "/ar/personal-accident-insurance/user-contacts"
    );

    const radio200 = root.querySelector<HTMLInputElement>("#0-scheme")!;
    radio200.checked = true;
    radio200.dispatchEvent(new Event("change", { bubbles: true }));
    dispose();
    expect(form.innerHTML).toBe(initial);
    expect(root.querySelector<HTMLInputElement>("#2-scheme")?.checked).toBe(
      true
    );
    expect(root.querySelector<HTMLInputElement>("#0-scheme")?.checked).toBe(
      false
    );
    expect(
      Array.from(root.querySelectorAll(".accordion-header")).every(
        node => node.getAttribute("aria-expanded") === "false"
      )
    ).toBe(true);
    root.remove();
  });
});
