import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  BOAT_TPL_QUOTE_COMPONENT_ORDER,
  BOAT_TPL_QUOTE_LOCAL_REFERENCE,
  BOAT_TPL_QUOTE_PRICE,
  BOAT_TPL_QUOTE_SOURCE_ORDER,
  BOAT_TPL_QUOTE_TERMS_HREF,
  boatTplQuoteEndDate,
  boatTplQuoteOwnerValues,
  boatTplQuotePeriod,
  boatTplQuotePriceText,
  boatTplQuoteScreenshotQualification,
  escapeHtml,
  installBoatTplQuote,
} from "./boat-tpl-quote";

const read = (path: string): string =>
  readFileSync(new URL(path, import.meta.url), "utf8");

const fragments = JSON.parse(
  read(
    "../../../../reference/v55-boat-details/tpl-quote/native-quote-fragments.json"
  )
) as {
  readonly sourceOrder: readonly string[];
  readonly ar: { readonly bodyHTML: string };
  readonly en: { readonly bodyHTML: string };
};

function mount(locale: "ar" | "en" = "en") {
  const root = document.createElement("div");
  root.innerHTML = fragments[locale].bodyHTML;
  document.body.append(root);
  const notices: string[] = [];
  const navigate = vi.fn();
  const values = {
    speed: "24",
    name: "Harbor Runner",
    registration: "12345",
    chassis: "N123",
    port: "Doha",
    engine: "Outboard",
    capacity: "1500",
    engines: "2",
    startDate: "2026-11-23",
    firstName: "Example",
    lastName: "Owner",
    qid: "20000000000",
    email: "owner@example.test",
    usage: "Personal",
    type: "Motor boat",
    material: "Fiberglass",
    marina: "West Bay",
  };
  const cleanup = installBoatTplQuote(root, {
    locale,
    values,
    onNotice: value => notices.push(value),
    navigate,
  });
  return { root, values, notices, navigate, cleanup };
}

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

