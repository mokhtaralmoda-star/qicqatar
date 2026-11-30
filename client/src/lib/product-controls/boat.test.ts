import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  boatPhoneError,
  boatPlanForTabIndex,
  boatPolicyHref,
  installBoatProductControls,
  isValidBoatPhone,
  normalizeBoatPhone,
} from "./boat";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

describe("source-backed boat landing rules", () => {
  it("normalizes Qatar phone values to the source 974 plus subscriber digits", () => {
    expect(normalizeBoatPhone("+974 3000 0000")).toBe("97430000000");
    expect(normalizeBoatPhone("3000 0000")).toBe("97430000000");
    expect(normalizeBoatPhone("٠٥٠٠ ٠٠٠٠")).toBe("97405000000");
    expect(normalizeBoatPhone("00974 ۷۰۰۰ ۰۰۰۰")).toBe("97470000000");
    expect(normalizeBoatPhone("+974 ")).toBe("");
    expect(normalizeBoatPhone("")).toBe("");
  });

  it("enforces the published 3/5/6/7 Qatar subscriber prefixes", () => {
    for (const prefix of ["3", "5", "6", "7"])
      expect(isValidBoatPhone(`+974 ${prefix}000 0000`)).toBe(true);
    expect(isValidBoatPhone("+974 1000 0000")).toBe(false);
    expect(isValidBoatPhone("+974 3000 000")).toBe(false);
  });

  it("keeps the exact observed empty-submit errors localized", () => {
    expect(boatPhoneError("ar", "")).toBe("أدخل رقم جوالك");
    expect(boatPhoneError("en", "+974 ")).toBe("Enter your mobile number");
  });

  it("maps the two observed tabs to their published wording PDFs", () => {
    expect(boatPlanForTabIndex(0)).toBe("comprehensive");
    expect(boatPlanForTabIndex(1)).toBe("third_party_liability");
    expect(boatPolicyHref("comprehensive")).toBe(
      "https://qic.online/pdf/PleasureOwn_Wordings.pdf"
    );
    expect(boatPolicyHref("third_party_liability")).toBe(
      "https://qic.online/pdf/PleasureTP_Wordings.pdf"
    );
  });

  it("excludes boat from the generic owner without changing home ownership", () => {
    const page = read("../../pages/Home.tsx");
    expect(page).toContain('if (product.id === "home") return;');
    expect(page).toContain('if (product.id === "boat") return;');
    const boat = read("./boat.ts");
    expect(boat).toContain(
      "installHomePhoneInput(phone, context.locale, () => {})"
    );
    expect(boat).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|localStorage|sessionStorage)\b/
    );
    expect(boat).not.toContain('phone.type = "tel"');
  });

  it("retains two native text/numeric source masks in each language", () => {
    for (const locale of ["ar", "en"]) {
      const html = read(`../products/boat/${locale}.html`);
      expect([...html.matchAll(/data-test="PhoneQC-input"/g)]).toHaveLength(2);
      expect([
        ...html.matchAll(/ds-base-input__input-placeholder text-medium/g),
      ]).toHaveLength(2);
      expect([...html.matchAll(/inputmode="numeric"/g)]).toHaveLength(2);
      expect(html).not.toContain("data-client-phone");
    }
  });
});

describe.skipIf(typeof document === "undefined")(
  "boat native phone DOM",
  () => {
    function mount(locale: "ar" | "en") {
      const root = document.createElement("div");
      root.innerHTML = read(`../products/boat/${locale}.html`);
      document.body.append(root);
      const phones = Array.from(
        root.querySelectorAll<HTMLInputElement>(
          'input[data-test="PhoneQC-input"]'
        )
      );
      const originals = phones.map(phone =>
        phone.closest(".ds-base-phone-input")!.cloneNode(true)
      );
      const notices: string[] = [];
      const routes: string[] = [];
      const cleanup = installBoatProductControls(root, {
        locale,
        route: `/${locale}/boat-yacht-insurance`,
        navigate: path => routes.push(path),
        onNotice: text => notices.push(text),
      });
      return { root, phones, originals, notices, routes, cleanup };
    }

    it("installs the native empty prefix and restores the original disabled DOM", () => {
      for (const locale of ["ar", "en"] as const) {
        const { root, phones, originals, cleanup } = mount(locale);
        phones.forEach(phone => {
          expect(phone.value).toBe("+974 ");
          expect(phone.type).toBe("text");
          expect(phone.inputMode).toBe("numeric");
          expect(phone.dir).toBe("ltr");
          expect(phone.disabled).toBe(false);
          expect(phone.placeholder).toBe(" ");
          expect(
            phone.closest(".ds-base-input")?.hasAttribute("data-client-phone")
          ).toBe(false);
        });
        cleanup();
        phones.forEach((phone, index) => {
          expect(phone.value).toBe("");
          expect(
            phone.closest(".ds-base-phone-input")!.isEqualNode(originals[index])
          ).toBe(true);
        });
        root.remove();
      }
    });

    it("normalizes edits and retains a middle selection after the country code", () => {
      const {
        root,
        phones: [phone, other],
        cleanup,
      } = mount("ar");
      phone.focus();
      phone.value = "+974 ٣٠٠١ ٢٠٠٠";
      phone.setSelectionRange(8, 11);
      phone.dispatchEvent(new Event("input", { bubbles: true }));
      expect(phone.value).toBe("+974 3001 2000");
      expect([phone.selectionStart, phone.selectionEnd]).toEqual([8, 11]);
      expect(other.value).toBe("+974 ");
      phone.setSelectionRange(0, 0);
      phone.dispatchEvent(new Event("select"));
      expect(phone.selectionStart).toBe(5);
      phone.value = "";
      phone.dispatchEvent(new Event("input", { bubbles: true }));
      expect(phone.value).toBe("+974 ");
      cleanup();
      root.remove();
    });

    it("validates only the closest form and opens the local marina without a phone payload", () => {
      const {
        root,
        phones: [phone, other],
        notices,
        routes,
        cleanup,
      } = mount("en");
      const cta = (field: HTMLInputElement) =>
        field
          .closest(".form-wrapper")!
          .querySelector<HTMLButtonElement>(
            'button[data-local-action="quote"]'
          )!;
      phone.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      expect(phone.validationMessage).toBe("Enter your mobile number");
      phone.value = "50000000";
      phone.dispatchEvent(new Event("input", { bubbles: true }));
      expect(phone.validity.customError).toBe(false);
      cta(other).click();
      expect(other.validationMessage).toBe("Enter your mobile number");
      expect(notices).toHaveLength(0);
      phone.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true })
      );
      expect(notices).toHaveLength(0);
      expect(routes).toEqual(["/en/boat-yacht-insurance/boat-marina"]);
      cleanup();
      cta(phone).click();
      expect(notices).toHaveLength(0);
      expect(routes).toHaveLength(1);
      root.remove();
    });
  }
);
