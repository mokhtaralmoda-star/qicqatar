import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  boatContactEmailEdit,
  boatContactEmailValid,
  boatContactPromoEdit,
  installBoatContact,
  maskBoatContactEmail,
  normalizeBoatContactEmail,
} from "./boat-contact";

type FragmentFile = {
  errorScopeAttribute: string;
  formAttribute: string;
  fieldAttribute: string;
  proceedAttribute: string;
  fragments: Record<
    "ar" | "en",
    {
      header: { text: string };
      dir: string;
      formClass: string;
      sourceProps: {
        email: {
          type: string;
          name: string;
          inputStyle: string;
          trim: boolean;
          maskSlots: number;
          required: boolean;
          emailValidator: boolean;
        };
        promocode: {
          initiallyExpanded: boolean;
          mask: string;
          maxLength: number;
        };
        acceptance: {
          id: string;
          name: string;
          default: boolean;
          sourceIsUiStateOnly: boolean;
        };
      };
      assetUrls: Record<string, string>;
      html: string;
    }
  >;
};

const read = (relative: string): string =>
  readFileSync(new URL(relative, import.meta.url), "utf8");
const fragments = JSON.parse(
  read(
    "../../../../reference/v55-boat-details/contact-information/native-contact-fragments.json"
  )
) as FragmentFile;

function inputEvent(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.setSelectionRange(value.length, value.length);
  input.dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));
}

function click(element: Element): void {
  element.dispatchEvent(
    new MouseEvent("click", { bubbles: true, cancelable: true })
  );
}

function fixture(locale: "ar" | "en" = "en"): HTMLElement {
  const root = document.createElement("main");
  root.innerHTML = fragments.fragments[locale].html;
  return root;
}

describe("v55 native boat contact source helpers", () => {
  it("uses the source 100-slot email mask and trims/normalizes submit values", () => {
    expect(maskBoatContactEmail(" A+B@example.test ")).toBe("A+B@example.test");
    expect(boatContactEmailEdit("a".repeat(101))).toHaveLength(100);
    expect(boatContactEmailValid(" A+B@example.test ")).toBe(true);
    expect(boatContactEmailValid("a..b@example.test")).toBe(false);
    expect(boatContactEmailValid("a@b")).toBe(false);
    expect(normalizeBoatContactEmail(" A+B@example.test ")).toBe(
      "a%2bb@example.test"
    );
  });

  it("keeps PromoInputWithApply X×12 slots without claiming a validation result", () => {
    expect(boatContactPromoEdit("SAVE-2026-OVERFLOW")).toBe("SAVE-2026-OV");
    expect(boatContactPromoEdit("a b!")).toBe("a b!");
  });

  it("retains both exact locale fragments, source props, hooks, and privacy markers", () => {
    expect(fragments.formAttribute).toBe("data-local-boat-field-form");
    expect(fragments.fieldAttribute).toBe("data-local-boat-field");
    expect(fragments.proceedAttribute).toBe("data-local-boat-proceed");
    expect(fragments.errorScopeAttribute).toBe("data-v-78b5afd8");
    for (const [locale, title, dir] of [
      ["ar", "أدخل معلومات الاتصال بك", "rtl"],
      ["en", "Enter Your Contacts", "ltr"],
    ] as const) {
      const fragment = fragments.fragments[locale];
      expect(fragment.header.text).toBe(title);
      expect(fragment.dir).toBe(dir);
      expect(fragment.formClass).toBe("boxForm_step8");
      expect(fragment.sourceProps.email).toMatchObject({
        type: "text",
        name: "email",
        inputStyle: "big",
        trim: true,
        maskSlots: 100,
        required: true,
        emailValidator: true,
      });
      expect(fragment.sourceProps.promocode).toMatchObject({
        initiallyExpanded: false,
        mask: "X repeated 12",
        maxLength: 12,
      });
      expect(fragment.sourceProps.acceptance).toMatchObject({
        id: "acceptCheck",
        name: "acceptCheck",
        default: true,
        sourceIsUiStateOnly: true,
      });
      expect(fragment.html).toContain(
        'class="boxForm_step8" data-local-boat-field-form="contact"'
      );
      expect(fragment.html).toContain('data-local-boat-field="email"');
      expect(fragment.html).toContain('data-local-boat-field="promo"');
      expect(fragment.html).toContain('data-local-boat-proceed="true"');
      expect(fragment.html).toContain('id="acceptCheck"');
      expect(fragment.html).toContain('name="acceptCheck" checked');
      expect(fragment.html).toContain(
        locale === "ar"
          ? "جميع البيانات التي نجمعها محمية وتستعمل فقط لتحسين تجربتك"
          : "All the data we collect is protected and is only used to improve your experience"
      );
      expect(fragment.assetUrls.promoIcon).toBe(
        `/qic-product-assets/${locale}-promocode.141ba57a.svg`
      );
      expect(fragment.assetUrls.checkboxChecked).toBe(
        `/qic-product-assets/${locale}-checkbox.9d839e56.svg`
      );
    }
  });

  it("keeps the implementation local-only and does not execute provider behavior", () => {
    const source = read("./boat-contact.ts");
    expect(source).not.toMatch(
      /\b(?:fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|history|setContacts|isPromocdoeValid|emailVerification)\b/
    );
    expect(source).toContain("source validates email only");
    expect(source).toContain("sourceIsUiStateOnly");
    expect(
      read(
        "../../../../reference/v55-boat-details/contact-information/native-contact-extra.css"
      )
    ).toBe(
      read(
        "../../../../reference/v55-boat-details/contact-information/source-contact.css"
      )
    );
  });
});

