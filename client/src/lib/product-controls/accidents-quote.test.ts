import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AccidentsControlContext } from "./accidents";
import {
  clearAccidentsFlowSession,
  getAccidentsPrimary,
  saveAccidentsContacts,
  saveAccidentsDob,
  saveAccidentsName,
  saveAccidentsQid,
} from "./accidents-flow-session";
import {
  accidentsQuoteTotal,
  clearAccidentsQuoteContext,
  saveAccidentsQuotePeriod,
  saveAccidentsQuotePersonCount,
  saveAccidentsQuotePlan,
} from "./accidents-quote-context";
import {
  accidentsQuoteBackPath,
  accidentsQuoteEndDate,
  accidentsQuoteInsuredRows,
  accidentsQuoteOwnerValues,
  formatAccidentsQuoteDate,
  installAccidentsQuoteControls,
} from "./accidents-quote";
import { ACCIDENTS_QUOTE_PLANS } from "./accidents-quote-data";
import { ACCIDENTS_PLANS } from "./accidents-plans-data";

const read = (locale: "ar" | "en") =>
  readFileSync(
    new URL(
      `../original-flows/accidents/${locale}-quote.html`,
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

function context(
  locale: "ar" | "en",
  navigate = vi.fn(),
  onNotice = vi.fn()
): AccidentsControlContext {
  return {
    locale,
    route: `/${locale}/personal-accident-insurance/quote`,
    navigate,
    onNotice,
  };
}

function fixture(locale: "ar" | "en" = "en"): HTMLElement {
  const root = document.createElement("div");
  root.innerHTML = read(locale);
  return root;
}

describe("accidents quote pure source contract", () => {
  beforeEach(() => {
    clearAccidentsQuoteContext();
    clearAccidentsFlowSession();
  });

  it("keeps the exact local back path and source date formats", () => {
    const start = new Date(2026, 10, 23);
    const end = accidentsQuoteEndDate(start, 1);
    expect(accidentsQuoteBackPath("ar")).toBe(
      "/ar/personal-accident-insurance/payment-select-plan"
    );
    expect(formatAccidentsQuoteDate(start, "en")).toBe("23 Nov 2026");
    expect(formatAccidentsQuoteDate(start, "ar")).toBe("‏23 نوفمبر 2026");
    expect(end.getFullYear()).toBe(2027);
    expect(end.getMonth()).toBe(10);
    expect(end.getDate()).toBe(22);
    expect(formatAccidentsQuoteDate(end, "en")).toBe("22 Nov 2027");
  });

  it("retains the three selected reference prices without scaling", () => {
    expect(ACCIDENTS_PLANS.map(plan => plan.price)).toEqual([200, 400, 700]);
    expect(ACCIDENTS_PLANS.every(plan => plan.groups.length === 8)).toBe(true);
    expect(
      ACCIDENTS_PLANS.every(
        plan =>
          plan.groups.reduce(
            (count, group) => count + group.benefits.length,
            0
          ) === 28
      )
    ).toBe(true);
    expect(
      ACCIDENTS_QUOTE_PLANS.map(plan => plan.groups[6]?.benefits[2]?.names.en)
    ).toEqual([
      "Maximum number of sessions per accident",
      "Maximum number of sessions per accident",
      "Maximum number of sessions per accident",
    ]);
    expect(
      ACCIDENTS_QUOTE_PLANS.map(plan => plan.groups[6]?.benefits[2]?.limit)
    ).toEqual([5, 10, 15]);
  });
  it.each(["ar", "en"] as const)(
    "maps only the five accepted owner values in %s without passport",
    locale => {
      saveAccidentsName(locale, "Example", "Synthetic");
      saveAccidentsDob(locale, new Date(1991, 0, 1));
      saveAccidentsQid(locale, "20000000000", new Date(2028, 0, 1));
      saveAccidentsContacts(locale, "+974 5550 0000", "example@example.com");
      expect(
        accidentsQuoteOwnerValues(getAccidentsPrimary(locale), locale)
      ).toEqual([
        "Example Synthetic",
        locale === "ar" ? "‏01.01.1991" : "01.01.1991",
        "20000000000",
        "+974 5550 0000",
        "example@example.com",
      ]);
    }
  );
  it("keeps direct or missing data empty instead of inventing a person", () => {
    expect(accidentsQuoteOwnerValues(getAccidentsPrimary("ar"), "ar")).toEqual([
      "—",
      "—",
      "—",
      "—",
      "—",
    ]);
  });
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

domDescribe("accidents quote native DOM controller", () => {
  beforeEach(() => {
    clearAccidentsQuoteContext();
    clearAccidentsFlowSession();
  });

  it("uses the selected plan price for both quote rows and keeps all source groups", () => {
    const root = fixture();
    document.body.appendChild(root);
    saveAccidentsQuotePlan("en", 400);
    saveAccidentsQuotePeriod("en", new Date(2026, 10, 23), 2);
    saveAccidentsQuotePersonCount("en", 3);
    const onNotice = vi.fn();
    const dispose = installAccidentsQuoteControls(
      root,
      context("en", vi.fn(), onNotice)
    );

    expect(
      root.querySelector("[data-local='selected-premium']")?.textContent
    ).toBe(" QAR 400.00 ");
    expect(
      root.querySelector("[data-local='total-premium']")?.textContent
    ).toBe(" QAR 400.00 ");
    expect(root.querySelector("[data-local='person-title']")?.textContent).toBe(
      "3 people "
    );
    expect(
      root.querySelector("[data-local='policy-period']")?.textContent
    ).toContain("23 Nov 2026 - 22 Nov 2028");
    expect(
      root.querySelectorAll(".quote__inclusive .accordion-item")
    ).toHaveLength(8);
    expect(root.querySelectorAll(".quote__subcover-describe")).toHaveLength(28);
    expect(root.querySelectorAll(".quote__invent")).toHaveLength(3);
    expect(root.textContent).toContain(
      "Maximum number of sessions per accident"
    );
    expect(root.textContent).toContain("Insurance Limit: 10");
    expect(root.textContent).not.toContain("Insurance Limit: 15");

    const headers = root.querySelectorAll<HTMLElement>(
      ".quote__accordion > .accordion-item > .accordion-header"
    );
    click(headers[0]!);
    click(headers[1]!);
    expect(headers[0]?.getAttribute("aria-expanded")).toBe("true");
    expect(headers[1]?.getAttribute("aria-expanded")).toBe("true");
    key(headers[0]!, " ");
    expect(headers[0]?.getAttribute("aria-expanded")).toBe("false");
    expect(headers[1]?.getAttribute("aria-expanded")).toBe("true");

    click(root.querySelector<HTMLElement>(".quote__copy-group")!);
    expect(onNotice).toHaveBeenCalledWith(
      "Clipboard is unavailable; the local preview reference was not copied."
    );

    dispose();
    expect(root.querySelectorAll(".quote__invent")).toHaveLength(0);
    expect(
      root.querySelector("[data-local='total-premium']")?.textContent?.trim()
    ).toBe("QAR 700.00");
    root.remove();
  });

  it("guards Buy Now, branches terms locally, and cleans up help/modal state", () => {
    const root = fixture("ar");
    document.body.appendChild(root);
    const credit = root.querySelector<HTMLInputElement>("#credit-card")!;
    credit.disabled = true;
    const onNotice = vi.fn();
    const dispose = installAccidentsQuoteControls(
      root,
      context("ar", vi.fn(), onNotice)
    );
    const acceptance = root.querySelector<HTMLInputElement>("#acceptCheck")!;
    acceptance.checked = false;
    click(
      root.querySelector<HTMLButtonElement>(
        "[data-local-action='local-payment-boundary']"
      )!
    );
    expect(onNotice).toHaveBeenLastCalledWith(
      "يرجى تأكيد الشروط قبل المتابعة."
    );
    acceptance.checked = true;
    click(
      root.querySelector<HTMLButtonElement>(
        "[data-local-action='local-payment-boundary']"
      )!
    );
    expect(onNotice).toHaveBeenLastCalledWith(
      "لا يتم الدفع أو إصدار الوثيقة في هذه المعاينة المحلية."
    );

    expect(credit.disabled).toBe(false);
    expect(credit.checked).toBe(true);
    credit.click();
    expect(credit.checked).toBe(true);
    click(
      root.querySelector<HTMLElement>(
        "[data-local-action='local-payment-terms']"
      )!
    );
    const terms = document.querySelector<HTMLElement>(
      "[data-local-modal='terms']"
    )!;
    expect(terms).toBeTruthy();
    expect(terms.parentElement).toBe(document.body);
    expect(terms.classList.contains("popup_big")).toBe(false);
    expect(terms.querySelector("[data-v-8f709276]")).toBeTruthy();
    expect(terms.textContent).toContain("Paywise QFC Branch");
    key(terms, "Escape");
    expect(document.querySelector("[data-local-modal='terms']")).toBeNull();
    expect(document.body.classList.contains("overflow-off")).toBe(false);

    click(root.querySelector<HTMLElement>(".conctactUs a")!);
    const help = root.querySelector<HTMLElement>("[data-local-modal='help']")!;
    expect(help.hidden).toBe(false);
    const phone = help.querySelector<HTMLInputElement>("[data-local-phone]")!;
    phone.value = "55500000";
    help
      .querySelector<HTMLFormElement>("form")!
      .dispatchEvent(
        new SubmitEvent("submit", { bubbles: true, cancelable: true })
      );
    expect(onNotice).toHaveBeenLastCalledWith(
      "خدمة المساعدة لدى QIC غير متصلة بهذه النسخة المحلية؛ لم يتم إرسال طلب تواصل."
    );
    click(help.querySelector<HTMLElement>(".local-close-modal")!);
    expect(help.hidden).toBe(true);
    expect(help.style.display).toBe("none");
    expect(
      root.querySelector<HTMLElement>("[data-local-help-backdrop]")?.style
        .display
    ).toBe("none");
    expect(phone.value).toBe("");

    dispose();
    expect(credit.disabled).toBe(true);
    expect(document.body.classList.contains("overflow-off")).toBe(false);
    root.remove();
  });
  it("renders accepted owner values as text and clears them on dispose", () => {
    saveAccidentsName("en", "Example", "Synthetic");
    saveAccidentsDob("en", new Date(1991, 0, 1));
    saveAccidentsQid("en", "20000000000", new Date(2028, 0, 1));
    saveAccidentsContacts("en", "+974 5550 0000", "example@example.com");
    const root = fixture();
    document.body.appendChild(root);
    const dispose = installAccidentsQuoteControls(root, context("en"));
    const fields = [...root.querySelectorAll(".quote__policy-value")];
    expect(fields.map(node => node.textContent)).toEqual([
      "Example Synthetic",
      "01.01.1991",
      "20000000000",
      "+974 5550 0000",
      "example@example.com",
    ]);
    expect(
      fields.every(node => node.getAttribute("data-private") === "true")
    ).toBe(true);
    expect(root.querySelector(".quote__info-copy")?.textContent).toMatch(
      /^LOCAL-[A-F0-9]{8}$/
    );
    expect(
      root.querySelector(".quote__copy-group")?.getAttribute("aria-label")
    ).toContain("not a quote issued by QIC");
    dispose();
    expect(root.textContent).not.toContain("Example Synthetic");
    expect(root.textContent).not.toContain("example@example.com");
    expect(root.querySelector(".quote__info-copy")?.textContent).toBe("—");
    root.remove();
  });
});

describe("accidents quote insured list (source QuoteInsuredMember)", () => {
  const primary = {
    firstName: "Ali",
    lastName: "Saleh",
    dateOfBirth: new Date(1990, 0, 2),
    qid: "28763400001",
    expiry: null,
    phone: "",
    email: "",
    gender: "1",
    nationalityCode: "153",
  };
  const member = {
    firstName: "Sara",
    lastName: "Ali",
    dateOfBirth: new Date(2015, 4, 6),
    passportNo: "P123",
    relationCode: "001",
    gender: "2",
    nationalityCode: "082",
  };
  it("shows each insured person's entered data instead of dashes", () => {
    const en = accidentsQuoteInsuredRows("en", primary, [member], 2);
    expect(en[0]).toMatchObject({
      name: "Ali Saleh",
      relation: "Policy Holder",
      dob: "02.01.1990",
      qid: "28763400001",
      gender: "Male",
      nationality: "Saudi Arabia",
    });
    expect(en[1]).toMatchObject({
      name: "Sara Ali",
      dob: "06.05.2015",
      qid: "P123",
      gender: "Female",
      nationality: "India",
    });
    const ar = accidentsQuoteInsuredRows("ar", primary, [member], 2);
    expect(ar[0].relation).toBe("الشخص المؤمن");
    expect(ar[1].relation).toBe("أخ");
    expect(ar[1].gender).toBe("أنثى");
  });
});

describe("accidents policy price by insured persons", () => {
  it("multiplies the selected plan by every insured person", () => {
    expect(accidentsQuoteTotal(400, 2)).toBe(800);
    expect(accidentsQuoteTotal(700, 3)).toBe(2100);
    expect(accidentsQuoteTotal(200, 1)).toBe(200);
    expect(accidentsQuoteTotal(200, 0)).toBe(200);
  });
});