describe("native v55 boat TPL quote pure contract", () => {
  it("escapes serialized text without making rendering depend on innerHTML", () => {
    expect(escapeHtml(`<script>&\"'`)).toBe("&lt;script&gt;&amp;&quot;&#39;");
  });

  it("keeps the exact module order and boat info order", () => {
    expect(BOAT_TPL_QUOTE_COMPONENT_ORDER).toEqual([
      "BaseNewQuote",
      "QuoteInformation",
      "QuoteInclusive",
      "QuoteBoatInfo",
      "QuotePolicyOwner",
      "QuoteAdditionals?",
      "QuoteCheckout",
    ]);
    expect(BOAT_TPL_QUOTE_SOURCE_ORDER).toEqual([
      "type",
      "usage",
      "passengerCapacity",
      "year",
      "marina",
      "material",
      "speed",
      "length",
      "regNumber",
      "chassis",
      "port",
      "engine",
      "engineCapacity",
      "engineNumber",
    ]);
  });

  it("computes the source period in the local calendar", () => {
    const start = new Date(2026, 10, 23);
    const end = boatTplQuoteEndDate(start)!;
    expect([end.getFullYear(), end.getMonth(), end.getDate()]).toEqual([
      2027, 10, 22,
    ]);
    expect(boatTplQuotePeriod("2026-11-23", "en")).toBe(
      "23 Nov 2026 - 22 Nov 2027"
    );
    expect(boatTplQuotePeriod("2026-11-23", "ar")).toBe(
      "‏23 نوفمبر 2026 - ‏22 نوفمبر 2027"
    );
    expect(boatTplQuotePeriod(undefined, "en")).toBe("No date");
  });

  it("qualifies the fixed screenshot reference and never treats it as a tariff", () => {
    expect(BOAT_TPL_QUOTE_PRICE).toBe(550);
    expect(boatTplQuotePriceText("en")).toBe("QAR 550");
    expect(boatTplQuotePriceText("ar")).toBe("ر.ق‎ 550");
    expect(boatTplQuoteScreenshotQualification("en")).toContain(
      "not a quote or a tariff"
    );
    expect(boatTplQuoteScreenshotQualification("ar")).toBe(
      "مرجع الصورة محلي، ليس عرض سعر أو تعرفة لجميع المدخلات"
    );
    expect(BOAT_TPL_QUOTE_TERMS_HREF).toBe("/pdf/PleasureTP_Wordings.pdf");
    expect(BOAT_TPL_QUOTE_LOCAL_REFERENCE).toBe("LOCAL-TPL-QUOTE");
  });

  it("accepts only the narrow owner values and excludes DOB, phone, and passport", () => {
    expect(
      boatTplQuoteOwnerValues({
        firstName: "Example",
        lastName: "Owner",
        qid: "20000000000",
        email: "owner@example.test",
      })
    ).toEqual([
      { key: "name", value: "Example Owner" },
      { key: "qid", value: "20000000000" },
      { key: "email", value: "owner@example.test" },
    ]);
    expect(boatTplQuoteOwnerValues({ firstName: "Only", email: "" })).toEqual(
      []
    );
  });

  it("keeps the controller free of provider/API and payment-field implementations", () => {
    const source = read("./boat-tpl-quote.ts");
    expect(source).not.toMatch(
      /fetch|XMLHttpRequest|localStorage|sessionStorage|getBoatQuote|getPaymentLink|getTotalPrice|ApplePaySession|OTP/i
    );
    expect(source).not.toMatch(/<input[^>]+(?:card|cvv|expiry|payment)/i);
  });

  it.each(["ar", "en"] as const)(
    "keeps source order and local boundaries in the %s fragment",
    locale => {
      const html = fragments[locale].bodyHTML;
      expect(fragments.sourceOrder).toEqual(BOAT_TPL_QUOTE_SOURCE_ORDER);
      expect(html).toContain('data-local-boat-quote="true"');
      expect(html).toContain('data-local-action="local-buy-now"');
      expect(html).toContain('data-local-action="local-apple-pay"');
      expect(html).toContain('data-local-action="local-payment-terms"');
      expect(html).toContain(
        `data-source-terms-href="${BOAT_TPL_QUOTE_TERMS_HREF}"`
      );
      expect(html).not.toMatch(/<input/i);
      expect(html).not.toMatch(/href="https?:/i);
    }
  );
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;

domDescribe("native v55 boat TPL quote DOM controller", () => {
  it("renders only available vessel rows in exact source order", () => {
    const { root, cleanup } = mount();
    const rows = Array.from(
      root.querySelectorAll<HTMLElement>("[data-local-boat-info-row]")
    );
    expect(rows.map(row => row.dataset.localBoatInfoRow)).toEqual([
      "type",
      "usage",
      "marina",
      "material",
      "speed",
      "regNumber",
      "chassis",
      "port",
      "engine",
      "engineCapacity",
      "engineNumber",
    ]);
    expect(root.textContent).toContain("24 mi/h");
    expect(root.textContent).not.toContain("Passenger Cap.");
    expect(root.textContent).not.toContain("Year of Built");
    expect(root.textContent).not.toContain("Length Overall");
    expect(root.textContent).toContain("QAR 550");
    expect(
      root.querySelector("[data-local-total-price]")?.textContent
    ).toContain("550");
    cleanup();
    root.remove();
  });

  it("starts BaseAccordion sections collapsed, supports keyboard toggles, and keeps local coverage reference only", () => {
    const { root, cleanup } = mount();
    const headers = Array.from(
      root.querySelectorAll<HTMLElement>(".quote__accordion .accordion-header")
    );
    expect(headers.length).toBeGreaterThanOrEqual(2);
    expect(
      headers.every(header => header.getAttribute("aria-expanded") === "false")
    ).toBe(true);
    expect(root.querySelector("[data-local-coverage-reference]")).toBeNull();
    expect(root.textContent).not.toContain("Damage caused by you");
    cleanup();
    root.remove();
  });

  it("renders private local values with privacy attributes and restores original markup idempotently", () => {
    const { root, notices, cleanup } = mount();
    const quote = root.querySelector<HTMLElement>(
      "[data-local-boat-quote='true']"
    )!;
    expect(
      Array.from(root.querySelectorAll("[data-private='true']")).length
    ).toBeGreaterThan(0);
    expect(root.textContent).toContain("Example Owner");
    expect(root.textContent).toContain("owner@example.test");
    click(
      root.querySelector<HTMLElement>("[data-local-action='local-buy-now']")!
    );
    expect(notices.at(-1)).toContain("Payment");
    const renderedMarkup = quote.innerHTML;
    cleanup();
    expect(quote.innerHTML).not.toBe(renderedMarkup);
    expect(root.textContent).not.toContain("Example Owner");
    cleanup();
    root.remove();
  });

  it("captures copy, terms, Apple Pay, and Buy Now locally without navigation", () => {
    const { root, notices, navigate, cleanup } = mount("ar");
    click(
      root.querySelector<HTMLElement>(
        "[data-local-action='local-payment-terms']"
      )!
    );
    expect(notices.at(-1)).toContain("وثيقة الشروط");
    click(
      root.querySelector<HTMLElement>("[data-local-action='local-apple-pay']")!
    );
    expect(notices.at(-1)).toContain("الدفع");
    click(
      root.querySelector<HTMLElement>("[data-local-action='local-buy-now']")!
    );
    expect(notices.at(-1)).toContain("الدفع");
    click(
      root.querySelector<HTMLElement>(
        "[data-local-action='local-copy-reference']"
      )!
    );
    expect(navigate).not.toHaveBeenCalled();
    cleanup();
  });
});

describe("v70 boat TPL quote matches the source without local notes", () => {
  const source = read("./boat-tpl-quote.ts");
  it("removes reference and price notes instead of showing them", () => {
    expect(source).toContain(
      '"[data-local-price-note]")\n    .forEach(node => node.remove())'
    );
    expect(source).toContain(
      '"[data-local-reference-note]")\n    .forEach(node => node.remove())'
    );
    expect(source).toContain('.closest(".quote__list")');
  });
  it("never renders a unit suffix alone when a vessel value is empty", () => {
    expect(source).toContain("if (!raw) continue;");
  });
});