const domDescribe = typeof document === "undefined" ? describe.skip : describe;
domDescribe("v55 native boat contact DOM owner", () => {
  it("renders email errors, accepts a valid email, and leaves checkbox out of local values", () => {
    const root = fixture();
    document.body.append(root);
    const onValid = vi.fn();
    const dispose = installBoatContact(root, {
      locale: "en",
      onValid,
      onNotice: vi.fn(),
    });
    const form = root.querySelector<HTMLFormElement>("form")!;
    const email = root.querySelector<HTMLInputElement>(
      'input[data-local-boat-field="email"]'
    )!;
    const error = root.querySelector<HTMLElement>(".error-input-message")!;
    const check = root.querySelector<HTMLInputElement>("#acceptCheck")!;
    expect(email.getAttribute("autocomplete")).toBe("off");
    expect(email.hasAttribute("data-private")).toBe(true);
    check.checked = false;
    click(form.querySelector<HTMLButtonElement>("[data-local-boat-proceed]")!);
    expect(onValid).not.toHaveBeenCalled();
    expect(error.hidden).toBe(false);
    inputEvent(email, "A+B@example.test");
    click(form.querySelector<HTMLButtonElement>("[data-local-boat-proceed]")!);
    expect(onValid).toHaveBeenCalledWith({
      email: "a%2bb@example.test",
      promo: "",
    });
    expect(onValid.mock.lastCall?.[0]).not.toHaveProperty("acceptance");
    dispose();
    root.remove();
  });

  it("expands the native X×12 promo input and reports Apply as unavailable without status claims", () => {
    const root = fixture();
    document.body.append(root);
    const notices = vi.fn();
    const dispose = installBoatContact(root, {
      locale: "en",
      onValid: vi.fn(),
      onNotice: notices,
    });
    const title = root.querySelector<HTMLElement>(
      ".promocodeApplyInput__title"
    )!;
    click(title);
    const promo = root.querySelector<HTMLInputElement>(
      'input[data-local-boat-field="promo"]'
    )!;
    expect(promo).not.toBeNull();
    inputEvent(promo, "SAVE-2026-OVERFLOW");
    const apply = root.querySelector<HTMLButtonElement>(
      "[data-local-boat-promo-apply]"
    )!;
    expect(promo.value).toBe("SAVE-2026-OV");
    click(apply);
    expect(notices).toHaveBeenCalledOnce();
    expect(root.querySelector(".promocodeApplyInput__status")).toBeNull();
    expect(root.textContent).not.toContain("Your promo code has been applied");
    dispose();
    root.remove();
  });

  it("detaches all listeners, clears dynamic input state, restores markup, and is idempotent", () => {
    const root = fixture("ar");
    document.body.append(root);
    const form = root.querySelector<HTMLFormElement>("form")!;
    const original = form.innerHTML;
    const onValid = vi.fn();
    const onNotice = vi.fn();
    const dispose = installBoatContact(root, {
      locale: "ar",
      initialValues: { email: "private@example.test", promo: "SAVE10" },
      onValid,
      onNotice,
    });
    expect(
      root.querySelector<HTMLInputElement>('input[name="email"]')!.value
    ).toBe("private@example.test");
    click(root.querySelector<HTMLElement>(".promocodeApplyInput__title")!);
    expect(
      root.querySelector<HTMLInputElement>('input[name="promocode"]')!.value
    ).toBe("SAVE10");
    dispose();
    dispose();
    expect(form.innerHTML).toBe(original);
    expect(root.querySelector('input[name="promocode"]')).toBeNull();
    click(form.querySelector<HTMLButtonElement>("[data-local-boat-proceed]")!);
    expect(onValid).not.toHaveBeenCalled();
    expect(onNotice).not.toHaveBeenCalled();
    root.remove();
  });
});
